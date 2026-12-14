<?php

namespace App\Http\Controllers\Api\V1\Buyer;

use App\Domain\Pricing\MandiNetEstimator;
use App\Http\Presenters\FarmerPresenter as P;
use App\Models\Crop;
use App\Models\HarvestForecast;
use App\Models\ProduceLot;
use App\Support\ApiResponse;
use App\Support\Database\Schema as KS;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** B10 find produce, B12 market prices, delivery locations. */
class MarketController extends BuyerController
{
    public function locations(Request $request): JsonResponse
    {
        return ApiResponse::ok($this->buyer($request)->deliveryLocations()->orderByDesc('is_default')->get(['id', 'label', 'address', 'is_default']));
    }

    public function supply(Request $request, MandiNetEstimator $mandis): JsonResponse
    {
        $data = $request->validate([
            'crop' => ['nullable', 'string', 'max:5'], 'radius' => ['nullable', 'integer', 'between:5,500'],
            'ready_by' => ['nullable', 'date'], 'grade' => ['nullable', 'in:A,B,any'], 'forecasts' => ['nullable', 'boolean'],
        ]);
        $buyer = $this->buyer($request);
        $crop = Crop::where('code', strtoupper($data['crop'] ?? 'TOM'))->firstOrFail();
        $radius = (int) ($data['radius'] ?? 250);
        [$lat, $lng] = $this->dcPoint($buyer);
        $withForecasts = $data['forecasts'] ?? true;
        $grade = $data['grade'] ?? 'any';

        $verified = fn ($q) => $q->where('verification_status', 'approved');
        $lots = ProduceLot::with('farmer.user', 'farmer.organization', 'farm')->where('crop_id', $crop->id)->whereIn('status', ['available', 'partially_reserved'])
            ->whereHas('farmer', $verified)->when($grade !== 'any', fn ($q) => $q->where('quality_grade', $grade))
            ->when($data['ready_by'] ?? null, fn ($q, $d) => $q->where('available_from', '<=', $d))->get()
            ->map(fn ($l) => ['kind' => 'lot', 'id' => $l->id, 'farmer' => $l->farmer, 'farm' => $l->farm, 'grade' => $l->quality_grade, 'kg' => (float) $l->available_quantity - (float) $l->reserved_quantity - (float) $l->sold_quantity, 'ready' => P::date($l->available_from), 'price' => $l->asking_price]);
        $forecasts = ! $withForecasts ? collect() : HarvestForecast::with('farmer.user', 'farmer.organization', 'farm')->where('crop_id', $crop->id)->whereIn('status', ['forecasted', 'partially_reserved'])
            ->whereHas('farmer', $verified)->where('expected_harvest_date', '>=', now()->toDateString())
            ->when($grade !== 'any', fn ($q) => $q->where('estimated_quality', $grade))
            ->when($data['ready_by'] ?? null, fn ($q, $d) => $q->where('expected_harvest_date', '<=', $d))->get()
            ->map(fn ($f) => ['kind' => 'forecast', 'id' => $f->id, 'farmer' => $f->farmer, 'farm' => $f->farm, 'grade' => $f->estimated_quality, 'kg' => (float) $f->expected_quantity, 'ready' => P::date($f->expected_harvest_date), 'price' => null]);

        $rows = $lots->concat($forecasts)->filter(fn ($r) => $r['kg'] > 0);
        $km = [];
        if ($lat !== null && KS::isPostgres() && $rows->isNotEmpty()) {
            $km = DB::table('farms')->whereIn('id', $rows->pluck('farm.id')->unique())->whereNotNull('location')
                ->selectRaw("id, round((ST_Distance(location, ST_SetSRID(ST_MakePoint({$lng}, {$lat}), 4326)::geography) / 1000)::numeric, 0) as km")
                ->pluck('km', 'id')->map(fn ($v) => (float) $v)->all();
        }
        // Landed = farm-gate price (asking price, else nearest mandi modal) + shared-truck transport to the DC.
        $modal = $mandis->near($crop->id, $lat, $lng, 10)->avg('modal');
        $rate = (float) config('khetsetu.match_costs.pooled_transport_per_kg_per_km');

        $out = $rows->map(function ($r) use ($km, $modal, $rate) {
            $dist = $km[$r['farm']->id] ?? null;
            $gate = $r['price'] !== null ? (float) $r['price'] : $modal;

            return [
                'kind' => $r['kind'], 'id' => $r['id'],
                'supplier' => $r['farmer']->user->name, 'village' => $r['farmer']->village, 'fpo' => $r['farmer']->organization?->name,
                'grade' => $r['grade'], 'kg' => round($r['kg'], 2), 'ready' => $r['ready'], 'distance_km' => $dist,
                'landed_per_kg' => $gate === null ? null : round($gate + ($dist ?? 0) * $rate, 2),
            ];
        })->filter(fn ($r) => $r['distance_km'] === null || $r['distance_km'] <= $radius)->sortBy([['distance_km', 'asc'], ['ready', 'asc']])->values();

        $openDemands = $buyer->demands()->where('crop_id', $crop->id)->whereIn('status', ['published', 'matching', 'partially_fulfilled'])->orderBy('delivery_date')->get(['reference', 'delivery_date', 'required_quantity']);

        return ApiResponse::ok([
            'crop' => ['code' => $crop->code, 'name' => $crop->name],
            'crops' => Crop::where('active', true)->orderBy('name')->get(['code', 'name']),
            'radius' => $radius,
            'rows' => $out,
            'summary' => [
                'kg' => round((float) $out->sum('kg'), 2), 'ready_kg' => round((float) $out->where('kind', 'lot')->sum('kg'), 2),
                'forecast_kg' => round((float) $out->where('kind', 'forecast')->sum('kg'), 2), 'suppliers' => $out->pluck('supplier')->unique()->count(),
            ],
            'open_demands' => $openDemands->map(fn ($d) => ['reference' => $d->reference, 'deliver_by' => P::date($d->delivery_date), 'kg' => (float) $d->required_quantity])->values(),
            'delivery_location' => $buyer->deliveryLocations()->where('is_default', true)->value('label'),
        ]);
    }

