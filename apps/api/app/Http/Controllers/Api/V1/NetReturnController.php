<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Pricing\NetReturnCalculator;
use App\Http\Controllers\Controller;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NetReturnController extends Controller
{
    public function __invoke(Request $request, NetReturnCalculator $calculator): JsonResponse
    {
        $money = ['nullable', 'numeric', 'min:0', 'decimal:0,2'];
        $data = $request->validate([
            'quantity' => ['required', 'numeric', 'gt:0', 'decimal:0,2'],
            'unit_price' => ['required', 'numeric', 'min:0', 'decimal:0,2'],
            'transport_cost' => $money,
            'handling_cost' => $money,
            'packaging_cost' => $money,
            'market_charges' => $money,
            'other_costs' => $money,
        ]);

        $costs = collect($data)->except(['quantity', 'unit_price'])->filter(fn ($v) => $v !== null)->all();
        $result = $calculator->calculate($data['quantity'], $data['unit_price'], $costs);

        return ApiResponse::ok([
            'gross_revenue' => $result['gross_revenue'],
            'total_costs' => $result['total_costs'],
            'estimated_net_return' => $result['estimated_net_return'],
            'estimated_net_per_kg' => $result['estimated_net_per_unit'],
            'currency' => 'INR',
            'assumptions' => 'Estimate only, not a guaranteed earning. Costs as entered; final amount depends on accepted weight and grade.',
        ]);
    }
}
