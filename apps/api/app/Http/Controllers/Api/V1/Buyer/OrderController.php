<?php

namespace App\Http\Controllers\Api\V1\Buyer;

use App\Domain\Payments\SettlementService;
use App\Notifications\FarmerAlert;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** B11 orders: confirm, record the accepted quantity at the dock, or raise a dispute. */
class OrderController extends BuyerController
{
    private const WITH = ['crop', 'farmer.user', 'match.demand', 'shipmentMember.shipment', 'payout'];

    public function index(Request $request): JsonResponse
    {
        $orders = $this->buyer($request)->orders()->with(self::WITH)->latest()->orderByDesc('order_number')->get();

        return ApiResponse::ok($orders->map(fn ($o) => Presenter::order($o))->values());
    }

    public function confirm(Request $request, string $number): JsonResponse
    {
        $order = $this->order($request, $number);
        abort_unless($order->status === 'pending_confirmation', 409, 'This order is already confirmed.');
        $order->update(['status' => 'confirmed', 'confirmed_at' => now()]);
        $order->history()->create(['from_status' => 'pending_confirmation', 'to_status' => 'confirmed', 'actor_id' => $request->user()->id]);
        $order->farmer->user?->notify(new FarmerAlert('check', $order->buyer->business_name.' confirmed '.$order->order_number, 'We will arrange pickup and tell you the date', '/orders'));

        return ApiResponse::ok(Presenter::order($order->fresh(self::WITH)), 'Order confirmed');
    }

    public function receive(Request $request, string $number, SettlementService $settlements): JsonResponse
    {
        $data = $request->validate([
            'accepted_kg' => ['required', 'numeric', 'gt:0', 'decimal:0,2'],
            'reason' => ['nullable', 'required_if:partial,true', 'string', 'max:255'],
        ]);
        $order = $this->order($request, $number);
        $weighed = (float) ($order->accepted_quantity ?? $order->total_quantity);
        abort_if((float) $data['accepted_kg'] < $weighed && empty($data['reason']), 422, 'Tell the farmer why '.round($weighed - (float) $data['accepted_kg'], 2).' kg was rejected.');
        $payout = $settlements->receive($order, (float) $data['accepted_kg'], $data['reason'] ?? null, $request->user());

        return ApiResponse::ok(['order' => Presenter::order($order->fresh(self::WITH)), 'payout' => ['status' => $payout->status, 'net' => (float) $payout->net_amount]], 'Delivery confirmed. The farmer payment is queued.');
    }

    public function dispute(Request $request, string $number, SettlementService $settlements): JsonResponse
    {
        $data = $request->validate([
            'reason' => ['required', 'in:weight,quality,late_delivery,non_payment,other'],
            'details' => ['required', 'string', 'max:2000'],
        ]);
        $order = $this->order($request, $number);
        abort_if(in_array($order->status, ['cancelled', 'disputed'], true), 409, 'This order cannot be disputed.');
        $dispute = $settlements->dispute($order, $data['reason'], $data['details'], $request->user());

        return ApiResponse::created(['reference' => $dispute->reference], "Dispute {$dispute->reference} opened. Payment to the farmer is on hold.");
    }
}
