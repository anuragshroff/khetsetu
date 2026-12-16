<?php

namespace App\Domain\Identity;

use App\Models\OtpCode;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

final class OtpService
{
    public function send(string $phone): OtpCode
    {
        // Demo numbers (OTP_DEMO_PHONES) get the fixed OTP_DEMO_CODE so testers can sign in without SMS.
        $demo = $this->isDemoPhone($phone);
        $code = $demo ? (string) config('khetsetu.otp.demo_code') : (string) random_int(100000, 999999);

        $otp = OtpCode::create([
            'phone' => $phone,
            'code_hash' => Hash::make($code),
            'expires_at' => now()->addSeconds(config('khetsetu.otp.ttl')),
        ]);

        if ($demo) {
            return $otp;
        }

        if (config('khetsetu.otp.log_only')) {
            Log::info('OTP for '.substr($phone, 0, -4).'****', ['code' => $code]);
        }
        // TODO: dispatch SMS via Integrations\Messaging\Sms adapter.

        return $otp;
    }

    /** True when demo sign-in is configured (a 6-digit code and at least one number) and this phone is on the list. */
    public function isDemoPhone(string $phone): bool
    {
        $code = (string) config('khetsetu.otp.demo_code');

        return preg_match('/^\d{6}$/', $code) === 1 && in_array($phone, config('khetsetu.otp.demo_phones'), true);
    }

    /** Verifies the latest live code and returns the (possibly new) farmer user. */
    public function verify(string $phone, string $code): User
    {
        return DB::transaction(function () use ($phone, $code) {
            $otp = OtpCode::where('phone', $phone)
                ->whereNull('consumed_at')
                ->where('expires_at', '>', now())
                ->latest()
                ->lockForUpdate()
                ->first();

            if (! $otp || $otp->attempts >= config('khetsetu.otp.max_attempts')) {
                throw ValidationException::withMessages(['code' => 'The code has expired. Ask for a new one.']);
            }

            if (! Hash::check($code, $otp->code_hash)) {
                $otp->increment('attempts');
                throw ValidationException::withMessages(['code' => 'The code does not match.']);
            }

            $otp->update(['consumed_at' => now()]);

            $user = User::firstOrCreate(['phone' => $phone], ['status' => 'active']);
            $user->forceFill(['phone_verified_at' => $user->phone_verified_at ?? now()])->save();

            if ($user->wasRecentlyCreated) {
                $user->roles()->create(['role' => 'farmer']);
            }

            return $user;
        });
    }
}
