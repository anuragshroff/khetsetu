<?php

namespace App\Domain\Orders;

use App\Http\Presenters\FarmerPresenter;
use App\Models\HarvestForecast;
use App\Models\Order;
use App\Models\ProduceLot;
use App\Models\SupplyMatch;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Turns an agreed match into an order in pending_confirmation and reserves the stock.
 * Used when the farmer accepts the buyer's offer (F3) and when the buyer accepts a farmer's counter (B2).
 */
class MatchAcceptance
{
    public const OPEN = ['suggested', 'viewed', 'negotiating'];

    public function accept(SupplyMatch $match, User $actor, string $party, ?string $idempotencyKey = null, ?float $price = null, ?float $qty = null, ?string $note = null): Order
    {
        return DB::transaction(function () use ($match, $actor, $party, $idempotencyKey, $price, $qty, $note) {
            /** @var SupplyMatch $match */
            $match = SupplyMatch::with('demand')->lockForUpdate()->findOrFail($match->id);
            abort_unless(in_array($match->status, self::OPEN, true), 409, 'This offer is no longer open.');
            abort_if($match->expires_at?->isPast() && $party === 'farmer', 409, 'This offer has expired.');

            if ($price !== null || $qty !== null) {
                $match->fill(array_filter(['offered_price' => $price, 'suggested_quantity' => $qty], fn ($v) => $v !== null));
            }
            $qty = (float) $match->suggested_quantity;

            if ($match->produce_lot_id) {
                $lot = ProduceLot::lockForUpdate()->findOrFail($match->produce_lot_id);
                $free = (float) $lot->available_quantity - (float) $lot->reserved_quantity - (float) $lot->sold_quantity;
                abort_if($qty > $free, 409, 'Not enough of this harvest is left for this offer.');
                $lot->reserved_quantity = (float) $lot->reserved_quantity + $qty;
                $lot->status = $free - $qty <= 0 ? 'fully_reserved' : 'partially_reserved';
                $lot->save();
                $hubId = $lot->collection_hub_id;
            } else {
                $forecast = HarvestForecast::lockForUpdate()->findOrFail($match->harvest_forecast_id);
                $forecast->update(['status' => $qty >= (float) $forecast->expected_quantity ? 'fully_reserved' : 'partially_reserved']);
                $hubId = $forecast->collection_hub_id;
            }

            $match->responses()->where('status', 'open')->update(['status' => $party === 'buyer' ? 'accepted' : 'superseded']);
            $match->responses()->create(['responder_id' => $actor->id, 'party' => $party, 'action' => 'accept', 'status' => 'accepted', 'message' => $note]);
            $match->status = 'accepted';
            $match->save();

            $net = FarmerPresenter::net($qty, (float) $match->offered_price, FarmerPresenter::costs($match->cost_assumptions));
            $order = Order::create([
                'order_number' => self::nextOrderNumber(),
                'buyer_id' => $match->demand->buyer_id,
                'farmer_id' => $match->farmer_id,
                'crop_id' => $match->demand->crop_id,
                'match_id' => $match->id,
                'collection_hub_id' => $hubId,
                'unit' => $match->demand->unit,
                'total_quantity' => $qty,
                'unit_price' => $match->offered_price,
                'gross_amount' => $net['gross'],
                'estimated_costs' => $net['total_costs'],
                'quality_grade' => $match->demand->minimum_quality,
                'payment_terms' => $match->demand->payment_terms ?? 'On delivery',
                'status' => 'pending_confirmation',
                'idempotency_key' => $idempotencyKey,
            ]);
            $order->items()->create([
                'produce_lot_id' => $match->produce_lot_id, 'harvest_forecast_id' => $match->harvest_forecast_id,
                'quantity' => $qty, 'unit_price' => $match->offered_price, 'subtotal' => $net['gross'],
            ]);
            $order->history()->create(['from_status' => null, 'to_status' => 'pending_confirmation', 'actor_id' => $actor->id, 'note' => $party === 'buyer' ? 'Buyer accepted the farmer\'s counter-offer' : 'Farmer accepted the offer']);

            return $order;
        });
    }

    private static function nextOrderNumber(): string
    {
        $last = Order::where('order_number', 'like', 'ORD-%')->orderByDesc(DB::raw('length(order_number)'))->orderByDesc('order_number')->lockForUpdate()->value('order_number');

        return 'ORD-'.str_pad((string) (((int) substr((string) $last, 4)) + 1), 4, '0', STR_PAD_LEFT);
    }
}
