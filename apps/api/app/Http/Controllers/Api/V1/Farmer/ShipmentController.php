<?php

namespace App\Http\Controllers\Api\V1\Farmer;

use App\Http\Presenters\FarmerPresenter as P;
use App\Models\Shipment;
use App\Models\ShipmentMember;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** F11 shared truck: who shares it, the weight-based split, and the farmer's approval. */
class ShipmentController extends FarmerController
{
    public function show(Request $request, string $id): JsonResponse
    {
        [$shipment, $mine] = $this->membership($request, $id);
        $shipment->load('originHub', 'deliveryLocation', 'provider', 'vehicle', 'members.farmer.user');

        $totalKg = P::kg($shipment->total_quantity);
        $cost = (float) ($shipment->transport_cost ?? $shipment->members->sum('allocated_cost'));
        $solo = $shipment->distance_km ? round((float) $shipment->distance_km * config('khetsetu.solo_trip_rate_per_km') / 50) * 50 : null;

        return ApiResponse::ok([
            'id' => $shipment->id,
            'number' => $shipment->shipment_number,
            'status' => $shipment->status,
            'from' => $shipment->originHub?->name,
            'to' => $shipment->deliveryLocation?->label,
            'pickup_at' => P::time($shipment->pickup_date),
            'provider' => $shipment->provider?->name,
            'vehicle' => $shipment->vehicle ? ['registration' => $shipment->vehicle->registration_number, 'capacity_kg' => P::kg($shipment->vehicle->capacity_kg)] : null,
            'distance_km' => $shipment->distance_km === null ? null : (float) $shipment->distance_km,
            'total_kg' => $totalKg,
            'transport_cost' => $cost,
            'rate_per_kg' => $totalKg > 0 ? round($cost / $totalKg, 2) : null,
            'allocation_method' => $shipment->allocation_method,
            'solo_cost' => $solo,
            'my_approval' => $mine->approval_status,
            'members' => $shipment->members
                ->sortByDesc(fn (ShipmentMember $m) => $m->id === $mine->id)
                ->map(fn (ShipmentMember $m) => [
                    'name' => $m->farmer->user->name,
                    'kg' => P::kg($m->allocated_quantity),
                    'share' => (float) $m->allocated_cost,
                    'approval' => $m->approval_status,
                    'me' => $m->id === $mine->id,
                ])->values(),
        ]);
    }

    public function respond(Request $request, string $id): JsonResponse
    {
        $data = $request->validate(['decision' => ['required', 'in:approved,declined']]);
        [$shipment, $mine] = $this->membership($request, $id);
        abort_unless(in_array($shipment->status, ['proposed', 'quoting'], true) || $mine->approval_status === 'pending', 409, 'This truck is already confirmed.');

        $mine->update(['approval_status' => $data['decision'], 'responded_at' => now()]);

        return ApiResponse::ok(['my_approval' => $mine->approval_status], $data['decision'] === 'approved' ? 'Shared truck approved' : 'Shared truck declined');
    }

    /** @return array{0: Shipment, 1: ShipmentMember} */
    private function membership(Request $request, string $id): array
    {
        $farmer = $this->farmer($request);
        $mine = ShipmentMember::where('shipment_id', $id)->where('farmer_id', $farmer->id)->firstOrFail();

        return [$mine->shipment, $mine];
    }
}
