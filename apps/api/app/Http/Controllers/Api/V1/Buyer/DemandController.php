<?php

namespace App\Http\Controllers\Api\V1\Buyer;

use App\Domain\Matching\DemandMatcher;
use App\Domain\Orders\MatchAcceptance;
use App\Domain\Orders\PoolService;
use App\Http\Presenters\FarmerPresenter as P;
use App\Models\BuyerDemand;
use App\Models\HarvestForecast;
use App\Models\ProduceLot;
use App\Support\ApiResponse;
use App\Support\Database\Schema as KS;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/** B3 post requirement, requirement list, B2 matching & pooling. */
class DemandController extends BuyerController
{
    public function index(Request $request): JsonResponse
    {
        $demands = $this->buyer($request)->demands()->with('crop', 'deliveryLocation', 'variety')->withCount('matches')
            ->orderByRaw("case when status in ('fulfilled', 'expired', 'cancelled') then 1 else 0 end")->orderBy('delivery_date')->get();

        return ApiResponse::ok($demands->map(fn ($d) => Presenter::demand($d))->values());
    }

    public function store(Request $request, DemandMatcher $matcher): JsonResponse
    {
        $buyer = $this->buyer($request);
        $data = $request->validate([
            'crop_id' => ['required', 'uuid', Rule::exists('crops', 'id')->where('active', true)],
            'crop_variety_id' => ['nullable', 'uuid', Rule::exists('crop_varieties', 'id')->where('crop_id', $request->input('crop_id'))],
            'quantity_kg' => ['required', 'numeric', 'gt:0', 'max:10000000', 'decimal:0,2'],
            'maximum_price' => ['nullable', 'numeric', 'gt:0', 'max:100000', 'decimal:0,2'],
            'delivery_date' => ['required', 'date', 'after:today'],
            'minimum_quality' => ['nullable', 'string', 'max:20'],
            'delivery_location_id' => ['required', 'uuid', Rule::exists('buyer_delivery_locations', 'id')->where('buyer_id', $buyer->id)],
            'packaging' => ['nullable', 'string', 'max:255'],
            'payment_terms' => ['nullable', 'string', 'max:50'],
            'allow_pooling' => ['nullable', 'boolean'],
            'match_radius_km' => ['nullable', 'integer', 'between:5,500'],
            'publish' => ['nullable', 'boolean'],
        ]);
        abort_if(($data['publish'] ?? false) && empty($data['maximum_price']), 422, 'Set a target price before posting, so farmers can see their take-home.');

        $demand = DB::transaction(function () use ($buyer, $data) {
            $last = BuyerDemand::where('reference', 'like', 'REQ-%')->orderByDesc(DB::raw('length(reference)'))->orderByDesc('reference')->lockForUpdate()->value('reference');
            $demand = $buyer->demands()->create([
                'reference' => 'REQ-'.str_pad((string) ((int) substr((string) $last, 4) + 1), 4, '0', STR_PAD_LEFT),
                'crop_id' => $data['crop_id'], 'crop_variety_id' => $data['crop_variety_id'] ?? null,
                'required_quantity' => $data['quantity_kg'], 'unit' => 'kg', 'maximum_price' => $data['maximum_price'] ?? null,
                'delivery_date' => $data['delivery_date'], 'minimum_quality' => $data['minimum_quality'] ?? null,
                'delivery_location_id' => $data['delivery_location_id'], 'packaging' => $data['packaging'] ?? null,
                'payment_terms' => $data['payment_terms'] ?? 'T+1 after delivery', 'allow_pooling' => $data['allow_pooling'] ?? true,
                'match_radius_km' => $data['match_radius_km'] ?? 250, // measured to the delivery point; Nashik → Pune is ~150–210 km
                'delivery_location' => KS::isPostgres()
                    ? DB::raw("(select location from buyer_delivery_locations where id = '{$data['delivery_location_id']}')")
                    : DB::table('buyer_delivery_locations')->where('id', $data['delivery_location_id'])->value('location'),
                'status' => ($data['publish'] ?? false) ? 'published' : 'draft',
                'published_at' => ($data['publish'] ?? false) ? now() : null,
            ]);

            return $demand;
        });

        $created = $demand->status === 'published' ? $matcher->run($demand->fresh())->count() : 0;

        return ApiResponse::created(['reference' => $demand->reference, 'status' => $demand->fresh()->status, 'matches_created' => $created],
            $demand->status === 'published' ? "Requirement posted. {$created} farmers matched so far." : 'Draft saved');
    }

