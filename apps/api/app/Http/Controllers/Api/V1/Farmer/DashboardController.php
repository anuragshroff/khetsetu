<?php

namespace App\Http\Controllers\Api\V1\Farmer;

use App\Domain\Pricing\MandiComparison;
use App\Http\Presenters\FarmerPresenter;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** F1 home + F12 profile header. */
class DashboardController extends FarmerController
{
    public function __invoke(Request $request, MandiComparison $mandi): JsonResponse
    {
        $farmer = $this->farmer($request)->load('user', 'farms', 'organization', 'collectionHub');

        // Secured income: what accepted orders from the last 12 months bring home after costs.
        $orders = $farmer->orders()->with('payout')
            ->whereNotIn('status', ['cancelled', 'rejected', 'pending_confirmation'])
            ->where('created_at', '>=', now()->subYear())
            ->get();
        $secured = $orders->sum(fn ($o) => (float) ($o->payout?->net_amount ?? $o->final_amount ?? ((float) $o->gross_amount - (float) $o->estimated_costs)));

        $offers = OfferController::openMatches($farmer)->limit(3)->get();

        return ApiResponse::ok([
            'farmer' => FarmerPresenter::farmer($farmer),
            'secured_income' => round($secured, 2),
            'confirmed_orders' => $orders->count(),
            'active_orders' => $orders->whereNotIn('status', ['completed'])->count(),
            // Locked price vs selling the same kg at the best mandi today, net of costs.
            'vs_mandi' => $mandi->total($orders),
            'unread_notifications' => $request->user()->unreadNotifications()->count(),
            'offers' => $offers->map(fn ($m) => FarmerPresenter::offer($m))->values(),
        ]);
    }
}
