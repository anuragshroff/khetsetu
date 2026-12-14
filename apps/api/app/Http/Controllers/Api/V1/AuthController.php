<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Identity\OtpService;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\ApiResponse;
use App\Support\Workspaces;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    private const PHONE_RULE = ['required', 'string', 'regex:/^\+91[6-9]\d{9}$/'];

    public function sendOtp(Request $request, OtpService $otp): JsonResponse
    {
        $data = $request->validate(['phone' => self::PHONE_RULE]);
        $otp->send($data['phone']);

        return ApiResponse::ok(['expires_in' => config('khetsetu.otp.ttl')], 'Code sent');
    }

    public function verifyOtp(Request $request, OtpService $otp): JsonResponse
    {
        $data = $request->validate([
            'phone' => self::PHONE_RULE,
            'code' => ['required', 'digits:6'],
            'device_name' => ['nullable', 'string', 'max:100'],
        ]);

        $user = $otp->verify($data['phone'], $data['code']);
        $token = $user->createToken($data['device_name'] ?? 'mobile')->plainTextToken;

        return ApiResponse::ok([
            'token' => $token,
            'user' => $this->present($user->load('roles', 'farmerProfile')),
        ], 'Signed in');
    }

    /** Portal sign-in (W1): work email + password → Sanctum token. Farmers use OTP instead. */
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'max:255'],
            'device_name' => ['nullable', 'string', 'max:100'],
        ]);

        $user = User::where('email', mb_strtolower($data['email']))->first();
        if (! $user || ! $user->password || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => 'That email and password do not match.']);
        }
        abort_if($user->status === 'suspended', 403, 'This account is suspended. Contact KhetSetu support.');
        abort_unless($user->hasRole('buyer', 'fpo_admin', 'logistics', 'operations', 'admin'), 403, 'Farmers sign in on the KhetSetu app with their phone number.');

        $token = $user->createToken($data['device_name'] ?? 'portal', ['*'], now()->addDays(14))->plainTextToken;

        return ApiResponse::ok(['token' => $token, 'user' => $this->present($user->load('roles'), true)], 'Signed in');
    }

    public function me(Request $request): JsonResponse
    {
        return ApiResponse::ok($this->present($request->user()->load('roles', 'farmerProfile', 'buyerProfile'), true));
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'preferred_language' => ['sometimes', 'in:en,mr,hi,bn'],
        ]);
        $request->user()->update($data);

        return ApiResponse::ok($this->present($request->user()->fresh('roles')), 'Profile updated');
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return ApiResponse::ok(null, 'Signed out');
    }

    private function present($user, bool $withWorkspace = false): array
    {
        return [
            ...($withWorkspace ? ['workspaces' => Workspaces::for($user)] : []),
            'id' => $user->id,
            'name' => $user->name,
            'phone' => $user->phone,
            'email' => $user->email,
            'status' => $user->status,
            'preferred_language' => $user->preferred_language,
            'roles' => $user->roles->pluck('role'),
            'farmer_profile' => $user->relationLoaded('farmerProfile') ? $user->farmerProfile : null,
            'buyer_profile' => $user->relationLoaded('buyerProfile') ? $user->buyerProfile : null,
        ];
    }
}
