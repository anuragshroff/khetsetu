<?php

use App\Support\Database\Schema as KS;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Crop catalogue (AD6), markets, price sources (AD7), price records, imports and farmer price alerts (F9). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('crops', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('name');
            $t->string('code', 5)->unique(); // TOM, ONI…
            $t->string('category', 30); // vegetable | fruit | grain | pulse | spice
            $t->string('scientific_name')->nullable();
            $t->string('default_unit', 10)->default('kg');
            $t->json('names')->nullable(); // {"mr": "टोमॅटो", "hi": "टमाटर", "bn": "টমেটো"}
            $t->json('grades')->nullable(); // ["A", "B", "mixed"] or size bands like "45 mm+"
            $t->boolean('active')->default(true);
            $t->timestamps();
        });

        Schema::create('crop_varieties', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('crop_id')->constrained()->cascadeOnDelete();
            $t->string('name'); // Hybrid (Abhinav), Red 45 mm+, Jyoti
            $t->boolean('active')->default(true);
            $t->timestamps();
            $t->unique(['crop_id', 'name']);
        });

        Schema::create('markets', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('name'); // Pimpalgaon, Lasalgaon, Pune · Gultekdi
            $t->string('agmarknet_code', 20)->nullable()->unique();
            $t->string('enam_code', 20)->nullable();
            $t->string('district')->nullable();
            $t->string('state')->nullable();
            KS::point($t, 'location');
            $t->timestamps();
        });
        KS::spatialIndex('markets', 'location');

        Schema::create('price_sources', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('name');
            $t->string('source_type', 30); // agmarknet | enam | official_publication | operator | manual
            $t->text('source_url')->nullable();
            $t->string('update_frequency', 30)->nullable(); // daily | weekly | manual
            $t->boolean('active')->default(true);
            $t->timestamp('last_synced_at')->nullable();
            $t->text('last_error')->nullable();
            $t->timestamps();
        });

        Schema::create('market_prices', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('crop_id')->constrained();
            $t->foreignUuid('crop_variety_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignUuid('market_id')->constrained();
            $t->foreignUuid('source_id')->constrained('price_sources');
            KS::money($t, 'minimum_price')->nullable();
            KS::money($t, 'maximum_price')->nullable();
            KS::money($t, 'modal_price')->nullable();
            $t->string('price_type', 20); // modal | minimum | maximum | negotiated | estimated (§5.2 G)
            $t->string('unit', 10)->default('quintal');
            $t->char('currency', 3)->default('INR');
            $t->string('quality_status', 20)->default('unverified'); // unverified | verified | rejected
            $t->timestamp('observed_at');
            $t->timestamp('fetched_at');
            $t->timestamps();
            $t->unique(['crop_id', 'market_id', 'source_id', 'price_type', 'observed_at'], 'market_prices_natural_key');
            $t->index(['crop_id', 'observed_at']);
        });
        KS::checks('market_prices', [
            'non_negative' => '(minimum_price IS NULL OR minimum_price >= 0) AND (maximum_price IS NULL OR maximum_price >= 0) AND (modal_price IS NULL OR modal_price >= 0)',
            'min_le_max' => 'minimum_price IS NULL OR maximum_price IS NULL OR minimum_price <= maximum_price',
            'price_type' => "price_type IN ('modal', 'minimum', 'maximum', 'negotiated', 'estimated')",
        ]);

        Schema::create('price_history_imports', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('source_id')->constrained('price_sources');
            $t->string('status', 20)->default('running'); // running | completed | failed
            $t->unsignedInteger('rows_total')->default(0);
            $t->unsignedInteger('rows_imported')->default(0);
            $t->unsignedInteger('rows_failed')->default(0);
            $t->json('errors')->nullable();
            $t->timestamp('started_at');
            $t->timestamp('finished_at')->nullable();
            $t->timestamps();
        });

        Schema::create('price_alerts', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignUuid('crop_id')->constrained();
            $t->foreignUuid('market_id')->nullable()->constrained()->nullOnDelete(); // null = any nearby mandi
            KS::money($t, 'threshold_price');
            $t->string('direction', 5)->default('above'); // above | below
            $t->boolean('active')->default(true);
            $t->timestamp('last_triggered_at')->nullable();
            $t->timestamps();
        });
        KS::checks('price_alerts', ['direction' => "direction IN ('above', 'below')", 'threshold' => 'threshold_price >= 0']);
    }

    public function down(): void
    {
        foreach (['price_alerts', 'price_history_imports', 'market_prices', 'price_sources', 'markets', 'crop_varieties', 'crops'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
