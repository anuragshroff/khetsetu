<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\FarmerProfile;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** A4–A6: profile, first farm, crops and payout account in one transaction. */
class FarmerOnboardingController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'village' => ['required', 'string', 'max:120'],
            'farm_area_acres' => ['required', 'numeric', 'gt:0', 'max:10000', 'decimal:0,2'],
            'crops' => ['required', 'array', 'min:1'],
            'crops.*' => ['string', 'max:60'],
            'collection_hub_id' => ['nullable', 'uuid', 'exists:collection_hubs,id'],
            'account_holder' => ['required', 'string', 'max:120'],
            'account_number' => ['required', 'digits_between:11,16'],
            'ifsc' => ['required', 'regex:/^[A-Z]{4}0[A-Z0-9]{6}$/'],
        ]);

        $user = $request->user();

        $profile = DB::transaction(function () use ($user, $data) {
            [$village, $district] = array_map('trim', array_pad(explode(',', $data['village'], 2), 2, null));

            $user->update(['name' => $data['name']]);

            /** @var FarmerProfile $profile */
            $profile = $user->farmerProfile()->firstOrNew();
            $profile->fill([
                'farmer_code' => $profile->farmer_code ?? 'KS-'.strtoupper(substr((string) $district ?: 'IND', 0, 3)).'-'.str_pad((string) $user->id, 4, '0', STR_PAD_LEFT),
                'village' => $village,
                'district' => $district,
                'crops' => $data['crops'],
                'collection_hub_id' => $data['collection_hub_id'] ?? $profile->collection_hub_id,
                'account_holder' => $data['account_holder'],
                'account_number' => $data['account_number'],
                'account_last4' => substr($data['account_number'], -4),
                'ifsc' => $data['ifsc'],
                'payout_verification_status' => 'pending',
            ])->save();

            if (! $profile->farms()->exists()) {
                $profile->farms()->create([
                    'name' => 'Main farm',
                    'area' => $data['farm_area_acres'],
                    'area_unit' => 'acre',
                    'village' => $village,
                    'district' => $district,
                ]);
            }

            if (! $user->hasRole('farmer')) {
                $user->roles()->create(['role' => 'farmer']);
            }

            return $profile;
        });

        // TODO: dispatch ₹1 penny-drop verification job via Payments adapter.

        return ApiResponse::ok($profile->load('farms'), 'Farmer profile saved');
    }
}
