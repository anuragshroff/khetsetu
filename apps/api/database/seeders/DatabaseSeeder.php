<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([CatalogueSeeder::class, SettingsSeeder::class]);

        // Never create a known-password admin or demo data outside local development (PRD rule 9).
        if (! app()->environment('local')) {
            return;
        }

        $admin = User::updateOrCreate(
            ['email' => 'admin@khetsetu.test'],
            ['name' => 'KhetSetu Admin', 'password' => 'password', 'email_verified_at' => now(), 'status' => 'active'],
        );
        $admin->roles()->firstOrCreate(['role' => 'admin']);

        $this->call(DemoSeeder::class);
    }
}
