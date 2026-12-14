<?php

use App\Support\Database\Schema as KS;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Harvest forecasts (F2) stay separate from confirmed produce lots (PRD Module C/D). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('harvest_forecasts', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('farmer_id')->constrained('farmer_profiles')->cascadeOnDelete();
            $t->foreignUuid('farm_id')->constrained()->cascadeOnDelete();
            $t->foreignUuid('crop_id')->constrained();
            $t->foreignUuid('crop_variety_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignUuid('collection_hub_id')->nullable()->constrained()->nullOnDelete(); // null = farm-gate pickup
            $t->string('variety')->nullable(); // free text when not in the catalogue
            KS::quantity($t, 'expected_quantity');
            $t->string('quantity_unit', 10)->default('kg');
            $t->date('expected_harvest_date');
            $t->unsignedTinyInteger('availability_days')->default(5); // "Available for 5 days after this date"
            $t->string('estimated_quality', 10)->nullable(); // A | B | mixed
            $t->string('status', 20)->default('forecasted');
            $t->text('notes')->nullable();
            $t->timestamps();
            $t->index(['crop_id', 'status', 'expected_harvest_date']);
        });
        KS::checks('harvest_forecasts', [
            'quantity' => 'expected_quantity > 0',
            'status' => "status IN ('draft', 'forecasted', 'partially_reserved', 'fully_reserved', 'harvested', 'cancelled')",
        ]);

        Schema::create('produce_lots', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('farmer_id')->constrained('farmer_profiles')->cascadeOnDelete();
            $t->foreignUuid('farm_id')->constrained()->cascadeOnDelete();
            $t->foreignUuid('crop_id')->constrained();
            $t->foreignUuid('crop_variety_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignUuid('harvest_forecast_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignUuid('collection_hub_id')->nullable()->constrained()->nullOnDelete();
            KS::quantity($t, 'available_quantity');
            KS::quantity($t, 'reserved_quantity')->default(0);
            KS::quantity($t, 'sold_quantity')->default(0);
            $t->string('unit', 10)->default('kg');
            $t->string('quality_grade', 10)->nullable();
            KS::money($t, 'asking_price')->nullable();
            $t->date('available_from');
            $t->timestamp('expires_at')->nullable();
            $t->string('status', 20)->default('draft');
            $t->timestamps();
            $t->index(['crop_id', 'status', 'available_from']);
        });
        // PRD §12.4: reserved + sold can never exceed what is available.
        KS::checks('produce_lots', [
            'quantities' => 'available_quantity >= 0 AND reserved_quantity >= 0 AND sold_quantity >= 0 AND reserved_quantity + sold_quantity <= available_quantity',
            'price' => 'asking_price IS NULL OR asking_price >= 0',
            'status' => "status IN ('draft', 'forecasted', 'available', 'partially_reserved', 'fully_reserved', 'sold', 'expired', 'cancelled')",
        ]);

        Schema::create('listing_images', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('produce_lot_id')->constrained()->cascadeOnDelete();
            $t->string('path');
            $t->unsignedTinyInteger('sort')->default(0);
            $t->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['listing_images', 'produce_lots', 'harvest_forecasts'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
