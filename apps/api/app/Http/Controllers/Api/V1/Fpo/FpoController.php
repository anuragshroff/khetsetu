<?php

namespace App\Http\Controllers\Api\V1\Fpo;

use App\Http\Controllers\Controller;
use App\Http\Presenters\FarmerPresenter as P;
use App\Models\BuyerDemand;
use App\Models\FarmerProfile;
use App\Models\HarvestForecast;
use App\Models\Order;
use App\Models\Organization;
use App\Models\ProduceLot;
use App\Models\ShipmentMember;
use App\Models\SupplyMatch;
use App\Notifications\FarmerAlert;
use App\Support\ApiResponse;
use App\Support\Workspaces;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** P1 FPO overview, P2 members & forecasts (logged on members' behalf during field visits). */
class FpoController extends Controller
{
    private const WINDOW_DAYS = 42; // "next 6 weeks"

    private function org(Request $request): Organization
    {
        return Workspaces::fpo($request->user()) ?? abort(403, 'This account is not linked to an FPO.');
    }

    public function overview(Request $request): JsonResponse
    {
        $org = $this->org($request);
        $memberIds = $org->farmers()->pluck('id');
        $from = now()->toDateString();
        $to = now()->addDays(self::WINDOW_DAYS)->toDateString();

        $forecasts = HarvestForecast::with('crop')->whereIn('farmer_id', $memberIds)->whereIn('status', ['forecasted', 'partially_reserved', 'fully_reserved'])->whereBetween('expected_harvest_date', [$from, $to])->get();
        $lots = ProduceLot::with('crop')->whereIn('farmer_id', $memberIds)->whereIn('status', ['available', 'partially_reserved', 'fully_reserved'])->whereBetween('available_from', [$from, $to])->get();
        $supply = $forecasts->map(fn ($f) => ['crop' => $f->crop->name, 'crop_id' => $f->crop_id, 'kg' => (float) $f->expected_quantity, 'farmer' => $f->farmer_id])
            ->concat($lots->map(fn ($l) => ['crop' => $l->crop->name, 'crop_id' => $l->crop_id, 'kg' => (float) $l->available_quantity, 'farmer' => $l->farmer_id]));

        $matched = SupplyMatch::whereIn('farmer_id', $memberIds)->whereIn('status', ['accepted', 'converted'])
            ->where(fn ($q) => $q->whereIn('harvest_forecast_id', $forecasts->pluck('id'))->orWhereIn('produce_lot_id', $lots->pluck('id')))->get();

        $cropIds = $supply->pluck('crop_id')->unique();
        $demands = BuyerDemand::with('buyer', 'crop')->whereIn('status', ['published', 'matching', 'partially_fulfilled', 'fulfilled'])
            ->whereBetween('delivery_date', [$from, now()->addDays(self::WINDOW_DAYS + 7)->toDateString()])->orderBy('delivery_date')->get();

        $byCrop = $supply->groupBy('crop')->map(function ($rows, $crop) use ($demands, $matched, $forecasts, $lots) {
            $cropId = $rows->first()['crop_id'];
            $demand = (float) $demands->where('crop_id', $cropId)->sum(fn ($d) => (float) $d->required_quantity - (float) $d->fulfilled_quantity);
            $m = (float) $matched->filter(fn ($x) => ($forecasts->firstWhere('id', $x->harvest_forecast_id)?->crop_id ?? $lots->firstWhere('id', $x->produce_lot_id)?->crop_id) === $cropId)->sum('suggested_quantity');
            $kg = (float) $rows->sum('kg');

            return ['crop' => $crop, 'forecast_kg' => round($kg, 2), 'demand_kg' => round(max($demand, 0), 2), 'matched_kg' => round($m, 2), 'position_kg' => round($kg - $m - max($demand, 0), 2)];
        })->values()->sortByDesc('forecast_kg')->values();

        $pendingShipments = ShipmentMember::whereIn('farmer_id', $memberIds)->where('approval_status', 'pending')->count();
        $pendingOrders = Order::whereIn('farmer_id', $memberIds)->where('status', 'pending_confirmation')->count();
        $active = $supply->pluck('farmer')->merge(Order::whereIn('farmer_id', $memberIds)->where('created_at', '>=', now()->subMonths(6))->pluck('farmer_id'))->unique()->count();

        return ApiResponse::ok([
            'organization' => ['name' => $org->name, 'district' => $org->district],
            'window_days' => self::WINDOW_DAYS,
            'stats' => [
                'members' => $memberIds->count(), 'active_members' => $active,
                'forecast_kg' => round((float) $supply->sum('kg'), 2), 'forecasts' => $supply->count(),
                'matched_kg' => round((float) $matched->sum('suggested_quantity'), 2),
                'actions' => $pendingShipments + $pendingOrders, 'pending_orders' => $pendingOrders, 'pending_shipments' => $pendingShipments,
                'demand_kg' => round((float) $demands->whereIn('crop_id', $cropIds)->sum(fn ($d) => (float) $d->required_quantity), 2),
            ],
            'supply_vs_demand' => $byCrop,
            'requirements' => $demands->whereIn('crop_id', $cropIds)->take(5)->map(fn ($d) => [
                'reference' => $d->reference, 'buyer' => $d->buyer->business_name, 'crop' => $d->crop->name, 'kg' => (float) $d->required_quantity,
                'deliver_by' => P::date($d->delivery_date), 'pooled_percent' => (int) min(100, round((float) $d->fulfilled_quantity / max((float) $d->required_quantity, 0.01) * 100)),
                'short_kg' => max(0, (float) $d->required_quantity - (float) $d->fulfilled_quantity), 'status' => $d->status,
            ])->values(),
            'members_without_forecast' => $memberIds->diff($supply->pluck('farmer'))->count(),
        ]);
    }

    public function members(Request $request): JsonResponse
    {
        $org = $this->org($request);
        $members = $org->farmers()->with('user', 'farms.crops.crop', 'harvestForecasts.crop')->get()->sortBy(fn ($f) => $f->user->name)->values();

        return ApiResponse::ok($members->map(fn (FarmerProfile $f) => [
            'id' => $f->id, 'name' => $f->user->name, 'phone' => $f->user->phone, 'code' => $f->farmer_code, 'village' => $f->village,
            'acres' => round((float) $f->farms->sum('area'), 1),
            'verification_status' => $f->verification_status, 'payout_verification_status' => $f->payout_verification_status,
            'forecast_crops' => $f->harvestForecasts->whereIn('status', ['forecasted', 'partially_reserved', 'fully_reserved'])->where('expected_harvest_date', '>=', now()->startOfDay())->pluck('crop.name')->unique()->values(),
            'farms' => $f->farms->map(fn ($farm) => ['id' => $farm->id, 'name' => $farm->name, 'crops' => $farm->crops->map(fn ($c) => ['id' => $c->crop->id, 'name' => $c->crop->name])->values()])->values(),
        ]));
    }

    public function logForecast(Request $request, string $farmerId): JsonResponse
    {
        $org = $this->org($request);
        $farmer = $org->farmers()->with('user')->findOrFail($farmerId);
        $data = $request->validate([
            'farm_id' => ['required', 'uuid', Rule::exists('farms', 'id')->where('farmer_id', $farmer->id)],
            'crop_id' => ['required', 'uuid', Rule::exists('crops', 'id')->where('active', true)],
            'variety' => ['nullable', 'string', 'max:120'],
            'expected_quantity' => ['required', 'numeric', 'gt:0', 'max:1000000', 'decimal:0,2'],
            'expected_harvest_date' => ['required', 'date', 'after_or_equal:today'],
            'estimated_quality' => ['nullable', 'in:A,B,mixed'],
        ]);

        $forecast = $farmer->harvestForecasts()->create($data + [
            'quantity_unit' => 'kg', 'collection_hub_id' => $farmer->collection_hub_id, 'status' => 'forecasted',
            'notes' => 'Logged by '.$request->user()->name.' ('.$org->name.') during a field visit',
        ]);
        $farmer->user?->notify(new FarmerAlert('bell', $org->name.' logged your harvest: '.$forecast->crop->name.' '.rtrim(rtrim(number_format((float) $forecast->expected_quantity, 2, '.', ','), '0'), '.').' kg', 'Expected '.$forecast->expected_harvest_date->format('j M').'. Open My farms to check it.', '/harvests'));

        return ApiResponse::created(['id' => $forecast->id], 'Forecast saved. '.$farmer->user->name.' has been notified.');
    }
}