    public function show(Request $request, string $reference): JsonResponse
    {
        $demand = $this->demand($request, $reference)->load('crop', 'deliveryLocation', 'variety');
        $matches = $demand->matches()->with('farmer.user', 'produceLot.collectionHub', 'harvestForecast.collectionHub', 'order', 'responses')
            ->whereNotIn('status', ['expired'])->orderByDesc('match_score')->get();
        $shipment = Presenter::shipmentFor($demand);

        $rows = $matches->map(fn ($m) => Presenter::match($m));
        $pool = $rows->filter(fn ($m) => $m['order'] && ! in_array($m['order']['status'], ['cancelled', 'rejected'], true))->values();
        $poolKg = (float) $pool->sum('quantity_kg');
        $produce = (float) $pool->sum(fn ($m) => $m['quantity_kg'] * $m['price_per_kg']);
        $costLine = fn (string $prefix) => (float) $pool->sum(fn ($m) => collect($m['costs'])->filter(fn ($c) => str_starts_with($c['label'], $prefix))->sum('amount'));
        $transport = $shipment?->transport_cost !== null ? (float) $shipment->transport_cost : $costLine('Transport');
        $packaging = $costLine('Packaging');
        $handling = $costLine('Handling');

        return ApiResponse::ok([
            'demand' => Presenter::demand($demand, $shipment),
            'matches' => $rows->filter(fn ($m) => $m['order'] || in_array($m['status'], ['suggested', 'viewed', 'negotiating'], true))->values(),
            'declined' => $rows->where('status', 'rejected')->count(),
            'pool' => [
                'kg' => $poolKg,
                'farmers' => $pool->map(fn ($m) => ['name' => $m['farmer']['name'], 'kg' => $m['quantity_kg']])->values(),
                // Farmer-side costs (transport share, packaging, handling) are deducted from farmers, not added to the buyer's bill.
                'estimate' => ['produce' => round($produce, 2), 'transport' => round($transport, 2), 'packaging' => round($packaging, 2), 'handling' => round($handling, 2)],
                'buyer_pays_per_kg' => $poolKg > 0 ? round($produce / $poolKg, 2) : null,
            ],
            'shipment' => $shipment ? [
                'number' => $shipment->shipment_number, 'status' => $shipment->status,
                'quotes' => $shipment->quotes()->where('status', 'submitted')->count(),
                'transport_cost' => $shipment->transport_cost === null ? null : (float) $shipment->transport_cost,
                'distance_km' => $shipment->distance_km === null ? null : (float) $shipment->distance_km,
            ] : null,
        ]);
    }

    public function publish(Request $request, string $reference, DemandMatcher $matcher): JsonResponse
    {
        $demand = $this->demand($request, $reference);
        abort_unless($demand->status === 'draft', 409, 'Only drafts can be posted.');
        abort_if($demand->maximum_price === null, 422, 'Set a target price before posting.');
        $demand->update(['status' => 'published', 'published_at' => now()]);
        $n = $matcher->run($demand->fresh())->count();

        return ApiResponse::ok(['matches_created' => $n, 'status' => $demand->fresh()->status], "Requirement posted. {$n} farmers matched.");
    }

    public function match(Request $request, string $reference, DemandMatcher $matcher): JsonResponse
    {
        $demand = $this->demand($request, $reference);
        $n = $matcher->run($demand)->count();

        return ApiResponse::ok(['matches_created' => $n], $n ? "{$n} more farmers invited." : 'No new farmers match right now. We keep looking as harvests are registered.');
    }

    public function pool(Request $request, string $reference, PoolService $pools): JsonResponse
    {
        $shipment = $pools->confirm($this->demand($request, $reference)->load('buyer'), $request->user());

        return ApiResponse::ok(['shipment' => $shipment->shipment_number], 'Pool confirmed. Transporters can quote now.');
    }

    /** B2: accept a farmer's counter-offer, which opens their order on the countered terms. */
    public function acceptCounter(Request $request, string $reference, string $matchId, MatchAcceptance $acceptance): JsonResponse
    {
        $match = $this->demand($request, $reference)->matches()->with('responses')->findOrFail($matchId);
        $counter = $match->responses->where('party', 'farmer')->where('action', 'counter')->where('status', 'open')->sortByDesc('created_at')->first()
            ?? abort(409, 'There is no open counter-offer on this match.');
        $order = $acceptance->accept($match, $request->user(), 'buyer', null, (float) $counter->proposed_price, (float) $counter->proposed_quantity);

        return ApiResponse::ok(['order_number' => $order->order_number], 'Counter-offer accepted');
    }

    /** B3 side card: supply expected for a crop around a date (all verified farmers' lots + forecasts). */
    public function forecast(Request $request): JsonResponse
    {
        $data = $request->validate(['crop_id' => ['required', 'uuid'], 'date' => ['required', 'date']]);
        $by = now()->parse($data['date']);
        $from = $by->copy()->subDays(8);

        $f = HarvestForecast::where('crop_id', $data['crop_id'])->whereIn('status', ['forecasted', 'partially_reserved'])
            ->whereBetween('expected_harvest_date', [$from->toDateString(), $by->toDateString()])->get(['farmer_id', 'expected_harvest_date as day', 'expected_quantity as kg']);
        $l = ProduceLot::where('crop_id', $data['crop_id'])->whereIn('status', ['available', 'partially_reserved'])
            ->whereBetween('available_from', [$from->toDateString(), $by->toDateString()])->get(['farmer_id', 'available_from as day', DB::raw('available_quantity - reserved_quantity - sold_quantity as kg')]);
        $all = $f->concat($l);

        $days = collect(range(0, 8))->map(fn ($i) => $from->copy()->addDays($i)->toDateString());

        return ApiResponse::ok([
            'total_kg' => round((float) $all->sum('kg'), 2),
            'farmers' => $all->pluck('farmer_id')->unique()->count(),
            'from' => $from->toDateString(),
            'to' => $by->toDateString(),
            'by_day' => $days->map(fn ($d) => ['date' => $d, 'kg' => round((float) $all->filter(fn ($r) => P::date($r->day) === $d)->sum('kg'), 2)])->values(),
        ]);
    }
}
