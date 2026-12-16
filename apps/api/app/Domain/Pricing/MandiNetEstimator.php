<?php

namespace App\Domain\Pricing;

use App\Models\Farm;
use App\Support\Database\Schema as KS;
use App\Support\Geo;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * "What would I get selling at the mandi myself?" — latest modal price per nearby market, minus
 * handling and distance-based transport (config khetsetu.mandi_costs). Shown next to buyer offers (F3, F9).
 * Distances need PostGIS; on other drivers distance is null and only handling is deducted.
 */
class MandiNetEstimator
{
    /** @return Collection<int, array<string, mixed>> */
    public function forCrop(string $cropId, ?Farm $from = null, int $limit = 5): Collection
    {
        return $this->near($cropId, $from?->latitude === null ? null : (float) $from->latitude, $from?->longitude === null ? null : (float) $from->longitude, $limit);
    }

    /** Same, measured from any point (a buyer's DC for B12). */
    public function near(string $cropId, ?float $lat, ?float $lng, int $limit = 5): Collection
    {
        $latest = DB::table('market_prices as p')
            ->join('markets as m', 'm.id', '=', 'p.market_id')
            ->join('price_sources as s', 's.id', '=', 'p.source_id')
            ->where('p.crop_id', $cropId)
            ->where('p.price_type', 'modal')
            ->where('p.quality_status', '!=', 'rejected')
            ->whereNotNull('p.modal_price')
            ->whereRaw('p.observed_at = (select max(p2.observed_at) from market_prices p2 where p2.market_id = p.market_id and p2.crop_id = p.crop_id and p2.price_type = ?)', ['modal'])
            ->select('m.id as market_id', 'm.name', 'm.district', 'p.modal_price', 'p.minimum_price', 'p.maximum_price', 'p.unit', 'p.observed_at', 'p.fetched_at', 's.name as source', 's.source_type');

        if ($lat !== null && $lng !== null && KS::isPostgres()) {
            $latest->addSelect(DB::raw('round((ST_Distance(m.location, ST_SetSRID(ST_MakePoint('.$lng.', '.$lat.'), 4326)::geography) / 1000)::numeric, 0) as km'));
        } else {
            // Off PostgreSQL the market point is "lat,lng" text; the distance is computed below.
            $latest->addSelect(DB::raw('null as km'), 'm.location as m_location');
        }
        $from = $lat !== null && $lng !== null ? [$lat, $lng] : null;

        $cfg = config('khetsetu.mandi_costs');

        return $latest->get()
            ->map(function ($r) use ($cfg, $from) {
                $per = match ($r->unit) {
                    'quintal' => 100, 'tonne' => 1000, default => 1
                };
                $modal = (float) $r->modal_price / $per;
                $km = $r->km !== null ? (float) $r->km : (isset($r->m_location) ? Geo::km(Geo::decode($r->m_location), $from) : null);
                $km = $km === null ? null : round($km);
                $net = $modal - $cfg['handling_per_kg'] - ($km ?? 0) * $cfg['transport_per_kg_per_km'];

                return [
                    'market_id' => $r->market_id, 'name' => $r->name, 'km' => $km,
                    'modal' => round($modal, 2), 'net' => round(max($net, 0), 2),
                    'min' => $r->minimum_price === null ? null : round((float) $r->minimum_price / $per, 2),
                    'max' => $r->maximum_price === null ? null : round((float) $r->maximum_price / $per, 2),
                    'observed_at' => (string) $r->observed_at, 'fetched_at' => (string) $r->fetched_at, 'source' => $r->source, 'source_type' => $r->source_type,
                ];
            })
            ->sortByDesc('net')
            ->values()
            ->take($limit);
    }
}
