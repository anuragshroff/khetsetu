<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\HarvestForecast;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class HarvestForecastController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $farmer = $request->user()->farmerProfile;
        $items = $farmer ? $farmer->harvestForecasts()->with('crop', 'farm')->latest()->paginate(20) : collect();

        return ApiResponse::ok($items);
    }

    public function store(Request $request): JsonResponse
    {
        $farmer = $request->user()->farmerProfile ?? abort(422, 'Complete your farmer profile first.');

        $data = $request->validate([
            'farm_id' => ['required', 'uuid', Rule::exists('farms', 'id')->where('farmer_id', $farmer->id)],
            'crop_id' => ['required', 'uuid', Rule::exists('crops', 'id')->where('active', true)],
            'variety' => ['nullable', 'string', 'max:120'],
            'expected_quantity' => ['required', 'numeric', 'gt:0', 'decimal:0,2'],
            'quantity_unit' => ['required', 'in:kg,quintal,tonne'],
            'expected_harvest_date' => ['required', 'date', 'after_or_equal:today'],
            'estimated_quality' => ['nullable', 'in:A,B,mixed'],
            'collection_hub_id' => ['nullable', 'uuid', Rule::exists('collection_hubs', 'id')->where('active', true)], // null = farm-gate pickup
            'availability_days' => ['nullable', 'integer', 'between:1,30'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $forecast = $farmer->harvestForecasts()->create($data + ['status' => 'forecasted']);
        // TODO: event(new HarvestForecastCreated($forecast)) -> matching job

        return ApiResponse::created($forecast, 'Harvest forecast created');
    }

    public function update(Request $request, HarvestForecast $harvestForecast): JsonResponse
    {
        abort_unless($harvestForecast->farmer_id === $request->user()->farmerProfile?->id, 403);

        $data = $request->validate([
            'expected_quantity' => ['sometimes', 'numeric', 'gt:0', 'decimal:0,2'],
            'expected_harvest_date' => ['sometimes', 'date'],
            'estimated_quality' => ['sometimes', 'nullable', 'in:A,B,mixed'],
            'status' => ['sometimes', 'in:forecasted,cancelled'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:1000'],
        ]);
        $harvestForecast->update($data);

        return ApiResponse::ok($harvestForecast, 'Harvest forecast updated');
    }
}
