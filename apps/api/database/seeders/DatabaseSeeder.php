<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // The admin seeder only uses a known password locally; elsewhere it needs ADMIN_EMAIL / ADMIN_PASSWORD.
        $this->call([CatalogueSeeder::class, SettingsSeeder::class, AdminUserSeeder::class]);

        // Never create demo data outside local development (PRD rule 9).
        if (! app()->environment('local')) {
            return;
        }

        $this->call(DemoSeeder::class);
    }
}
