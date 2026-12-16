<?php

namespace App\Http\Controllers\Api\V1\Buyer;

use App\Http\Presenters\FarmerPresenter as P;
use App\Models\Agreement;
use App\Support\ApiResponse;
use App\Support\Settings;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** B9 agreements and the document preview. */
class AgreementController extends BuyerController
{
    public function index(Request $request): JsonResponse
    {
        $list = Agreement::with('demand.crop', 'parties')->where('buyer_id', $this->buyer($request)->id)->latest()->get();

        return ApiResponse::ok($list->map(fn ($a) => [
            'reference' => $a->reference, 'status' => $a->status, 'demand' => $a->demand?->reference, 'crop' => $a->demand?->crop?->name,
            'kg' => (float) $a->total_quantity, 'unit_price' => (float) $a->unit_price, 'signed_at' => P::time($a->signed_at),
            'farmers' => $a->parties->where('role', 'farmer')->count(),
            'signatures' => ['signed' => $a->parties->whereNotNull('signed_at')->count(), 'total' => $a->parties->count()],
        ])->values());
    }

    public function show(Request $request, string $reference): JsonResponse
    {
        $buyer = $this->buyer($request);
        $a = Agreement::with('demand.crop', 'demand.deliveryLocation', 'demand.variety', 'parties.user.farmerProfile', 'orders.shipmentMember.shipment.provider', 'orders.shipmentMember.shipment.vehicle', 'orders.collectionHub')
            ->where('buyer_id', $buyer->id)->where('reference', $reference)->firstOrFail();
        $shipment = $a->orders->map(fn ($o) => $o->shipmentMember?->shipment)->filter()->first();

        return ApiResponse::ok([
            'reference' => $a->reference, 'status' => $a->status, 'issued_at' => P::time($a->created_at), 'signed_at' => P::time($a->signed_at),
            'demand' => $a->demand?->reference,
            'buyer' => ['name' => $buyer->business_name, 'address' => $buyer->address ?? $a->demand?->deliveryLocation?->label, 'gstin' => $buyer->gstin],
            'farmers' => $a->parties->where('role', 'farmer')->map(fn ($p) => ['name' => $p->user->name, 'village' => $p->user->farmerProfile?->village, 'kg' => (float) $p->quantity, 'signed_at' => P::time($p->signed_at)])->values(),
            'transporter' => $shipment?->provider ? ['name' => $shipment->provider->name, 'vehicle' => $shipment->vehicle?->registration_number, 'amount' => (float) $shipment->transport_cost] : null,
            'goods' => ['crop' => $a->demand?->crop?->name, 'variety' => $a->demand?->variety?->name, 'kg' => (float) $a->total_quantity, 'unit_price' => (float) $a->unit_price, 'hub' => $a->orders->first()?->collectionHub?->name],
            'escrow_amount' => round((float) $a->total_quantity * (float) $a->unit_price, 2),
            'terms' => $a->terms,
            'delivery' => ['location' => $a->demand?->deliveryLocation?->label, 'by' => P::date($a->demand?->delivery_date)],
            'payout_hours' => (int) Settings::get('payouts.target_hours_after_delivery', config('khetsetu.payout_hours')),
        ]);
    }
}
