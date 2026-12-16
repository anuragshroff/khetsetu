<?php

namespace App\Domain\Orders;

use App\Models\Agreement;
use App\Models\BuyerDemand;
use App\Models\Order;
use App\Models\Shipment;
use App\Models\TransportQuote;
use App\Models\User;
use App\Notifications\FarmerAlert;
use App\Support\Database\Schema as KS;
use App\Support\Geo;
use Illuminate\Support\Facades\DB;

/**
 * B2 → B4: the buyer confirms the farmers who accepted, which opens one agreement and one shared
 * shipment for quotes; booking a quote assigns the truck and splits its cost by weight (PRD §15.4).
 */
class PoolService
{
    /** Confirm accepted orders for a requirement, open the agreement and request transport quotes. */
    public function confirm(BuyerDemand $demand, User $actor): Shipment
    {
        return DB::transaction(function () use ($demand, $actor) {
            $orders = Order::with('farmer.user', 'items')
                ->whereIn('match_id', $demand->matches()->select('id'))
                ->whereIn('status', ['pending_confirmation', 'confirmed'])
                ->lockForUpdate()->get();
            abort_if($orders->isEmpty(), 422, 'No farmer has accepted yet. Wait for acceptances or run matching again.');

            $suffix = substr($demand->reference, 4);
            $total = (float) $orders->sum('total_quantity');
            $gross = (float) $orders->sum('gross_amount');

            $agreement = Agreement::firstOrCreate(['reference' => 'AGR-'.$suffix], [
                'buyer_id' => $demand->buyer_id, 'buyer_demand_id' => $demand->id, 'unit' => $demand->unit,
                'unit_price' => round($gross / max($total, 0.01), 2), 'total_quantity' => $total, 'status' => 'sent',
                'terms' => [
                    'grade' => $demand->minimum_quality, 'payment' => $demand->payment_terms ?? 'T+1 after delivery',
                    'allocation' => 'weight', 'rejection' => 'Below grade at weighing is returned at the hub',
                    'packaging' => $demand->packaging,
                ],
            ]);
            $agreement->parties()->firstOrCreate(['user_id' => $demand->buyer->user_id], ['role' => 'buyer', 'quantity' => $total]);

            $hubId = $orders->countBy('collection_hub_id')->sortDesc()->keys()->first() ?: null;
            $shipment = Shipment::firstOrCreate(['shipment_number' => 'SHP-'.$suffix], [
                'origin_hub_id' => $hubId, 'delivery_location_id' => $demand->delivery_location_id,
                'total_quantity' => $total, 'allocation_method' => 'weight', 'status' => 'quoting',
                'pickup_date' => $demand->delivery_date->copy()->subDay()->setTime(7, 0),
            ]);

            foreach ($orders as $order) {
                if ($order->status === 'pending_confirmation') {
                    $order->update(['status' => 'confirmed', 'confirmed_at' => now(), 'agreement_id' => $agreement->id]);
                    $order->history()->create(['from_status' => 'pending_confirmation', 'to_status' => 'confirmed', 'actor_id' => $actor->id, 'note' => 'Buyer confirmed the pool']);
                } else {
                    $order->update(['agreement_id' => $agreement->id]);
                }
                // The farmer consented when accepting the offer in the app (OTP-authenticated session).
                $agreement->parties()->firstOrCreate(['user_id' => $order->farmer->user_id], [
                    'role' => 'farmer', 'order_id' => $order->id, 'quantity' => $order->total_quantity,
                    'signed_at' => $order->created_at, 'signature_method' => 'otp',
                ]);
                $shipment->members()->firstOrCreate(['order_id' => $order->id], [
                    'farmer_id' => $order->farmer_id, 'allocated_quantity' => $order->total_quantity, 'approval_status' => 'pending',
                ]);
                $order->farmer->user?->notify(new FarmerAlert('truck', 'Shared truck proposed for '.$shipment->pickup_date->format('j M'), 'Approve to share transport costs by weight', '/truck/'.$shipment->id));
            }

            $shipment->update(['total_quantity' => (float) $shipment->members()->sum('allocated_quantity')]);
            if (KS::isPostgres()) {
                DB::update('UPDATE shipments s SET origin_location = h.location FROM collection_hubs h WHERE s.id = ? AND h.id = s.origin_hub_id', [$shipment->id]);
                DB::update('UPDATE shipments s SET destination_location = d.delivery_location FROM buyer_demands d WHERE s.id = ? AND d.id = ?', [$shipment->id, $demand->id]);
                DB::update('UPDATE shipments SET distance_km = round((ST_Distance(origin_location, destination_location) / 1000)::numeric, 2) WHERE id = ? AND origin_location IS NOT NULL AND destination_location IS NOT NULL', [$shipment->id]);
            } else {
                $from = $shipment->origin_hub_id ? Geo::get('collection_hubs', $shipment->origin_hub_id) : null;
                $to = Geo::get('buyer_demands', $demand->id, 'delivery_location');
                $shipment->forceFill([
                    'origin_location' => $from ? Geo::encode(...$from) : null,
                    'destination_location' => $to ? Geo::encode(...$to) : null,
                    'distance_km' => Geo::km($from, $to),
                ])->save();
            }

            $fulfilled = (float) Order::whereIn('match_id', $demand->matches()->select('id'))->whereNotIn('status', ['cancelled', 'rejected', 'pending_confirmation'])->sum('total_quantity');
            $demand->update([
                'fulfilled_quantity' => min($fulfilled, (float) $demand->required_quantity),
                'status' => $fulfilled >= (float) $demand->required_quantity ? 'fulfilled' : 'partially_fulfilled',
            ]);

            return $shipment->fresh();
        });
    }

