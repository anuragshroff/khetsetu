<?php

namespace App\Http\Controllers\Api\V1\Buyer;

use App\Domain\Pricing\MandiComparison;
use App\Http\Presenters\FarmerPresenter as P;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** B1 dashboard. */
class DashboardController extends BuyerController
{
    public function __invoke(Request $request, MandiComparison $mandi): JsonResponse
    {
        $buyer = $this->buyer($request);
        $active = $buyer->demands()->with('crop', 'deliveryLocation', 'variety')->withCount('matches')
            ->whereNotIn('status', ['expired', 'cancelled'])->orderBy('delivery_date')->get();
        $open = $active->whereNotIn('status', ['fulfilled', 'draft']);
        $live = $active->where('status', '!=', 'draft');

        $needed = $live->sum(fn ($d) => (float) $d->required_quantity);
        $secured = $live->sum(fn ($d) => min(Presenter::pooledKg($d), (float) $d->required_quantity));

        $orders = $buyer->orders()->whereNotIn('status', ['cancelled', 'rejected'])->with('shipmentMember')->get();
        $kg = (float) $orders->sum(fn ($o) => (float) ($o->accepted_quantity ?? $o->total_quantity));
        $landed = $kg > 0 ? ($orders->sum(fn ($o) => (float) ($o->accepted_quantity ?? $o->total_quantity) * (float) $o->unit_price) + $orders->sum(fn ($o) => (float) ($o->shipmentMember?->allocated_cost ?? 0))) / $kg : null;

        $shipments = $this->shipments($buyer)->with('originHub', 'deliveryLocation', 'members.order.crop')
            ->whereNotIn('status', ['cancelled'])->orderByRaw("case when status = 'delivered' then 1 else 0 end")->orderBy('pickup_date')->limit(4)->get();

        return ApiResponse::ok([
            'buyer' => ['name' => $buyer->business_name, 'short' => P::shortName($buyer->business_name)],
            'stats' => [
                'open_requirements' => $open->count(),
                'closing_this_week' => $open->filter(fn ($d) => $d->delivery_date->between(now()->startOfDay(), now()->addDays(7)))->count(),
                'secured_kg' => round($secured, 2),
                'needed_kg' => round($needed, 2),
                'secured_percent' => $needed > 0 ? (int) round($secured / $needed * 100) : 0,
                'farmers_matched' => $orders->pluck('farmer_id')->unique()->count(),
                'villages' => $orders->load('farmer')->pluck('farmer.village')->filter()->unique()->count(),
                'avg_landed_per_kg' => $landed === null ? null : round($landed, 2),
                'vs_mandi' => $mandi->forBuyer($buyer, $orders, ...$this->dcPoint($buyer)),
                'orders' => $orders->count(),
            ],
            'requirements' => $active->take(6)->map(fn ($d) => Presenter::demand($d))->values(),
            'deliveries' => $shipments->map(fn ($s) => [
                'number' => $s->shipment_number,
                'status' => $s->status,
                'crop' => $s->members->first()?->order?->crop?->name,
                'kg' => P::kg($s->total_quantity),
                'farmers' => $s->members->count(),
                'from' => $s->originHub?->name,
                'to' => $s->deliveryLocation?->label,
                'pickup_at' => P::time($s->pickup_date),
                'expected_delivery' => P::time($s->expected_delivery),
                'delivered_at' => P::time($s->delivered_at),
            ])->values(),
        ]);
    }
}
