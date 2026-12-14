<?php

namespace App\Http\Controllers\Api\V1\Farmer;

use App\Domain\Orders\MatchAcceptance;
use App\Domain\Pricing\MandiNetEstimator;
use App\Http\Presenters\FarmerPresenter;
use App\Models\FarmerProfile;
use App\Models\Order;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** F7 buyer offers, F3 offer & net return, F8 counter-offer. */
class OfferController extends FarmerController
{
    public const OPEN = MatchAcceptance::OPEN;

    private const WITH = ['demand.crop', 'demand.buyer.deliveryLocations', 'demand.deliveryLocation', 'produceLot.collectionHub', 'harvestForecast.collectionHub', 'responses'];

    public static function openMatches(FarmerProfile $farmer): HasMany
    {
        return $farmer->matches()
            ->with(self::WITH)
            ->whereIn('status', self::OPEN)
            ->where(fn (Builder $q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))
            ->orderByDesc('match_score');
    }

    public function index(Request $request): JsonResponse
    {
        $matches = self::openMatches($this->farmer($request))->get();

        return ApiResponse::ok($matches->map(fn ($m) => FarmerPresenter::offer($m))->values());
    }

    public function show(Request $request, string $id, MandiNetEstimator $mandis): JsonResponse
    {
        $farmer = $this->farmer($request);
        $match = $farmer->matches()->with(self::WITH)->findOrFail($id);

        if ($match->status === 'suggested') {
            $match->update(['status' => 'viewed']);
        }

        $farm = $match->produceLot?->farm ?? $match->harvestForecast?->farm ?? $farmer->farms()->first();
        $best = $mandis->forCrop($match->demand->crop_id, $farm, 1)->first();

        return ApiResponse::ok(FarmerPresenter::offer($match, $best));
    }

    /**
     * Farmer accepts: the price is locked on our side and an order is opened in pending_confirmation
     * until the buyer confirms. Stock is reserved in the same transaction (DB CHECK stops overselling).
     */
    public function accept(Request $request, string $id, MatchAcceptance $acceptance): JsonResponse
    {
        $farmer = $this->farmer($request);
        $key = $request->header('Idempotency-Key');

        if ($key && ($existing = Order::where('idempotency_key', $key)->where('farmer_id', $farmer->id)->first())) {
            return ApiResponse::ok(['order_number' => $existing->order_number, 'status' => $existing->status], 'Offer accepted');
        }

        $match = $farmer->matches()->findOrFail($id);
        $order = $acceptance->accept($match, $request->user(), 'farmer', $key);

        return ApiResponse::created(['order_number' => $order->order_number, 'status' => $order->status], 'Offer accepted. The buyer will confirm.');
    }

    public function reject(Request $request, string $id): JsonResponse
    {
        $data = $request->validate(['reason' => ['nullable', 'string', 'max:500']]);
        $match = $this->farmer($request)->matches()->findOrFail($id);
        abort_unless(in_array($match->status, self::OPEN, true), 409, 'This offer is no longer open.');

        DB::transaction(function () use ($match, $request, $data) {
            $match->responses()->where('status', 'open')->update(['status' => 'superseded']);
            $match->responses()->create(['responder_id' => $request->user()->id, 'party' => 'farmer', 'action' => 'reject', 'message' => $data['reason'] ?? null, 'status' => 'rejected']);
            $match->update(['status' => 'rejected']);
        });

        return ApiResponse::ok(null, 'Offer declined');
    }

    public function counter(Request $request, string $id): JsonResponse
    {
        $match = $this->farmer($request)->matches()->with('produceLot', 'harvestForecast')->findOrFail($id);
        abort_unless(in_array($match->status, self::OPEN, true), 409, 'This offer is no longer open.');

        $source = $match->produceLot ?? $match->harvestForecast;
        $max = $match->produceLot
            ? (float) $source->available_quantity - (float) $source->reserved_quantity - (float) $source->sold_quantity
            : (float) $source->expected_quantity;

        $data = $request->validate([
            'price_per_kg' => ['required', 'numeric', 'gt:0', 'max:100000', 'decimal:0,2'],
            'quantity_kg' => ['required', 'numeric', 'gt:0', 'max:'.$max, 'decimal:0,2'],
            'pickup_date' => ['nullable', 'date', 'after_or_equal:today'],
            'message' => ['nullable', 'string', 'max:500'],
        ], ['quantity_kg.max' => "You have {$max} kg registered for this harvest."]);

        $response = DB::transaction(function () use ($match, $request, $data) {
            $match->responses()->where('party', 'farmer')->where('status', 'open')->update(['status' => 'superseded']);
            $r = $match->responses()->create([
                'responder_id' => $request->user()->id, 'party' => 'farmer', 'action' => 'counter', 'status' => 'open',
                'proposed_price' => $data['price_per_kg'], 'proposed_quantity' => $data['quantity_kg'],
                'proposed_pickup_date' => $data['pickup_date'] ?? null, 'message' => $data['message'] ?? null,
                'expires_at' => now()->addDay(),
            ]);
            $match->update(['status' => 'negotiating']);

            return $r;
        });

        $net = FarmerPresenter::net((float) $data['quantity_kg'], (float) $data['price_per_kg'], FarmerPresenter::costs($match->cost_assumptions));

        return ApiResponse::created(['id' => $response->id, ...$net], 'Counter-offer sent');
    }
}
