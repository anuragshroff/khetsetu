<?php

namespace App\Http\Controllers\Api\V1\Farmer;

use App\Http\Presenters\FarmerPresenter as P;
use App\Models\BuyerDemand;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/** F10 my farms & harvests; F2 register-harvest helpers. */
class FarmController extends FarmerController
{
    public function index(Request $request): JsonResponse
    {
        $farmer = $this->farmer($request)->load('farms.crops.crop', 'collectionHub');

        $forecasts = $farmer->harvestForecasts()->with('crop')->where('status', '!=', 'cancelled')->orderBy('expected_harvest_date')->get()
            ->map(fn ($h) => [
                'id' => $h->id, 'kind' => 'forecast', 'crop' => $h->crop->name, 'variety' => $h->variety,
                'quantity_kg' => P::kg($h->expected_quantity, $h->quantity_unit), 'date' => P::date($h->expected_harvest_date), 'status' => $h->status,
            ]);
        $lots = $farmer->produceLots()->with('crop')->whereNotIn('status', ['cancelled', 'expired'])->orderBy('available_from')->get()
            ->map(fn ($l) => [
                'id' => $l->id, 'kind' => 'lot', 'crop' => $l->crop->name, 'variety' => null,
                'quantity_kg' => P::kg($l->available_quantity, $l->unit), 'date' => P::date($l->available_from), 'status' => $l->status,
            ]);

        return ApiResponse::ok([
            'farms' => $farmer->farms->map(fn ($f) => [
                'id' => $f->id,
                'name' => $f->name,
                'area' => (float) $f->area,
                'area_unit' => $f->area_unit,
                'village' => $f->village,
                'district' => $f->district,
                'location_pinned' => $f->latitude !== null,
                'crops' => $f->crops->map(fn ($c) => ['id' => $c->crop->id, 'name' => $c->crop->name, 'sown_on' => P::date($c->sown_on), 'area' => $c->area === null ? null : (float) $c->area])->values(),
            ])->values(),
            'harvests' => $forecasts->concat($lots)->sortBy('date')->values(),
            'collection_hub' => $farmer->collectionHub ? ['id' => $farmer->collectionHub->id, 'name' => $farmer->collectionHub->name] : null,
        ]);
    }

    /** F10 "+ Add a farm" */
    public function store(Request $request): JsonResponse
    {
        $farmer = $this->farmer($request);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'survey_number' => ['nullable', 'string', 'max:30'],
            'area' => ['required', 'numeric', 'gt:0', 'max:10000', 'decimal:0,2'],
            'area_unit' => ['nullable', 'in:acre,hectare,guntha,bigha'],
            'leased' => ['nullable', 'boolean'],
            'village' => ['nullable', 'string', 'max:120'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90', 'required_with:longitude'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180', 'required_with:latitude'],
            'crop_ids' => ['nullable', 'array'],
            'crop_ids.*' => ['uuid', Rule::exists('crops', 'id')->where('active', true)],
        ]);

        $farm = DB::transaction(function () use ($farmer, $data) {
            $farm = $farmer->farms()->create([
                ...collect($data)->except('crop_ids')->all(),
                'area_unit' => $data['area_unit'] ?? 'acre',
                'village' => $data['village'] ?? $farmer->village,
                'district' => $farmer->district,
                'state' => $farmer->state,
            ]);
            foreach (array_unique($data['crop_ids'] ?? []) as $cropId) {
                $farm->crops()->create(['crop_id' => $cropId]);
            }

            return $farm;
        });

        return ApiResponse::created(['id' => $farm->id, 'name' => $farm->name], 'Farm added');
    }

    /** "3 buyers already need tomato in this window" on F2. */
    public function demand(Request $request): JsonResponse
    {
        $data = $request->validate(['crop_id' => ['required', 'uuid'], 'date' => ['nullable', 'date']]);
        $this->farmer($request);

        $q = BuyerDemand::where('crop_id', $data['crop_id'])->whereIn('status', ['published', 'matching', 'partially_fulfilled']);
        if (! empty($data['date'])) {
            $q->whereBetween('delivery_date', [now()->parse($data['date'])->subDays(3), now()->parse($data['date'])->addDays(10)]);
        }

        return ApiResponse::ok(['buyers' => $q->distinct()->count('buyer_id'), 'demands' => $q->count()]);
    }
}
