<?php

namespace App\Domain\Logistics;

use App\Models\Shipment;
use App\Models\ShipmentMember;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/** L2: weigh each pickup, depart, deliver. Each step updates the farmer orders on the truck. */
class TripService
{
    public function weigh(ShipmentMember $member, float $kg, User $actor): void
    {
        DB::transaction(function () use ($member, $kg, $actor) {
            $shipment = $member->shipment()->lockForUpdate()->first();
            abort_unless(in_array($shipment->status, ['confirmed', 'picked_up'], true), 409, 'Pickups are closed for this trip.');
            $order = $member->order;
            abort_if($kg > (float) $order->total_quantity * 1.1, 422, 'More than 10% over the booked quantity. Re-weigh or report an issue.');

            $order->update(['accepted_quantity' => $kg, 'rejected_quantity' => max(0, (float) $order->total_quantity - $kg), 'picked_up_at' => now(), 'status' => 'picked_up']);
            $order->history()->create(['from_status' => 'confirmed', 'to_status' => 'picked_up', 'actor_id' => $actor->id, 'note' => "Weighed {$kg} kg at pickup"]);
            $shipment->events()->create([
                'type' => 'weighed', 'note' => $order->farmer->user->name.' · '.rtrim(rtrim(number_format($kg, 2, '.', ''), '0'), '.').' kg weighed',
                'data' => ['order_id' => $order->id, 'weighed_kg' => $kg], 'occurred_at' => now(), 'recorded_by' => $actor->id,
            ]);

            if (! $shipment->members()->whereHas('order', fn ($q) => $q->whereNull('picked_up_at'))->exists()) {
                $shipment->update(['status' => 'picked_up']);
            }
        });
    }

    public function depart(Shipment $shipment, User $actor): void
    {
        abort_unless($shipment->status === 'picked_up', 409, 'Weigh every pickup before departing.');
        DB::transaction(function () use ($shipment, $actor) {
            $shipment->update(['status' => 'in_transit', 'expected_delivery' => $shipment->expected_delivery ?? now()->addMinutes((int) round(((float) $shipment->distance_km ?: 100) / 40 * 60))]);
            foreach ($shipment->members as $m) {
                $m->order->update(['status' => 'in_transit']);
            }
            $shipment->events()->create(['type' => 'departed', 'note' => 'Left '.($shipment->originHub?->name ?? 'pickup'), 'occurred_at' => now(), 'recorded_by' => $actor->id]);
        });
    }

    public function deliver(Shipment $shipment, User $actor, ?string $receiver = null): void
    {
        abort_unless($shipment->status === 'in_transit', 409, 'This trip is not on the road.');
        DB::transaction(function () use ($shipment, $actor, $receiver) {
            $shipment->update(['status' => 'delivered', 'delivered_at' => now()]);
            foreach ($shipment->members as $m) {
                $m->order->update(['status' => 'delivered', 'delivered_at' => now()]);
            }
            $shipment->events()->create(['type' => 'delivered', 'note' => 'Delivered to '.($shipment->deliveryLocation?->label ?? 'buyer').($receiver ? " · received by {$receiver}" : ''), 'occurred_at' => now(), 'recorded_by' => $actor->id]);
        });
    }
}
