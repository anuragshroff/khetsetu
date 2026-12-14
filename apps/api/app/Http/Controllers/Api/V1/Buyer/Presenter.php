<?php

namespace App\Http\Controllers\Api\V1\Buyer;

use App\Http\Presenters\FarmerPresenter as P;
use App\Models\BuyerDemand;
use App\Models\Order;
use App\Models\Shipment;
use App\Models\SupplyMatch;
use Illuminate\Support\Collection;

/** JSON shapes for the buyer portal. */
final class Presenter
{
    /** Orders already raised against a demand (excluding cancelled), keyed by demand id. */
    public static function pooledKg(BuyerDemand $d): float
    {
        $orders = (float) Order::whereIn('match_id', $d->matches()->select('id'))->whereNotIn('status', ['cancelled', 'rejected'])->sum('total_quantity');

        return max($orders, (float) $d->fulfilled_quantity);
    }

    /** The shared shipment carrying this requirement's orders, if one was opened. */
    public static function shipmentFor(BuyerDemand $d): ?Shipment
    {
        return Shipment::whereHas('members.order', fn ($q) => $q->whereIn('match_id', $d->matches()->select('id')))->latest()->first();
    }

    public static function demand(BuyerDemand $d, ?Shipment $shipment = null): array
    {
        $shipment ??= self::shipmentFor($d);
        $pooled = self::pooledKg($d);

        return [
            'id' => $d->id,
            'reference' => $d->reference,
            'crop' => ['id' => $d->crop->id, 'code' => $d->crop->code, 'name' => $d->crop->name],
            'variety' => $d->variety?->name,
            'grade' => $d->minimum_quality,
            'quantity_kg' => P::kg($d->required_quantity, $d->unit),
            'pooled_kg' => P::kg(min($pooled, (float) $d->required_quantity), $d->unit),
            'pooled_percent' => (int) min(100, round($pooled / max((float) $d->required_quantity, 0.01) * 100)),
            'maximum_price' => $d->maximum_price === null ? null : (float) $d->maximum_price,
            'deliver_by' => P::date($d->delivery_date),
            'delivery_location' => $d->deliveryLocation?->label,
            'packaging' => $d->packaging,
            'payment_terms' => $d->payment_terms,
            'match_radius_km' => $d->match_radius_km,
            'status' => $d->status,
            'published_at' => P::time($d->published_at),
            'matches_count' => $d->matches_count ?? $d->matches()->count(),
            'shipment' => $shipment ? ['number' => $shipment->shipment_number, 'status' => $shipment->status] : null,
        ];
    }

    public static function match(SupplyMatch $m): array
    {
        $farmer = $m->farmer;
        $source = $m->produceLot ?? $m->harvestForecast;
        $order = $m->order;
        $counter = $m->responses->where('party', 'farmer')->where('action', 'counter')->where('status', 'open')->sortByDesc('created_at')->first();

        return [
            'id' => $m->id,
            'farmer' => ['id' => $farmer->id, 'name' => $farmer->user->name, 'initials' => P::initials($farmer->user->name), 'village' => $farmer->village, 'code' => $farmer->farmer_code],
            'distance_km' => $m->distance_km === null ? null : (float) $m->distance_km,
            'quantity_kg' => (float) $m->suggested_quantity,
            'price_per_kg' => (float) $m->offered_price,
            'score' => (float) $m->match_score,
            'provisional' => $m->provisional,
            'ready' => P::date($m->produceLot?->available_from ?? $m->harvestForecast?->expected_harvest_date),
            'grade' => $m->produceLot?->quality_grade ?? $m->harvestForecast?->estimated_quality,
            'hub' => $source?->collectionHub?->name,
            'status' => $m->status,
            'order' => $order ? ['number' => $order->order_number, 'status' => $order->status] : null,
            'counter' => $counter ? ['price_per_kg' => (float) $counter->proposed_price, 'quantity_kg' => (float) $counter->proposed_quantity, 'pickup_date' => P::date($counter->proposed_pickup_date), 'message' => $counter->message] : null,
            'costs' => P::costs($m->cost_assumptions),
        ];
    }

    public static function order(Order $o): array
    {
        $weighed = $o->accepted_quantity === null ? null : P::kg($o->accepted_quantity, $o->unit);

        return [
            'id' => $o->id,
            'number' => $o->order_number,
            'status' => $o->status,
            'crop' => $o->crop->name,
            'grade' => $o->quality_grade,
            'farmer' => ['name' => $o->farmer->user->name, 'village' => $o->farmer->village],
            'demand' => $o->match?->demand?->reference,
            'quantity_kg' => P::kg($o->total_quantity, $o->unit),
            'weighed_kg' => $weighed,
            'rejected_kg' => $o->rejected_quantity === null ? null : P::kg($o->rejected_quantity, $o->unit),
            'price_per_kg' => (float) $o->unit_price,
            'amount' => round(($weighed ?? P::kg($o->total_quantity, $o->unit)) * (float) $o->unit_price, 2),
            'confirmed_at' => P::time($o->confirmed_at),
            'picked_up_at' => P::time($o->picked_up_at),
            'delivered_at' => P::time($o->delivered_at),
            'completed_at' => P::time($o->completed_at),
            'shipment' => $o->shipmentMember?->shipment?->shipment_number,
            'payout_status' => $o->payout?->status,
        ];
    }

    public static function events(Collection $events): array
    {
        return $events->sortBy('occurred_at')->map(fn ($e) => ['type' => $e->type, 'note' => $e->note, 'at' => P::time($e->occurred_at)])->values()->all();
    }
}