    public function prices(Request $request, MandiNetEstimator $mandis): JsonResponse
    {
        $data = $request->validate(['crop' => ['nullable', 'string', 'max:5']]);
        $buyer = $this->buyer($request);
        $priced = Crop::whereIn('id', DB::table('market_prices')->select('crop_id'))->orderBy('name')->get(['id', 'code', 'name']);
        $crop = $priced->firstWhere('code', strtoupper($data['crop'] ?? '')) ?? $priced->firstWhere('code', 'TOM') ?? $priced->first();
        if (! $crop) {
            return ApiResponse::ok(['crop' => null, 'crops' => [], 'mandis' => [], 'landed' => null]);
        }
        [$lat, $lng] = $this->dcPoint($buyer);
        $rows = $mandis->near($crop->id, $lat, $lng, 10)->sortBy(fn ($m) => $m['km'] ?? 1e9)->values();

        // What this buyer actually paid through KhetSetu for the crop, incl. its share of transport.
        $orders = $buyer->orders()->with('shipmentMember')->where('crop_id', $crop->id)->whereNotIn('status', ['cancelled', 'rejected'])->get();
        $kg = (float) $orders->sum(fn ($o) => (float) ($o->accepted_quantity ?? $o->total_quantity));
        $landed = $kg > 0 ? ($orders->sum(fn ($o) => (float) ($o->accepted_quantity ?? $o->total_quantity) * (float) $o->unit_price) + $orders->sum(fn ($o) => (float) ($o->shipmentMember?->allocated_cost ?? 0))) / $kg : null;
        $nearest = $rows->first();

        return ApiResponse::ok([
            'crop' => ['code' => $crop->code, 'name' => $crop->name],
            'crops' => $priced->map->only('code', 'name')->values(),
            'mandis' => $rows,
            'landed' => $landed === null || ! $nearest ? null : [
                'pool_per_kg' => round($landed, 2),
                'mandi' => $nearest['name'],
                'mandi_modal' => $nearest['modal'],
                'mandi_handling' => (float) config('khetsetu.mandi_costs.handling_per_kg') + round(($nearest['km'] ?? 0) * (float) config('khetsetu.mandi_costs.transport_per_kg_per_km'), 2),
            ],
            'stale_after_days' => 3,
        ]);
    }
}
