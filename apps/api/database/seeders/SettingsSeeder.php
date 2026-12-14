<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/** Platform defaults editable from Admin › Settings (AD5). Existing values are kept. */
class SettingsSeeder extends Seeder
{
    public function run(): void
    {
        $defaults = [
            'matching.weights' => ['q' => 0.30, 'd' => 0.25, 't' => 0.20, 'p' => 0.15, 'r' => 0.10],
            'matching.default_radius_km' => 100,
            'matching.recommendation_ttl_hours' => 48,
            'verification.auto_approve_farmers' => false,
            'logistics.default_allocation_method' => 'weight',
            'payouts.target_hours_after_delivery' => 24,
        ];

        foreach ($defaults as $key => $value) {
            DB::table('system_settings')->insertOrIgnore([
                'key' => $key,
                'value' => json_encode($value),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }
}
