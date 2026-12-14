<?php

namespace App\Http\Controllers\Api\V1\Buyer;

use App\Domain\Orders\PoolService;
use App\Http\Presenters\FarmerPresenter as P;
use App\Models\Agreement;
use App\Models\Shipment;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** B5 tracking, B4 transport quotes & booking. */
class ShipmentController extends BuyerController
{
    public function index(Request $request): JsonResponse
    {
        $shipments = $this->shipments($this->buyer($request))->with('originHub', 'deliveryLocation', 'provider', 'members.order.crop')
            ->orderByRaw("case status when 'in_transit' then 0 when 'picked_up' then 1 when 'confirmed' then 2 when 'quoting' then 3 when 'proposed' then 3 else 4 end")
            ->orderByDesc('pickup_date')->get();

        return ApiResponse::ok($shipments->map(fn (Shipment $s) => $this->summary($s))->values());
    }

    public function show(Request $request, string $number): JsonResponse
    {
        $s = $this->find($request, $number)->load('originHub', 'deliveryLocation', 'provider', 'vehicle', 'members.order.crop', 'members.farmer.user', 'events');

        return ApiResponse::ok([
            ...$this->summary($s),
            'vehicle' => $s->vehicle ? ['registration' => $s->vehicle->registration_number, 'type' => $s->vehicle->type, 'capacity_kg' => P::kg($s->vehicle->capacity_kg)] : null,
            'provider_phone' => $s->provider?->phone,
            'crates' => (int) ceil((float) $s->total_quantity / (int) config('khetsetu.match_costs.crate_kg')),
            'members' => $s->members->map(fn ($m) => [
                'farmer' => $m->farmer->user->name, 'village' => $m->farmer->village, 'booked_kg' => P::kg($m->allocated_quantity),
                'weighed_kg' => $m->order->accepted_quantity === null ? null : P::kg($m->order->accepted_quantity), 'picked_up_at' => P::time($m->order->picked_up_at),
                'transport_share' => (float) $m->allocated_cost, 'approval' => $m->approval_status,
            ])->values(),
            'events' => Presenter::events($s->events),
        ]);
    }

    /** B4: quotes for one shipment plus the agreement the buyer signs when booking. */
    public function quotes(Request $request, string $number): JsonResponse
    {
        $s = $this->find($request, $number)->load('originHub', 'deliveryLocation', 'members.order.crop', 'members.farmer.user', 'quotes.provider', 'quotes.vehicle');
        $quotes = $s->quotes->whereIn('status', ['submitted', 'accepted'])->sortBy('amount')->values();
        $kg = max((float) $s->total_quantity, 0.01);
        $recommended = $quotes->filter(fn ($q) => (int) ($q->provider->reliability_score ?? 0) >= 85)->sortBy('amount')->first() ?? $quotes->first();

        $agreement = Agreement::with('parties.user')->whereHas('parties', fn ($q) => $q->whereIn('order_id', $s->members->pluck('order_id')))->first();

        return ApiResponse::ok([
            ...$this->summary($s),
            'quotes' => $quotes->map(fn ($q) => [
                'id' => $q->id, 'provider' => $q->provider->name, 'rating' => $q->provider->reliability_score,
                'vehicle' => $q->vehicle ? ['registration' => $q->vehicle->registration_number, 'type' => $q->vehicle->type, 'capacity_kg' => P::kg($q->vehicle->capacity_kg)] : null,
                'amount' => (float) $q->amount, 'per_kg' => round((float) $q->amount / $kg, 2), 'pickup_at' => P::time($q->pickup_at),
                'valid_until' => P::time($q->valid_until), 'notes' => $q->notes, 'status' => $q->status,
                'recommended' => $recommended?->id === $q->id,
                'fits' => ! $q->vehicle || (float) $q->vehicle->capacity_kg >= (float) $s->total_quantity,
            ])->values(),
            'agreement' => $agreement ? [
                'reference' => $agreement->reference, 'status' => $agreement->status, 'unit_price' => (float) $agreement->unit_price,
                'terms' => $agreement->terms,
                'parties' => $agreement->parties->map(fn ($p) => ['name' => $p->user->name, 'role' => $p->role, 'kg' => $p->quantity === null ? null : (float) $p->quantity, 'signed_at' => P::time($p->signed_at), 'me' => $p->user_id === $request->user()->id])->values(),
            ] : null,
        ]);
    }

    public function book(Request $request, string $number, PoolService $pools): JsonResponse
    {
        $data = $request->validate(['quote_id' => ['required', 'uuid']]);
        $s = $this->find($request, $number);
        $quote = $s->quotes()->with('provider', 'vehicle')->findOrFail($data['quote_id']);
        abort_if($quote->vehicle && (float) $quote->vehicle->capacity_kg < (float) $s->total_quantity, 422, 'That vehicle is too small for this load.');
        $pools->book($quote, $request->user());

        return ApiResponse::ok(['shipment' => $s->shipment_number], "Agreement signed and {$quote->provider->name} booked");
    }

    private function find(Request $request, string $number): Shipment
    {
        return $this->shipments($this->buyer($request))->where('shipment_number', $number)->firstOrFail();
    }

    private function summary(Shipment $s): array
    {
        $crop = $s->members->first()?->order?->crop?->name;

        return [
            'number' => $s->shipment_number,
            'status' => $s->status,
            'crop' => $crop,
            'kg' => P::kg($s->total_quantity),
            'farmers' => $s->members->count(),
            'from' => $s->originHub?->name,
            'to' => $s->deliveryLocation?->label,
            'distance_km' => $s->distance_km === null ? null : (float) $s->distance_km,
            'provider' => $s->provider?->name,
            'transport_cost' => $s->transport_cost === null ? null : (float) $s->transport_cost,
            'pickup_at' => P::time($s->pickup_date),
            'expected_delivery' => P::time($s->expected_delivery),
            'delivered_at' => P::time($s->delivered_at),
            'quotes_count' => $s->relationLoaded('quotes') ? $s->quotes->where('status', 'submitted')->count() : $s->quotes()->where('status', 'submitted')->count(),
        ];
    }
}
