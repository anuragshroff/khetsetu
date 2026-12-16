<?php

namespace App\Http\Controllers\Api\V1\Buyer;

use App\Domain\Pricing\MandiNetEstimator;
use App\Http\Presenters\FarmerPresenter as P;
use App\Models\BuyerDeliveryLocation;
use App\Models\Crop;
use App\Models\HarvestForecast;
use App\Models\ProduceLot;
use App\Support\ApiResponse;
use App\Support\Database\Schema as KS;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** B10 find produce, B12 market prices, delivery locations (W4). */
class MarketController extends BuyerController
{
    public function locations(Request $request): JsonResponse
    {
        $buyer = $this->buyer($request);
        $coords = [];
        if (KS::isPostgres()) {
            $rows = DB::select(
                'SELECT id, ST_Y(location::geometry) AS lat, ST_X(location::geometry) AS lng FROM buyer_delivery_locations WHERE buyer_id = ? AND location IS NOT NULL',
                [$buyer->id],
            );
            foreach ($rows as $row) {
                $coords[$row->id] = [(float) $row->lat, (float) $row->lng];
            }
        }

        $locations = $buyer->deliveryLocations()->orderByDesc('is_default')->orderBy('created_at')->get([
            'id', 'label', 'address', 'receiving_hours', 'is_default',
        ])->map(function (BuyerDeliveryLocation $loc) use ($coords) {
            return [
                'id' => $loc->id,
                'label' => $loc->label,
                'address' => $loc->address,
                'receiving_hours' => $loc->receiving_hours,
                'latitude' => $coords[$loc->id][0] ?? null,
                'longitude' => $coords[$loc->id][1] ?? null,
                'is_default' => (bool) $loc->is_default,
            ];
        })->values();

        return ApiResponse::ok($locations);
    }

    public function storeLocation(Request $request): JsonResponse
    {
        $buyer = $this->buyer($request);
        $data = $request->validate([
            'label' => ['required', 'string', 'max:120'],
            'address' => ['required', 'string', 'max:500'],
            'receiving_hours' => ['nullable', 'string', 'max:120'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'is_default' => ['nullable', 'boolean'],
        ]);

        $loc = DB::transaction(function () use ($buyer, $data) {
            $hasExisting = $buyer->deliveryLocations()->exists();
            $makeDefault = ! $hasExisting || (bool) ($data['is_default'] ?? false);

            if ($makeDefault) {
                $buyer->deliveryLocations()->where('is_default', true)->update(['is_default' => false]);
            }

            $loc = $buyer->deliveryLocations()->create([
                'label' => trim($data['label']),
                'address' => trim($data['address']),
                'receiving_hours' => isset($data['receiving_hours']) && trim($data['receiving_hours']) !== '' ? trim($data['receiving_hours']) : null,
                'is_default' => $makeDefault,
            ]);

            if (KS::isPostgres() && isset($data['latitude'], $data['longitude']) && $data['latitude'] !== null && $data['longitude'] !== null) {
                DB::update(
                    'UPDATE buyer_delivery_locations SET location = ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography WHERE id = ?',
                    [(float) $data['longitude'], (float) $data['latitude'], $loc->id],
                );
            }

            return $loc;
        });

        return ApiResponse::created([
            'id' => $loc->id,
            'label' => $loc->label,
            'address' => $loc->address,
            'receiving_hours' => $loc->receiving_hours,
            'latitude' => isset($data['latitude']) ? (float) $data['latitude'] : null,
            'longitude' => isset($data['longitude']) ? (float) $data['longitude'] : null,
            'is_default' => (bool) $loc->is_default,
        ], 'Delivery location saved.');
    }

    public function updateLocation(Request $request, string $id): JsonResponse
    {
        $buyer = $this->buyer($request);
        $loc = $buyer->deliveryLocations()->findOrFail($id);
        $data = $request->validate([
            'label' => ['sometimes', 'required', 'string', 'max:120'],
            'address' => ['sometimes', 'required', 'string', 'max:500'],
            'receiving_hours' => ['nullable', 'string', 'max:120'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'is_default' => ['sometimes', 'boolean'],
        ]);

        if (($data['is_default'] ?? null) === false && $loc->is_default) {
            abort(422, 'Choose another location as default instead of clearing the current default.');
        }

        DB::transaction(function () use ($buyer, $loc, $data) {
            if (($data['is_default'] ?? false) === true && ! $loc->is_default) {
                $buyer->deliveryLocations()->where('is_default', true)->update(['is_default' => false]);
            }

            $updates = [];
            if (array_key_exists('label', $data)) {
                $updates['label'] = trim($data['label']);
            }
            if (array_key_exists('address', $data)) {
                $updates['address'] = trim($data['address']);
            }
            if (array_key_exists('receiving_hours', $data)) {
                $updates['receiving_hours'] = $data['receiving_hours'] !== null && trim($data['receiving_hours']) !== '' ? trim($data['receiving_hours']) : null;
            }
            if (array_key_exists('is_default', $data)) {
                $updates['is_default'] = (bool) $data['is_default'];
            }

            if ($updates !== []) {
                $loc->update($updates);
            }

            if (KS::isPostgres() && isset($data['latitude'], $data['longitude']) && $data['latitude'] !== null && $data['longitude'] !== null) {
                DB::update(
                    'UPDATE buyer_delivery_locations SET location = ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography WHERE id = ?',
                    [(float) $data['longitude'], (float) $data['latitude'], $loc->id],
                );
            }
        });

        $loc->refresh();

        $lat = array_key_exists('latitude', $data) && $data['latitude'] !== null ? (float) $data['latitude'] : null;
        $lng = array_key_exists('longitude', $data) && $data['longitude'] !== null ? (float) $data['longitude'] : null;
        if (($lat === null || $lng === null) && KS::isPostgres()) {
            $pt = DB::selectOne(
                'SELECT ST_Y(location::geometry) AS lat, ST_X(location::geometry) AS lng FROM buyer_delivery_locations WHERE id = ? AND location IS NOT NULL',
                [$loc->id],
            );
            if ($pt) {
                $lat ??= (float) $pt->lat;
                $lng ??= (float) $pt->lng;
            }
        }

        return ApiResponse::ok([
            'id' => $loc->id,
            'label' => $loc->label,
            'address' => $loc->address,
            'receiving_hours' => $loc->receiving_hours,
            'latitude' => $lat,
            'longitude' => $lng,
            'is_default' => (bool) $loc->is_default,
        ], 'Delivery location updated.');
    }

    public function deleteLocation(Request $request, string $id): JsonResponse
    {
        $buyer = $this->buyer($request);
        $loc = $buyer->deliveryLocations()->findOrFail($id);

        if ($buyer->deliveryLocations()->count() <= 1) {
            abort(422, 'Keep at least one delivery location on your account.');
        }
        if ($loc->is_default) {
            abort(422, 'Set another location as default before removing this one.');
        }

        $loc->delete();

        return ApiResponse::ok(null, 'Delivery location removed.');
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
