<?php

namespace App\Http\Controllers\Api\V1\Farmer;

use App\Http\Controllers\Controller;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** F12 alert channels and location sharing. */
class PreferenceController extends Controller
{
    private const FIELDS = ['sms', 'whatsapp', 'voice_call', 'email', 'share_farm_location'];

    public function show(Request $request): JsonResponse
    {
        return ApiResponse::ok($this->present($request));
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate(array_fill_keys(self::FIELDS, ['sometimes', 'boolean']));
        $request->user()->notificationPreference()->updateOrCreate([], $data);

        return ApiResponse::ok($this->present($request), 'Preferences saved');
    }

    private function present(Request $request): array
    {
        $p = $request->user()->notificationPreference()->first();
        $defaults = ['sms' => true, 'whatsapp' => true, 'voice_call' => false, 'email' => false, 'share_farm_location' => true];

        return collect(self::FIELDS)->mapWithKeys(fn ($f) => [$f => $p ? (bool) $p->{$f} : $defaults[$f]])->all();
    }
}
