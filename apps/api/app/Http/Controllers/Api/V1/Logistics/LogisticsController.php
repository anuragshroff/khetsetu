<?php

namespace App\Http\Controllers\Api\V1\Logistics;

use App\Domain\Logistics\TripService;
use App\Http\Controllers\Api\V1\Buyer\Presenter;
use App\Http\Controllers\Controller;
use App\Http\Presenters\FarmerPresenter as P;
use App\Models\Shipment;
use App\Models\TransportProvider;
use App\Support\ApiResponse;
use App\Support\Workspaces;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** L1 load board & quote, L2 trip & delivery. */
class LogisticsController extends Controller
{
    private function provider(Request $request): TransportProvider
    {
        return Workspaces::provider($request->user()) ?? abort(403, 'This account is not linked to a transport company.');
    }

    public function loads(Request $request): JsonResponse
    {
        $p = $this->provider($request);
        $loads = Shipment::with('originHub', 'deliveryLocation', 'members.farmer.user', 'members.order.crop', 'quotes')
            ->whereIn('status', ['proposed', 'quoting'])->orderBy('pickup_date')->get();

        return ApiResponse::ok([
            'loads' => $loads->map(function (Shipment $s) use ($p) {
                $mine = $s->quotes->firstWhere('transport_provider_id', $p->id);

                return [
                    'number' => $s->shipment_number, 'status' => $s->status,
                    'from' => $s->originHub?->name, 'from_village' => $s->originHub?->village, 'to' => $s->deliveryLocation?->label,
                    'farms' => $s->members->count(), 'kg' => P::kg($s->total_quantity), 'crop' => $s->members->first()?->order?->crop?->name,
                    'pickup_at' => P::time($s->pickup_date), 'distance_km' => $s->distance_km === null ? null : (float) $s->distance_km,
                    'quotes' => $s->quotes->where('status', 'submitted')->count(),
                    'my_quote' => $mine ? ['amount' => (float) $mine->amount, 'vehicle_id' => $mine->vehicle_id, 'pickup_at' => P::time($mine->pickup_at), 'status' => $mine->status] : null,
                    'members' => $s->members->map(fn ($m) => ['name' => $m->farmer->user->name, 'kg' => P::kg($m->allocated_quantity)])->values(),
                ];
            })->values(),
            'vehicles' => $p->vehicles()->where('active', true)->orderBy('capacity_kg')->get(['id', 'registration_number', 'type', 'capacity_kg']),
        ]);
    }

    public function quote(Request $request, string $number): JsonResponse
    {
        $p = $this->provider($request);
        $s = Shipment::where('shipment_number', $number)->whereIn('status', ['proposed', 'quoting'])->firstOrFail();
        $data = $request->validate([
            'vehicle_id' => ['required', 'uuid', Rule::exists('vehicles', 'id')->where('transport_provider_id', $p->id)->where('active', true)],
            'amount' => ['required', 'numeric', 'gt:0', 'max:10000000', 'decimal:0,2'],
            'pickup_at' => ['required', 'date', 'after:now'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);
        $vehicle = $p->vehicles()->findOrFail($data['vehicle_id']);
        abort_if((float) $vehicle->capacity_kg < (float) $s->total_quantity, 422, 'This vehicle cannot carry the '.P::kg($s->total_quantity).' kg load.');

        $quote = $s->quotes()->updateOrCreate(['transport_provider_id' => $p->id], $data + ['status' => 'submitted', 'valid_until' => now()->addDays(2)]);
        if ($s->status === 'proposed') {
            $s->update(['status' => 'quoting']);
        }

        return ApiResponse::created(['id' => $quote->id], 'Quote sent to the buyer');
    }

    public function trips(Request $request): JsonResponse
    {
        $p = $this->provider($request);
        $trips = Shipment::with('originHub', 'deliveryLocation', 'members.order.crop')->where('transport_provider_id', $p->id)
            ->whereIn('status', ['confirmed', 'picked_up', 'in_transit', 'delivered'])
            ->orderByRaw("case status when 'in_transit' then 0 when 'picked_up' then 1 when 'confirmed' then 2 else 3 end")->orderByDesc('pickup_date')->limit(20)->get();

        return ApiResponse::ok($trips->map(fn ($s) => [
            'number' => $s->shipment_number, 'status' => $s->status, 'from' => $s->originHub?->name, 'to' => $s->deliveryLocation?->label,
            'kg' => P::kg($s->total_quantity), 'crop' => $s->members->first()?->order?->crop?->name, 'stops' => $s->members->count(),
            'pickup_at' => P::time($s->pickup_date), 'delivered_at' => P::time($s->delivered_at), 'amount' => (float) $s->transport_cost,
        ])->values());
    }

    public function trip(Request $request, string $number): JsonResponse
    {
        $s = $this->find($request, $number)->load('originHub', 'deliveryLocation', 'vehicle', 'members.farmer.user', 'members.order', 'events');

        return ApiResponse::ok([
            'number' => $s->shipment_number, 'status' => $s->status, 'from' => $s->originHub?->name, 'to' => $s->deliveryLocation?->label,
            'pickup_at' => P::time($s->pickup_date), 'expected_delivery' => P::time($s->expected_delivery), 'delivered_at' => P::time($s->delivered_at),
            'vehicle' => $s->vehicle?->registration_number, 'amount' => (float) $s->transport_cost,
            'stops' => $s->members->map(fn ($m) => [
                'id' => $m->id, 'farmer' => $m->farmer->user->name, 'village' => $m->farmer->village, 'phone' => $m->farmer->user->phone,
                'booked_kg' => P::kg($m->allocated_quantity), 'weighed_kg' => $m->order->accepted_quantity === null || $m->order->picked_up_at === null ? null : P::kg($m->order->accepted_quantity),
                'picked_up_at' => P::time($m->order->picked_up_at), 'approval' => $m->approval_status,
            ])->values(),
            'booked_kg' => P::kg($s->total_quantity),
            'weighed_kg' => round((float) $s->members->filter(fn ($m) => $m->order->picked_up_at)->sum(fn ($m) => (float) $m->order->accepted_quantity), 2),
            'events' => Presenter::events($s->events),
        ]);
    }

    public function weigh(Request $request, string $number, string $memberId, TripService $trips): JsonResponse
    {
        $data = $request->validate(['kg' => ['required', 'numeric', 'gt:0', 'max:100000', 'decimal:0,2']]);
        $member = $this->find($request, $number)->members()->with('order.farmer.user')->findOrFail($memberId);
        $trips->weigh($member, (float) $data['kg'], $request->user());

        return ApiResponse::ok(null, 'Pickup weight recorded');
    }

    public function depart(Request $request, string $number, TripService $trips): JsonResponse
    {
        $trips->depart($this->find($request, $number)->load('members.order', 'originHub'), $request->user());

        return ApiResponse::ok(null, 'Trip started. Farmers and the buyer can see it.');
    }

    public function deliver(Request $request, string $number, TripService $trips): JsonResponse
    {
        $data = $request->validate(['receiver' => ['required', 'string', 'max:120']]);
        $trips->deliver($this->find($request, $number)->load('members.order', 'deliveryLocation'), $request->user(), $data['receiver']);

        return ApiResponse::ok(null, 'Delivery recorded. The buyer confirms the received weight next.');
    }

    private function find(Request $request, string $number): Shipment
    {
        return Shipment::where('transport_provider_id', $this->provider($request)->id)->where('shipment_number', $number)->firstOrFail();
    }
}
