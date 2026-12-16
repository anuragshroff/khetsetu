<?php

namespace App\Http\Controllers\Api\V1\Operations;

use App\Domain\Matching\DemandMatcher;
use App\Domain\Payments\SettlementService;
use App\Http\Controllers\Api\V1\Buyer\Presenter;
use App\Http\Controllers\Controller;
use App\Http\Presenters\FarmerPresenter as P;
use App\Models\BuyerDemand;
use App\Models\FarmerPayout;
use App\Models\Payment;
use App\Models\Shipment;
use App\Support\ApiResponse;
use App\Support\Settings;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** O1 consolidation board, O2 farmer settlements. */
class OperationsController extends Controller
{
    public function board(): JsonResponse
    {
        $demands = BuyerDemand::with('buyer', 'crop', 'variety')->withCount('matches')->whereIn('status', ['published', 'matching', 'partially_fulfilled'])->orderBy('delivery_date')->get();
        $shipments = Shipment::with('members.order.crop', 'members.order.buyer', 'members.order.match', 'members.farmer.user', 'quotes.provider', 'vehicle', 'originHub', 'deliveryLocation')
            ->whereIn('status', ['proposed', 'quoting', 'confirmed', 'picked_up', 'in_transit'])->orderBy('pickup_date')->get();
        $pooledDemandIds = $shipments->flatMap(fn ($s) => $s->members->map(fn ($m) => $m->order->match?->buyer_demand_id))->filter()->unique();

        $demandCard = fn (BuyerDemand $d) => [
            'reference' => $d->reference, 'title' => $d->crop->name.($d->variety ? ' · '.$d->variety->name : '').' · '.number_format((float) $d->required_quantity).' kg',
            'buyer' => $d->buyer->business_name, 'deliver_by' => P::date($d->delivery_date), 'price' => $d->maximum_price === null ? null : (float) $d->maximum_price,
            'kg' => (float) $d->required_quantity, 'pooled_kg' => min((float) $d->required_quantity, Presenter::pooledKg($d)), 'matches' => $d->matches_count,
        ];
        $shipmentCard = function (Shipment $s) {
            $best = $s->quotes->where('status', 'submitted')->sortBy('amount')->first();

            return [
                'number' => $s->shipment_number, 'status' => $s->status, 'title' => ($s->members->first()?->order?->crop?->name ?? 'Shipment').' · '.number_format((float) $s->total_quantity).' kg',
                'buyer' => $s->members->first()?->order?->buyer?->business_name, 'pickup_at' => P::time($s->pickup_date), 'expected_delivery' => P::time($s->expected_delivery),
                'members' => $s->members->map(fn ($m) => ['name' => explode(' ', $m->farmer->user->name)[0], 'kg' => P::kg($m->allocated_quantity)])->values(),
                'quotes' => $s->quotes->where('status', 'submitted')->count(), 'best_quote' => $best ? ['amount' => (float) $best->amount, 'provider' => $best->provider->name] : null,
                'vehicle' => $s->vehicle?->registration_number, 'route' => trim(($s->originHub?->village ?? '').' → '.(P::city($s->deliveryLocation?->label) ?? ''), ' →'),
            ];
        };

        $open = $demands->filter(fn ($d) => $d->matches_count === 0 && ! $pooledDemandIds->contains($d->id));
        $matching = $demands->filter(fn ($d) => $d->matches_count > 0 && ! $pooledDemandIds->contains($d->id));

        return ApiResponse::ok([
            'columns' => [
                ['key' => 'open', 'title' => 'Open demand', 'cards' => $open->map($demandCard)->values()],
                ['key' => 'matching', 'title' => 'Matching', 'cards' => $matching->map($demandCard)->values()],
                ['key' => 'pooled', 'title' => 'Pooled · awaiting transport', 'cards' => $shipments->whereIn('status', ['proposed', 'quoting'])->map($shipmentCard)->values()],
                ['key' => 'scheduled', 'title' => 'Scheduled & in transit', 'cards' => $shipments->whereIn('status', ['confirmed', 'picked_up', 'in_transit'])->map($shipmentCard)->values()],
            ],
            'totals' => ['requirements' => $demands->count(), 'lots' => $shipments->sum(fn ($s) => $s->members->count()), 'trucks' => $shipments->whereNotNull('vehicle_id')->count()],
        ]);
    }

