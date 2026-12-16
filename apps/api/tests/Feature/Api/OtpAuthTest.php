<?php

namespace Tests\Feature\Api;

use App\Models\OtpCode;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class OtpAuthTest extends TestCase
{
    use RefreshDatabase;

    private function signIn(string $phone): string
    {
        $this->postJson('/api/v1/auth/otp/send', ['phone' => $phone])->assertOk()->assertJsonPath('success', true);
        OtpCode::latest()->first()->update(['code_hash' => Hash::make('123456')]);

        return $this->postJson('/api/v1/auth/otp/verify', ['phone' => $phone, 'code' => '123456'])
            ->assertOk()
            ->assertJsonPath('data.user.roles.0', 'farmer')
            ->json('data.token');
    }

    public function test_farmer_signs_in_with_phone_and_otp(): void
    {
        $token = $this->signIn('+919876543210');

        $this->withToken($token)->getJson('/api/v1/auth/me')
            ->assertOk()->assertJsonPath('data.phone', '+919876543210');
    }

    public function test_wrong_code_returns_error_envelope(): void
    {
        $this->postJson('/api/v1/auth/otp/send', ['phone' => '+919876543210']);

        $this->postJson('/api/v1/auth/otp/verify', ['phone' => '+919876543210', 'code' => '000000'])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonStructure(['errors' => ['code']]);
    }

    public function test_net_return_over_the_api(): void
    {
        $token = $this->signIn('+919000000001');

        $this->withToken($token)->postJson('/api/v1/net-return/calculate', [
            'quantity' => 500, 'unit_price' => 22, 'transport_cost' => 1000, 'handling_cost' => 300, 'packaging_cost' => 200,
        ])->assertOk()
            ->assertJsonPath('data.estimated_net_return', '9500.00')
            ->assertJsonPath('data.estimated_net_per_kg', '19.00');
    }

    public function test_protected_routes_need_a_token(): void
    {
        $this->getJson('/api/v1/auth/me')->assertStatus(401)->assertJsonPath('success', false);
    }

    public function test_farmer_onboarding_saves_profile_farm_and_encrypted_account(): void
    {
        $token = $this->signIn('+919822041736');

        $this->withToken($token)->postJson('/api/v1/farmers/onboarding', [
            'name' => 'Ramesh Patil',
            'village' => 'Sinnar, Nashik',
            'farm_area_acres' => 3.5,
            'crops' => ['Tomato', 'Onion'],
            'account_holder' => 'Ramesh Patil',
            'account_number' => '301822454821',
            'ifsc' => 'SBIN0001234',
        ])->assertOk()
            ->assertJsonPath('data.account_last4', '4821')
            ->assertJsonMissingPath('data.account_number')
            ->assertJsonPath('data.farms.0.area', '3.50');

        $raw = DB::table('farmer_profiles')->value('account_number');
        $this->assertNotSame('301822454821', $raw);

        $this->withToken($token)->getJson('/api/v1/auth/me')->assertJsonPath('data.name', 'Ramesh Patil');
    }

    public function test_onboarding_rejects_a_bad_ifsc(): void
    {
        $token = $this->signIn('+919822041737');

        $this->withToken($token)->postJson('/api/v1/farmers/onboarding', [
            'name' => 'A', 'village' => 'Sinnar', 'farm_area_acres' => 1, 'crops' => ['Tomato'],
            'account_holder' => 'A', 'account_number' => '301822454821', 'ifsc' => 'SBIN1234',
        ])->assertStatus(422)->assertJsonStructure(['errors' => ['ifsc']]);
    }

    public function test_demo_number_signs_in_with_the_fixed_code(): void
    {
        config(['khetsetu.otp.demo_phones' => ['+919999900001'], 'khetsetu.otp.demo_code' => '123456']);

        // The app sends the number as typed; it is normalised to E.164 before the allowlist check.
        $this->postJson('/api/v1/auth/otp/send', ['phone' => '99999 00001'])->assertOk();
        $this->postJson('/api/v1/auth/otp/verify', ['phone' => '99999 00001', 'code' => '123456'])
            ->assertOk()->assertJsonPath('data.user.phone', '+919999900001');
    }

    public function test_the_demo_code_does_not_work_for_other_numbers(): void
    {
        config(['khetsetu.otp.demo_phones' => ['+919999900001'], 'khetsetu.otp.demo_code' => '123456']);

        $this->postJson('/api/v1/auth/otp/send', ['phone' => '+919876543210'])->assertOk();
        $this->postJson('/api/v1/auth/otp/verify', ['phone' => '+919876543210', 'code' => '123456'])->assertStatus(422);
    }

    public function test_demo_sign_in_is_off_without_a_code(): void
    {
        config(['khetsetu.otp.demo_phones' => ['+919999900001'], 'khetsetu.otp.demo_code' => null]);

        $this->postJson('/api/v1/auth/otp/send', ['phone' => '+919999900001'])->assertOk();
        $this->postJson('/api/v1/auth/otp/verify', ['phone' => '+919999900001', 'code' => '123456'])->assertStatus(422);
    }
}
