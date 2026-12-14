<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $this->get(route('dashboard'))->assertRedirect(route('login'));
    }

    public function test_dashboard_redirects_to_the_admin_console()
    {
        $this->actingAs(User::factory()->create())->get(route('dashboard'))->assertRedirect('/admin');
    }

    public function test_non_admins_cannot_open_the_admin_console()
    {
        $this->actingAs(User::factory()->create())->get('/admin')->assertForbidden();
    }

    public function test_admins_can_open_the_admin_console()
    {
        $admin = User::factory()->create();
        $admin->roles()->create(['role' => 'admin']);

        $this->actingAs($admin)->get('/admin')->assertOk();
        $this->actingAs($admin)->get('/admin/catalogue')->assertOk();
    }
}
