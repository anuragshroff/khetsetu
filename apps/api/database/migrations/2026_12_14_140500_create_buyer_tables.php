<?php

use App\Support\Database\Schema as KS;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Buyer businesses (W2–W3), delivery locations (W4), procurement requirements (B3). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('buyer_profiles', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $t->foreignUuid('organization_id')->nullable()->constrained()->nullOnDelete();
            $t->string('business_name');
            $t->string('business_type', 30); // wholesaler | retailer | restaurant | processor | exporter | institution
            $t->string('gstin', 15)->nullable();
            $t->string('pan', 10)->nullable();
            $t->string('verification_status', 20)->default('pending');
            $t->text('address')->nullable();
            KS::point($t, 'location');
            $t->unsignedTinyInteger('reliability_score')->nullable();
            $t->timestamps();
            $t->softDeletes();
        });

        Schema::create('buyer_delivery_locations', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('buyer_id')->constrained('buyer_profiles')->cascadeOnDelete();
            $t->string('label'); // FreshMart DC, Pune
            $t->text('address');
            KS::point($t, 'location');
            $t->string('receiving_hours')->nullable();
            $t->boolean('is_default')->default(false);
            $t->timestamps();
        });
        KS::uniqueWhere('buyer_delivery_locations', ['buyer_id'], 'is_default', 'buyer_delivery_locations_one_default');

        Schema::create('buyer_demands', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('reference', 20)->unique(); // REQ-0142
            $t->foreignUuid('buyer_id')->constrained('buyer_profiles')->cascadeOnDelete();
            $t->foreignUuid('crop_id')->constrained();
            $t->foreignUuid('crop_variety_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignUuid('delivery_location_id')->nullable()->constrained('buyer_delivery_locations')->nullOnDelete();
            KS::quantity($t, 'required_quantity');
            KS::quantity($t, 'fulfilled_quantity')->default(0);
            $t->string('unit', 10)->default('kg');
            $t->string('minimum_quality', 20)->nullable();
            KS::money($t, 'maximum_price')->nullable();
            $t->date('delivery_date');
            KS::point($t, 'delivery_location', false);
            $t->text('packaging')->nullable();
            $t->string('payment_terms', 50)->nullable(); // "on delivery", "T+1"
            $t->boolean('allow_pooling')->default(true);
            $t->unsignedSmallInteger('match_radius_km')->default(100);
            $t->string('status', 20)->default('draft');
            $t->timestamp('published_at')->nullable();
            $t->timestamps();
            $t->index(['crop_id', 'status', 'delivery_date']);
        });
        KS::spatialIndex('buyer_demands', 'delivery_location');
        KS::checks('buyer_demands', [
            'quantities' => 'required_quantity > 0 AND fulfilled_quantity >= 0 AND fulfilled_quantity <= required_quantity',
            'price' => 'maximum_price IS NULL OR maximum_price >= 0',
            'status' => "status IN ('draft', 'published', 'matching', 'partially_fulfilled', 'fulfilled', 'expired', 'cancelled')",
        ]);
    }

    public function down(): void
    {
        foreach (['buyer_demands', 'buyer_delivery_locations', 'buyer_profiles'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
