<?php

namespace App\Domain\Pricing;

use App\Models\BuyerProfile;
use App\Models\Order;
use Illuminate\Support\Collection;

/**
 * "Locked vs mandi": what the farmer takes home through KhetSetu against what the best mandi would pay them today,
 * both net of costs (the mandi side uses MandiNetEstimator: commission, hamali and own transport from the farm).
 * Positive gain means the locked price did better than selling at the mandi.
 */
final class MandiComparison
{
    /** @var array<string, array|null> best mandi per crop + farm, within one request */
    private array $best = [];

    public function __construct(private MandiNetEstimator $mandis) {}

    /**
     * @return array{market: string, km: float|null, mandi_modal: float, mandi_net_per_kg: float, locked_price: float, net_per_kg: float, kg: float, gain: float, final: bool, observed_at: string}|null
     */
    public function forOrder(Order $order): ?array
    {
        $order->loadMissing('match.produceLot.farm', 'match.harvestForecast.farm', 'farmer.farms', 'payout');
        $kg = (float) ($order->accepted_quantity ?? $order->total_quantity);
        if ($kg <= 0 || in_array($order->status, ['cancelled', 'rejected'], true)) {
            return null;
        }

        $farm = $order->match?->produceLot?->farm ?? $order->match?->harvestForecast?->farm ?? $order->farmer?->farms->first();
        $key = $order->crop_id.'|'.($farm?->id ?? '-');
        $best = $this->best[$key] ??= $this->mandis->forCrop($order->crop_id, $farm, 1)->first();
        if (! $best) {
            return null;
        }

        // Paid orders use the settled amount; open ones the net per kg the farmer was shown when locking.
        $net = $order->payout
            ? (float) $order->payout->net_amount / $kg
            : (float) ($order->match?->estimated_net_price ?? $order->unit_price);

        return [
            'market' => $best['name'],
            'km' => $best['km'],
            'mandi_modal' => $best['modal'],
            'mandi_net_per_kg' => $best['net'],
            'locked_price' => (float) $order->unit_price,
            'net_per_kg' => round($net, 2),
            'kg' => round($kg, 2),
            'gain' => round(($net - $best['net']) * $kg),
            'final' => $order->payout !== null,
            'observed_at' => $best['observed_at'],
        ];
    }

    /**
     * Totals over a farmer's orders, for the home screen.
     *
     * @param  Collection<int, Order>  $orders
     * @return array{gain: float, orders: int}|null
     */
    public function total(Collection $orders): ?array
    {
        $rows = $orders->map(fn (Order $o) => $this->forOrder($o))->filter();

        return $rows->isEmpty() ? null : ['gain' => round($rows->sum('gain')), 'orders' => $rows->count()];
    }

    /**
     * Buyer side: what the buyer paid per kg through KhetSetu (produce + its truck share) against buying the same
     * crops at the mandi nearest its DC (modal + commission/hamali + cartage to the DC), weighted by kg.
     *
     * @param  Collection<int, Order>  $orders
     * @return array{landed_per_kg: float, mandi_per_kg: float, percent_below: int, saved: float}|null
     */
    public function forBuyer(BuyerProfile $buyer, Collection $orders, ?float $lat, ?float $lng): ?array
    {
        $cfg = config('khetsetu.mandi_costs');
        $paid = 0.0;
        $mandi = 0.0;
        $kg = 0.0;
        foreach ($orders->groupBy('crop_id') as $cropId => $group) {
            $nearest = $this->mandis->near((string) $cropId, $lat, $lng, 10)->sortBy(fn ($m) => $m['km'] ?? 1e9)->first();
            if (! $nearest) {
                continue;
            }
            $mandiPerKg = $nearest['modal'] + (float) $cfg['handling_per_kg'] + ($nearest['km'] ?? 0) * (float) $cfg['transport_per_kg_per_km'];
            foreach ($group as $o) {
                $q = (float) ($o->accepted_quantity ?? $o->total_quantity);
                $paid += $q * (float) $o->unit_price + (float) ($o->shipmentMember?->allocated_cost ?? 0);
                $mandi += $q * $mandiPerKg;
                $kg += $q;
            }
        }
        if ($kg <= 0 || $mandi <= 0) {
            return null;
        }

        return [
            'landed_per_kg' => round($paid / $kg, 2),
            'mandi_per_kg' => round($mandi / $kg, 2),
            'percent_below' => (int) round((1 - $paid / $mandi) * 100),
            'saved' => round($mandi - $paid),
        ];
    }
}
