<?php

namespace App\Domain\Matching;

use App\Domain\Pricing\NetReturnCalculator;
use App\Models\BuyerDemand;
use App\Models\HarvestForecast;
use App\Models\ProduceLot;
use App\Models\SupplyMatch;
use App\Notifications\FarmerAlert;
use App\Support\Database\Schema as KS;
use App\Support\Settings;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * PRD §14: finds verified farmers' lots (confirmed) and forecasts (provisional) for a requirement,
 * scores them with MatchScorer, prices the farmer's costs and notifies each matched farmer.
 * Idempotent: a lot or forecast is matched to a demand at most once (unique index).
 */
class DemandMatcher
{
    private MatchScorer $scorer;

    /** Weights come from Admin › Settings (`matching.weights`), falling back to config/khetsetu.php. */
    public function __construct(?MatchScorer $scorer = null)
    {
        $this->scorer = $scorer ?? new MatchScorer(Settings::get('matching.weights'));
    }

    /** @return Collection<int, SupplyMatch> the matches created on this run */
    public function run(BuyerDemand $demand): Collection
    {
        if (! in_array($demand->status, ['published', 'matching', 'partially_fulfilled'], true)) {
            return collect();
        }

        $remaining = max(0.0, (float) $demand->required_quantity - (float) $demand->fulfilled_quantity
            - (float) $demand->matches()->whereIn('status', ['accepted', 'converted'])->sum('suggested_quantity'));
        if ($remaining <= 0) {
            return collect();
        }

        $candidates = $this->candidates($demand)
            ->map(fn (array $c) => $c + ['score' => $this->score($demand, $c, $remaining)])
            ->filter(fn (array $c) => $demand->match_radius_km === null || $c['km'] === null || $c['km'] <= $demand->match_radius_km)
            ->sortByDesc('score')
            ->values();

        // Enough supply to fill the requirement plus ~50% backups (B2 "Backup farmers").
        $created = collect();
        $covered = 0.0;
        foreach ($candidates as $c) {
            if ($covered >= $remaining * 1.5) {
                break;
            }
            $qty = min($c['supply'], $remaining);
            $match = $this->create($demand, $c, $qty);
            if ($match) {
                $created->push($match);
                $covered += $qty;
            }
        }

        if ($created->isNotEmpty() && $demand->status === 'published') {
            $demand->update(['status' => 'matching']);
        }

        return $created;
    }

    /** @return Collection<int, array{type: string, model: ProduceLot|HarvestForecast, supply: float, ready: string, km: float|null}> */
    private function candidates(BuyerDemand $demand): Collection
    {
        $by = $demand->delivery_date->copy();
        $taken = SupplyMatch::where('buyer_demand_id', $demand->id);
        $verified = fn ($q) => $q->where('verification_status', 'approved');

        $lots = ProduceLot::with('farmer', 'farm')
            ->where('crop_id', $demand->crop_id)
            ->whereIn('status', ['available', 'partially_reserved'])
            ->whereBetween('available_from', [$by->copy()->subDays(10)->toDateString(), $by->toDateString()])
            ->whereHas('farmer', $verified)
            ->whereNotIn('id', (clone $taken)->whereNotNull('produce_lot_id')->select('produce_lot_id'))
            ->get()
            ->map(fn (ProduceLot $l) => ['type' => 'lot', 'model' => $l, 'supply' => (float) $l->available_quantity - (float) $l->reserved_quantity - (float) $l->sold_quantity, 'ready' => $l->available_from->toDateString()]);

        $forecasts = HarvestForecast::with('farmer', 'farm')
            ->where('crop_id', $demand->crop_id)
            ->whereIn('status', ['forecasted', 'partially_reserved'])
            ->whereBetween('expected_harvest_date', [$by->copy()->subDays(14)->toDateString(), $by->copy()->subDay()->toDateString()])
            ->whereHas('farmer', $verified)
            ->whereNotIn('id', (clone $taken)->whereNotNull('harvest_forecast_id')->select('harvest_forecast_id'))
            ->get()
            ->map(fn (HarvestForecast $f) => ['type' => 'forecast', 'model' => $f, 'supply' => (float) $f->expected_quantity, 'ready' => $f->expected_harvest_date->toDateString()]);

        $all = $lots->concat($forecasts)->filter(fn ($c) => $c['supply'] > 0)->values();
        $km = $this->distances($demand, $all->map(fn ($c) => $c['model']->farm_id)->unique()->values()->all());

        return $all->map(fn ($c) => $c + ['km' => $km[$c['model']->farm_id] ?? null]);
    }

