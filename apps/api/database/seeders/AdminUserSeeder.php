<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Creates (or updates) the platform admin. Admin has no sign-up, so this is how the first admin gets in.
 *
 * - Local: falls back to admin@khetsetu.test / password.
 * - Anywhere else: needs ADMIN_EMAIL and a 12+ character ADMIN_PASSWORD in .env, so a server never gets a
 *   known password (PRD rule 9). Run on a server with: php artisan db:seed --class=AdminUserSeeder --force
 */
class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $local = app()->environment('local');
        $email = mb_strtolower(trim((string) (config('khetsetu.admin.email') ?: ($local ? 'admin@khetsetu.test' : ''))));
        $password = (string) (config('khetsetu.admin.password') ?: ($local ? 'password' : ''));
        $name = (string) (config('khetsetu.admin.name') ?: 'KhetSetu Admin');

        if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->command?->warn('Admin user skipped: set ADMIN_EMAIL in .env.');

            return;
        }
        if (! $local && mb_strlen($password) < 12) {
            $this->command?->warn('Admin user skipped: set ADMIN_PASSWORD (12+ characters) in .env.');

            return;
        }

        $admin = User::updateOrCreate(
            ['email' => $email],
            ['name' => $name, 'password' => $password, 'email_verified_at' => now(), 'status' => 'active'],
        );
        $admin->roles()->firstOrCreate(['role' => 'admin']);

        $this->command?->info("Admin user ready: {$email}");
    }
}
