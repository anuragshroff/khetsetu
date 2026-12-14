<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Pricing\MandiNetEstimator;
use App\Http\Controllers\Api\V1\Farmer\OfferController;
use App\Http\Controllers\Controller;
use App\Http\Presenters\FarmerPresenter as P;
use App\Models\Crop;
use App\Models\PriceAlert;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** F9 market prices: nearby mandis (AGMARKNET modal), net after costs, versus the farmer's best buyer offer. */
class MarketPriceController extends Controller
{
    public function index(Request $request, MandiNetEstimator $mandis): JsonResponse
    {
        $data = $request->validate(['crop' => ['nullable', 'string', 'max:5']]);
        $farmer = $request->user()->farmerProfile;

        $priced = Crop::whereIn('id', DB::table('market_prices')->select('crop_id'))->orderBy('name')->get(['id', 'code', 'name']);
        $crop = $priced->firstWhere('code', strtoupper($data['crop'] ?? ''))
            ?? $priced->firstWhere('code', 'TOM')
            ?? $priced->first();

        if (! $crop) {
            return ApiResponse::ok(['crop' => null, 'crops' => [], 'mandis' => [], 'best_offer' => null]);
        }

        $rows = $mandis->forCrop($crop->id, $farmer?->farms()->first());

        $best = null;
        if ($farmer) {
            $offer = OfferController::openMatches($farmer)->whereHas('demand', fn ($q) => $q->where('crop_id', $crop->id))->get()
                ->map(fn ($m) => P::offer($m))->sortByDesc('net_per_kg')->first();
            if ($offer) {
                $best = ['id' => $offer['id'], 'buyer' => $offer['buyer']['short'], 'net_per_kg' => $offer['net_per_kg'], 'provisional' => $offer['provisional']];
            }
        }

        return ApiResponse::ok([
            'crop' => ['id' => $crop->id, 'code' => $crop->code, 'name' => $crop->name],
            'crops' => $priced->map->only('code', 'name')->values(),
            'mandis' => $rows,
            'best_offer' => $best,
            'source' => $rows->isEmpty() ? null : [
                'name' => $rows->first()['source'],
                'observed_at' => P::time($rows->max('observed_at')),
                'fetched_at' => P::time($rows->max('fetched_at')),
            ],
        ]);
    }

    public function alert(Request $request): JsonResponse
    {
        $data = $request->validate([
            'crop' => ['required', 'string', 'exists:crops,code'],
            'price_per_kg' => ['required', 'numeric', 'gt:0', 'max:100000'],
            'direction' => ['nullable', 'in:above,below'],
        ]);
        $alert = PriceAlert::updateOrCreate(
            ['user_id' => $request->user()->id, 'crop_id' => Crop::where('code', $data['crop'])->value('id'), 'market_id' => null, 'direction' => $data['direction'] ?? 'above'],
            ['threshold_price' => round($data['price_per_kg'] * 100, 2), 'active' => true], // stored per quintal, like mandi prices
        );

        return ApiResponse::created(['id' => $alert->id], 'Price alert saved');
    }
}