    /** @return array<string, float> farm_id => km to the delivery point */
    private function distances(BuyerDemand $demand, array $farmIds): array
    {
        if (! KS::isPostgres() || ! $farmIds) {
            return [];
        }

        return DB::table('farms')->whereIn('id', $farmIds)->whereNotNull('location')
            ->selectRaw('id, ST_Distance(location, (select delivery_location from buyer_demands where id = ?)) / 1000 as km', [$demand->id])
            ->pluck('km', 'id')->map(fn ($v) => round((float) $v, 2))->all();
    }

    private function score(BuyerDemand $demand, array $c, float $remaining): float
    {
        $radius = max(1, (int) ($demand->match_radius_km ?? 100));
        $daysEarly = $demand->delivery_date->diffInDays($c['ready'], true);
        $asking = $c['type'] === 'lot' ? $c['model']->asking_price : null;
        $max = $demand->maximum_price;

        return $this->scorer->score([
            'q' => MatchScorer::quantityCompatibility($c['supply'], $remaining),
            'd' => $c['km'] === null ? 60 : 100 * (1 - min(1, $c['km'] / $radius)),
            't' => $daysEarly <= 3 ? 100 : max(0, 100 - ($daysEarly - 3) * 10),
            'p' => ($asking && $max) ? ((float) $asking <= (float) $max ? 100 : max(0, 100 - ((float) $asking - (float) $max) / (float) $max * 200)) : 70,
            'r' => (float) ($c['model']->farmer->reliability_score ?? 60),
        ]);
    }

    private function create(BuyerDemand $demand, array $c, float $qty): ?SupplyMatch
    {
        $price = $demand->maximum_price ?? ($c['type'] === 'lot' ? $c['model']->asking_price : null);
        if ($price === null) {
            return null; // nothing to show the farmer as an offer until the buyer sets a price
        }

        $costs = self::costs($qty, $c['km']);
        $calc = (new NetReturnCalculator)->calculate($qty, number_format((float) $price, 2, '.', ''), collect($costs)->mapWithKeys(fn ($k, $i) => [$k['label'].'#'.$i => $k['amount']])->all());

        $match = SupplyMatch::firstOrCreate(
            ['buyer_demand_id' => $demand->id, $c['type'] === 'lot' ? 'produce_lot_id' : 'harvest_forecast_id' => $c['model']->id],
            [
                'farmer_id' => $c['model']->farmer_id,
                'match_score' => $this->score($demand, $c, $qty),
                'suggested_quantity' => $qty,
                'offered_price' => $price,
                'estimated_costs' => $calc['total_costs'],
                'estimated_net_price' => $calc['estimated_net_per_unit'],
                'cost_assumptions' => $costs,
                'distance_km' => $c['km'],
                'provisional' => $c['type'] === 'forecast',
                'status' => 'suggested',
                'generated_at' => now(),
                'expires_at' => now()->addHours((int) Settings::get('matching.recommendation_ttl_hours', config('khetsetu.match_costs.offer_ttl_hours'))),
            ],
        );

        if ($match->wasRecentlyCreated) {
            $demand->loadMissing('buyer', 'crop');
            $c['model']->farmer->user?->notify(new FarmerAlert(
                'rupee',
                ($match->provisional ? 'Provisional offer: ' : 'New offer: ').$demand->buyer->business_name.' wants '.rtrim(rtrim(number_format($qty, 2, '.', ','), '0'), '.').' kg '.mb_strtolower($demand->crop->name),
                '₹'.number_format((float) $calc['estimated_net_per_unit'], 2).' / kg after costs',
                '/offer/'.$match->id,
            ));
        }

        return $match->wasRecentlyCreated ? $match : null;
    }

    /** @return list<array{label: string, amount: float}> */
    public static function costs(float $qty, ?float $km): array
    {
        $cfg = config('khetsetu.match_costs');
        $transport = $km === null ? $qty * $cfg['flat_transport_per_kg'] : $qty * $km * $cfg['pooled_transport_per_kg_per_km'];
        $crates = (int) ceil($qty / $cfg['crate_kg']);

        return [
            ['label' => 'Transport (shared truck)', 'amount' => round($transport)],
            ['label' => "Packaging ({$crates} crates)", 'amount' => round($crates * $cfg['crate_cost'])],
            ['label' => 'Handling & loading', 'amount' => round($qty * $cfg['handling_per_kg'])],
        ];
    }
}
