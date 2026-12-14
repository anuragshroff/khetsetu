<?php

namespace Database\Seeders;

use App\Models\Crop;
use App\Models\Market;
use App\Models\PriceSource;
use App\Support\Database\Schema as KS;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/** Reference data needed in every environment: crop catalogue, mandis, price sources. */
class CatalogueSeeder extends Seeder
{
    public function run(): void
    {
        $crops = [
            ['Tomato', 'TOM', 'vegetable', ['mr' => 'टोमॅटो', 'hi' => 'टमाटर', 'bn' => 'টমেটো'], ['A', 'B', 'mixed'], ['Hybrid (Abhinav)', 'Local']],
            ['Onion', 'ONI', 'vegetable', ['mr' => 'कांदा', 'hi' => 'प्याज़', 'bn' => 'পেঁয়াজ'], ['45 mm+', '35–45 mm', 'mixed'], ['Red', 'White']],
            ['Potato', 'POT', 'vegetable', ['mr' => 'बटाटा', 'hi' => 'आलू', 'bn' => 'আলু'], ['A', 'B'], ['Jyoti', 'Kufri Pukhraj']],
            ['Green chilli', 'CHI', 'vegetable', ['mr' => 'हिरवी मिरची', 'hi' => 'हरी मिर्च', 'bn' => 'কাঁচা লঙ্কা'], ['A', 'B'], ['G4']],
            ['Cauliflower', 'CAU', 'vegetable', ['mr' => 'फुलकोबी', 'hi' => 'फूलगोभी', 'bn' => 'ফুলকপি'], ['A', 'B'], ['Snowball']],
            ['Grapes', 'GRA', 'fruit', ['mr' => 'द्राक्षे', 'hi' => 'अंगूर', 'bn' => 'আঙুর'], ['export', 'A', 'B'], ['Thompson Seedless', 'Sharad']],
            ['Pomegranate', 'POM', 'fruit', ['mr' => 'डाळिंब', 'hi' => 'अनार', 'bn' => 'ডালিম'], ['A', 'B'], ['Bhagwa']],
        ];
        foreach ($crops as [$name, $code, $category, $names, $grades, $varieties]) {
            $crop = Crop::updateOrCreate(['code' => $code], compact('name', 'category', 'names', 'grades'));
            foreach ($varieties as $variety) {
                $crop->varieties()->firstOrCreate(['name' => $variety]);
            }
        }

        $markets = [
            ['Pimpalgaon', 'Nashik', 20.1700, 73.9900],
            ['Lasalgaon', 'Nashik', 20.1500, 74.2300],
            ['Nashik', 'Nashik', 19.9975, 73.7898],
            ['Pune · Gultekdi', 'Pune', 18.4900, 73.8650],
            ['Vashi (APMC Navi Mumbai)', 'Thane', 19.0790, 73.0080],
        ];
        foreach ($markets as [$name, $district, $lat, $lng]) {
            $market = Market::updateOrCreate(['name' => $name], ['district' => $district, 'state' => 'Maharashtra']);
            if (KS::isPostgres()) {
                DB::update('UPDATE markets SET location = ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography WHERE id = ?', [$lng, $lat, $market->id]);
            }
        }

        PriceSource::updateOrCreate(['name' => 'AGMARKNET'], [
            'source_type' => 'agmarknet',
            'source_url' => 'https://agmarknet.gov.in',
            'update_frequency' => 'daily',
        ]);
        PriceSource::updateOrCreate(['name' => 'Manual entry (operations)'], [
            'source_type' => 'manual',
            'update_frequency' => 'manual',
        ]);
    }
}