    public function autoPool(DemandMatcher $matcher): JsonResponse
    {
        $created = BuyerDemand::whereIn('status', ['published', 'matching', 'partially_fulfilled'])->get()->sum(fn ($d) => $matcher->run($d)->count());

        return ApiResponse::ok(['matches_created' => $created], $created ? "{$created} new farmer matches created" : 'No new matches. Every open requirement is already matched to the supply available.');
    }

    public function settlements(): JsonResponse
    {
        $payouts = FarmerPayout::with('order.crop', 'farmer.user')->latest()->limit(50)->get();
        $due = FarmerPayout::whereIn('status', ['pending', 'processing', 'on_hold']);
        $paid = FarmerPayout::with('order')->where('status', 'paid')->get();
        $onTime = $paid->filter(fn ($p) => $p->order->delivered_at && $p->paid_at && $p->paid_at->diffInHours($p->order->delivered_at, true) <= (int) Settings::get('payouts.target_hours_after_delivery', config('khetsetu.payout_hours')))->count();
        $kg = (float) $paid->sum(fn ($p) => (float) ($p->order->accepted_quantity ?? $p->order->total_quantity));

        $escrow = Payment::with('order.buyer')->where('status', 'captured')->get()->groupBy(fn ($p) => $p->order->buyer->business_name)
            ->map(fn ($rows, $buyer) => ['buyer' => $buyer, 'amount' => (float) $rows->sum('amount'), 'last_received_at' => P::time($rows->max('paid_at'))])->values();
        $ready = FarmerPayout::where('status', 'pending');

        return ApiResponse::ok([
            'stats' => [
                'due_amount' => (float) (clone $due)->sum('net_amount'), 'due_farmers' => (clone $due)->distinct()->count('farmer_id'), 'due_count' => (clone $due)->count(),
                'paid_on_time_percent' => $paid->count() ? (int) round($onTime / $paid->count() * 100) : null,
                'on_hold' => FarmerPayout::where('status', 'on_hold')->count(), 'on_hold_amount' => (float) FarmerPayout::where('status', 'on_hold')->sum('net_amount'),
                'avg_net_per_kg' => $kg > 0 ? round((float) $paid->sum('net_amount') / $kg, 2) : null,
            ],
            'ready' => ['count' => (clone $ready)->count(), 'amount' => (float) (clone $ready)->sum('net_amount')],
            'payouts' => $payouts->map(fn ($p) => [
                'id' => $p->id, 'farmer' => $p->farmer->user->name, 'village' => $p->farmer->village, 'crop' => $p->order->crop->name,
                'kg' => P::kg($p->order->accepted_quantity ?? $p->order->total_quantity), 'order' => $p->order->order_number, 'net' => (float) $p->net_amount,
                'delivered_at' => P::time($p->order->delivered_at), 'paid_at' => P::time($p->paid_at), 'utr' => $p->utr,
                'weighed_percent' => (int) round((float) ($p->order->accepted_quantity ?? $p->order->total_quantity) / max((float) $p->order->total_quantity, 0.01) * 100),
                'status' => $p->status,
            ])->values(),
            'escrow' => $escrow,
            'driver' => config('khetsetu.payouts_driver'),
        ]);
    }

    public function payBatch(Request $request, SettlementService $settlements): JsonResponse
    {
        $data = $request->validate(['payout_ids' => ['nullable', 'array'], 'payout_ids.*' => ['uuid']]);
        $q = FarmerPayout::where('status', 'pending');
        if (! empty($data['payout_ids'])) {
            $q->whereIn('id', $data['payout_ids']);
        }
        $batch = $settlements->payBatch($q->get(), $request->user());

        return ApiResponse::created(['reference' => $batch->reference, 'count' => $batch->payout_count, 'amount' => (float) $batch->total_amount, 'status' => $batch->status],
            "Batch {$batch->reference}: {$batch->payout_count} farmers, ₹".number_format((float) $batch->total_amount));
    }
}
