<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Identity\OtpService;
use App\Http\Controllers\Controller;
use App\Models\BuyerProfile;
use App\Models\User;
use App\Support\ApiResponse;
use App\Support\Workspaces;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    private const PHONE_RULE = ['required', 'string', 'regex:/^\+91[6-9]\d{9}$/'];

    public function sendOtp(Request $request, OtpService $otp): JsonResponse
    {
        $rawPhone = preg_replace('/[\s\-()]+/', '', (string) $request->input('phone', ''));
        if (preg_match('/^[6-9]\d{9}$/', $rawPhone)) {
            $rawPhone = '+91'.$rawPhone;
        }
        $request->merge(['phone' => $rawPhone]);

        $data = $request->validate(['phone' => self::PHONE_RULE], [
            'phone.regex' => 'Enter a valid 10-digit Indian mobile number.',
        ]);
        $otp->send($data['phone']);

        return ApiResponse::ok(['expires_in' => config('khetsetu.otp.ttl')], 'Code sent');
    }

    public function verifyOtp(Request $request, OtpService $otp): JsonResponse
    {
        $rawPhone = preg_replace('/[\s\-()]+/', '', (string) $request->input('phone', ''));
        if (preg_match('/^[6-9]\d{9}$/', $rawPhone)) {
            $rawPhone = '+91'.$rawPhone;
        }
        $request->merge(['phone' => $rawPhone]);

        $data = $request->validate([
            'phone' => self::PHONE_RULE,
            'code' => ['required', 'digits:6'],
            'device_name' => ['nullable', 'string', 'max:100'],
        ], [
            'phone.regex' => 'Enter a valid 10-digit Indian mobile number.',
        ]);

        $user = $otp->verify($data['phone'], $data['code']);
        $token = $user->createToken($data['device_name'] ?? 'mobile')->plainTextToken;

        return ApiResponse::ok([
            'token' => $token,
            'user' => $this->present($user->load('roles', 'farmerProfile', 'buyerProfile'), true),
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

    /** Create a buyer account (W2): user + buyer role + pending buyer profile → Sanctum token. */
    public function register(Request $request): JsonResponse
    {
        $rawPhone = preg_replace('/[\s\-()]+/', '', (string) $request->input('phone', ''));
        if (preg_match('/^[6-9]\d{9}$/', $rawPhone)) {
            $rawPhone = '+91'.$rawPhone;
        }
        $request->merge([
            'phone' => $rawPhone,
            'email' => mb_strtolower(trim((string) $request->input('email', ''))),
        ]);

        $data = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'phone' => [...self::PHONE_RULE, 'unique:users,phone'],
            'company_name' => ['required', 'string', 'min:2', 'max:180'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:10', 'regex:/\d/', 'max:255'],
            'device_name' => ['nullable', 'string', 'max:100'],
        ], [
            'phone.regex' => 'Enter a valid 10-digit Indian mobile number.',
            'phone.unique' => 'An account with this mobile number already exists.',
            'email.unique' => 'An account with this work email already exists.',
            'password.min' => 'Password must be at least 10 characters.',
            'password.regex' => 'Password must include at least one number.',
        ]);

        $user = DB::transaction(function () use ($data) {
            $user = User::create([
                'name' => trim($data['name']),
                'email' => $data['email'],
                'phone' => $data['phone'],
                'password' => $data['password'],
                'status' => 'active',
                'preferred_language' => 'en',
            ]);

            $user->roles()->create(['role' => 'buyer']);

            BuyerProfile::create([
                'user_id' => $user->id,
                'business_name' => trim($data['company_name']),
                'business_type' => 'wholesaler',
                'verification_status' => 'pending',
                'receiving_contact' => trim($data['name']).' · '.$data['phone'],
            ]);

            return $user;
        });

        $token = $user->createToken($data['device_name'] ?? 'portal', ['*'], now()->addDays(14))->plainTextToken;

        return ApiResponse::created([
            'token' => $token,
            'user' => $this->present($user->load('roles', 'buyerProfile'), true),
        ], 'Account created.');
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

    /** Send a password reset token/link for portal users without leaking account existence. */
    public function forgotPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
        ]);

        $email = mb_strtolower($data['email']);
        $user = User::with('roles')->where('email', $email)->first();

        if ($user && $user->status !== 'suspended' && $user->hasRole('buyer', 'fpo_admin', 'logistics', 'operations', 'admin')) {
            $token = Password::broker()->createToken($user);
            $user->sendPasswordResetNotification($token);

            if (app()->environment('local')) {
                $frontendUrl = rtrim((string) env('FRONTEND_URL', 'http://localhost:3000'), '/');
                Log::info('KhetSetu portal password reset link', [
                    'email' => $email,
                    'url' => $frontendUrl.'/reset-password?token='.$token.'&email='.urlencode($email),
                ]);
            }
        }

        return ApiResponse::ok(null, 'If a portal account matches that email, a reset link has been sent.');
    }

    /** Complete a password reset with a valid token and revoke active tokens. */
    public function resetPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'token' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', PasswordRule::default(), 'confirmed'],
        ]);

        $status = Password::broker()->reset(
            [
                'email' => mb_strtolower($data['email']),
                'password' => $data['password'],
                'password_confirmation' => $request->input('password_confirmation'),
                'token' => $data['token'],
            ],
            function (User $user, string $password): void {
                $user->forceFill([
                    'password' => $password,
                    'remember_token' => Str::random(60),
                ])->save();

                $user->tokens()->delete();
                event(new PasswordReset($user));
            },
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages(['email' => [__($status)]]);
        }

        return ApiResponse::ok(null, 'Your password has been reset. You can sign in now.');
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
