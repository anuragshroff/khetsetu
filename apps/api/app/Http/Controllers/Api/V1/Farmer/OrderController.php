<?php

namespace App\Http\Controllers\Api\V1\Farmer;

use App\Domain\Pricing\MandiComparison;
use App\Http\Presenters\FarmerPresenter as P;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** F4 my orders, F5 payment received, F6 receipt. */
class OrderController extends FarmerController
{
    private const WITH = ['crop', 'buyer.deliveryLocations', 'agreement', 'payout', 'match.demand', 'shipmentMember.shipment.deliveryLocation'];

    public function index(Request $request, MandiComparison $mandi): JsonResponse
    {
        $orders = $this->farmer($request)->orders()->with(self::WITH)->latest()->orderByDesc('order_number')->get();

        return ApiResponse::ok($orders->map(fn ($o) => P::order($o) + ['vs_mandi' => $mandi->forOrder($o)])->values());
    }

    public function show(Request $request, string $number, MandiComparison $mandi): JsonResponse
    {
        $order = $this->farmer($request)->orders()->with(self::WITH)->where('order_number', $number)->firstOrFail();

        return ApiResponse::ok(P::order($order) + ['vs_mandi' => $mandi->forOrder($order)]);
    }

    /** F5/F6: the settled payment with its deductions, the pool it travelled in, and receipt fields. */
    public function payout(Request $request, string $number, MandiComparison $mandi): JsonResponse
    {
        $farmer = $this->farmer($request)->load('user');
        $order = $farmer->orders()
            ->with('crop', 'buyer.deliveryLocations', 'collectionHub', 'payout', 'items.harvestForecast', 'shipmentMember.shipment.deliveryLocation', 'shipmentMember.shipment.members.farmer.user')
            ->where('order_number', $number)->firstOrFail();
        $payout = $order->payout ?? abort(404, 'This order has not been paid yet.');

        $shipment = $order->shipmentMember?->shipment;
        $location = $shipment?->deliveryLocation ?? $order->buyer->deliveryLocations->firstWhere('is_default', true);
        $weighed = P::kg($order->accepted_quantity ?? $order->total_quantity, $order->unit);
        $deductions = P::costs($payout->deductions);

        return ApiResponse::ok([
            'order_number' => $order->order_number,
            'status' => $payout->status,
            'amount' => (float) $payout->net_amount,
            'gross' => (float) $payout->gross_amount,
            'deductions' => $deductions,
            'weighed_kg' => $weighed,
            'price_per_kg' => (float) $order->unit_price,
            'crop' => $order->crop->name,
            'variety' => $order->items->first()?->harvestForecast?->variety,
            'grade' => $order->quality_grade,
            'buyer' => ['name' => $order->buyer->business_name, 'city' => P::city($location?->label)],
            'farmer' => ['name' => $farmer->user->name, 'village' => $farmer->village],
            'hub' => $order->collectionHub?->name,
            'bank' => P::bank($payout->ifsc, $payout->account_last4),
            'utr' => $payout->utr,
            'receipt_number' => $payout->receipt_number,
            'paid_at' => P::time($payout->paid_at),
            'vs_mandi' => $mandi->forOrder($order),
            'delivery' => $shipment ? [
                'total_kg' => P::kg($shipment->total_quantity),
                'location' => $location?->label,
                'delivered_at' => P::time($shipment->delivered_at ?? $order->delivered_at),
                'grade' => $order->quality_grade,
                'pool' => $shipment->members->map(fn ($m) => [
                    'name' => $m->farmer->user->name,
                    'kg' => P::kg($m->allocated_quantity),
                    'me' => $m->farmer_id === $farmer->id,
                ])->values(),
            ] : null,
        ]);
    }
}
