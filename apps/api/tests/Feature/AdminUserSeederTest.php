<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminUserSeederTest extends TestCase
{
    use RefreshDatabase;

    private function seedIn(string $env, array $admin = []): void
    {
        $this->app['env'] = $env;
        config(['khetsetu.admin' => $admin + ['email' => null, 'password' => null, 'name' => null]]);
        // Same as on a server: php artisan db:seed --class=AdminUserSeeder --force
        $this->artisan('db:seed', ['--class' => AdminUserSeeder::class, '--force' => true])->assertSuccessful();
    }

    public function test_local_falls_back_to_the_demo_admin(): void
    {
        $this->seedIn('local');

        $admin = User::where('email', 'admin@khetsetu.test')->firstOrFail();
        $this->assertTrue($admin->hasRole('admin'));
        $this->assertTrue(Hash::check('password', $admin->password));
    }

    public function test_a_server_without_admin_settings_gets_no_admin(): void
    {
        $this->seedIn('production');

        $this->assertSame(0, User::count());
    }

    public function test_a_server_refuses_a_short_password(): void
    {
        $this->seedIn('production', ['email' => 'ops@example.com', 'password' => 'short']);

        $this->assertSame(0, User::count());
    }

    public function test_a_server_creates_the_configured_admin_who_can_sign_in(): void
    {
        $this->seedIn('production', ['email' => 'Ops@Example.com', 'password' => 'a-long-secret-pass', 'name' => 'Ops Lead']);

        $admin = User::where('email', 'ops@example.com')->firstOrFail();
        $this->assertTrue($admin->hasRole('admin'));
        $this->assertSame('Ops Lead', $admin->name);

        $this->app['env'] = 'testing'; // CSRF checks are only skipped in the testing environment
        $this->post('/login', ['email' => 'ops@example.com', 'password' => 'a-long-secret-pass']);
        $this->assertAuthenticatedAs($admin);

        // Re-running is safe: same user, one admin role.
        $this->seedIn('production', ['email' => 'ops@example.com', 'password' => 'a-long-secret-pass']);
        $this->assertSame(1, User::count());
        $this->assertSame(1, $admin->roles()->where('role', 'admin')->count());
    }
}