    /** B4 "Sign & book": accept one quote, reject the rest, split the cost by weight, buyer signs. */
    public function book(TransportQuote $quote, User $buyer): Shipment
    {
        return DB::transaction(function () use ($quote, $buyer) {
            $shipment = Shipment::with('members.farmer.user')->lockForUpdate()->findOrFail($quote->shipment_id);
            abort_unless(in_array($shipment->status, ['proposed', 'quoting'], true), 409, 'Transport is already booked for this shipment.');
            abort_unless($quote->status === 'submitted', 409, 'This quote is no longer available.');

            $shipment->quotes()->where('id', '!=', $quote->id)->where('status', 'submitted')->update(['status' => 'rejected']);
            $quote->update(['status' => 'accepted']);

            $vehicle = $quote->vehicle;
            $shipment->update([
                'transport_provider_id' => $quote->transport_provider_id, 'vehicle_id' => $quote->vehicle_id,
                'vehicle_capacity' => $vehicle?->capacity_kg, 'transport_cost' => $quote->amount,
                'pickup_date' => $quote->pickup_at ?? $shipment->pickup_date, 'status' => 'confirmed',
            ]);

            // Split by weight in paise; the last member absorbs the rounding so the shares add up exactly.
            $totalPaise = (int) round((float) $quote->amount * 100);
            $totalKg = (float) $shipment->members->sum('allocated_quantity');
            $left = $totalPaise;
            foreach ($shipment->members->values() as $i => $m) {
                $share = $i === $shipment->members->count() - 1 ? $left : (int) round($totalPaise * (float) $m->allocated_quantity / max($totalKg, 0.01));
                $left -= $share;
                $m->update(['allocated_cost' => $share / 100]);
            }

            $shipment->events()->create(['type' => 'assigned', 'note' => $quote->provider->name.' booked at ₹'.number_format((float) $quote->amount), 'occurred_at' => now(), 'recorded_by' => $buyer->id]);

            $agreement = Agreement::whereHas('parties', fn ($q) => $q->whereIn('order_id', $shipment->members->pluck('order_id')))->first();
            if ($agreement) {
                $agreement->parties()->where('user_id', $buyer->id)->update(['signed_at' => now(), 'signature_method' => 'click', 'signature_ip' => request()->ip()]);
                if (! $agreement->parties()->whereNull('signed_at')->exists()) {
                    $agreement->update(['status' => 'signed', 'signed_at' => now()]);
                }
            }

            foreach ($shipment->members as $m) {
                $m->farmer->user?->notify(new FarmerAlert('clock', 'Pickup '.$shipment->pickup_date->format('j M, g:i A'), $quote->provider->name.' · your transport share ₹'.number_format((float) $m->fresh()->allocated_cost), '/truck/'.$shipment->id));
            }

            return $shipment->fresh();
        });
    }
}
