<?php

use App\Support\Database\Schema as KS;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Transporters and vehicles, pooled shipments (F11, O1), quotes (B4, L1) and tracking events (B5, L2). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transport_providers', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignUuid('organization_id')->nullable()->constrained()->nullOnDelete();
            $t->string('name'); // Sahyadri Logistics
            $t->string('phone', 20)->nullable();
            $t->string('verification_status', 20)->default('pending');
            $t->unsignedTinyInteger('reliability_score')->nullable();
            $t->timestamps();
            $t->softDeletes();
        });

        Schema::create('vehicles', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('transport_provider_id')->constrained()->cascadeOnDelete();
            $t->string('registration_number', 15)->unique(); // MH15 AB 1234
            $t->string('type', 20); // pickup | lcv | truck | reefer
            KS::quantity($t, 'capacity_kg');
            $t->boolean('active')->default(true);
            $t->timestamps();
        });
        KS::checks('vehicles', ['capacity' => 'capacity_kg > 0']);

        Schema::create('shipments', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('shipment_number', 20)->unique(); // SHP-0142
            $t->foreignUuid('origin_hub_id')->nullable()->constrained('collection_hubs')->nullOnDelete();
            $t->foreignUuid('delivery_location_id')->nullable()->constrained('buyer_delivery_locations')->nullOnDelete();
            KS::point($t, 'origin_location');
            KS::point($t, 'destination_location');
            KS::quantity($t, 'total_quantity');
            KS::quantity($t, 'vehicle_capacity')->nullable();
            $t->foreignUuid('transport_provider_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignUuid('vehicle_id')->nullable()->constrained()->nullOnDelete();
            KS::money($t, 'transport_cost')->nullable();
            $t->string('allocation_method', 20)->default('weight'); // weight | volume | fixed | negotiated (§15.4)
            $t->decimal('distance_km', 7, 2)->nullable();
            $t->timestamp('pickup_date');
            $t->timestamp('expected_delivery')->nullable();
            $t->timestamp('delivered_at')->nullable();
            $t->string('status', 20)->default('proposed');
            $t->timestamps();
            $t->index(['status', 'pickup_date']);
        });
        KS::checks('shipments', [
            'capacity' => 'vehicle_capacity IS NULL OR total_quantity <= vehicle_capacity',
            'positive' => 'total_quantity > 0 AND (transport_cost IS NULL OR transport_cost >= 0)',
            'allocation' => "allocation_method IN ('weight', 'volume', 'fixed', 'negotiated')",
            'status' => "status IN ('proposed', 'quoting', 'confirmed', 'picked_up', 'in_transit', 'delivered', 'cancelled')",
        ]);

        Schema::create('shipment_members', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('shipment_id')->constrained()->cascadeOnDelete();
            $t->foreignUuid('order_id')->constrained();
            $t->foreignUuid('farmer_id')->constrained('farmer_profiles');
            KS::quantity($t, 'allocated_quantity');
            KS::money($t, 'allocated_cost')->default(0);
            $t->string('approval_status', 20)->default('pending'); // pending | approved | declined (F11)
            $t->timestamp('responded_at')->nullable();
            $t->timestamps();
            $t->unique(['shipment_id', 'order_id']);
        });
        KS::checks('shipment_members', [
            'positive' => 'allocated_quantity > 0 AND allocated_cost >= 0',
            'approval' => "approval_status IN ('pending', 'approved', 'declined')",
        ]);

        Schema::create('transport_quotes', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('shipment_id')->constrained()->cascadeOnDelete();
            $t->foreignUuid('transport_provider_id')->constrained()->cascadeOnDelete();
            $t->foreignUuid('vehicle_id')->nullable()->constrained()->nullOnDelete();
            KS::money($t, 'amount');
            $t->timestamp('pickup_at')->nullable();
            $t->timestamp('valid_until')->nullable();
            $t->text('notes')->nullable();
            $t->string('status', 20)->default('submitted'); // submitted | accepted | rejected | withdrawn | expired
            $t->timestamps();
            $t->unique(['shipment_id', 'transport_provider_id']);
        });
        KS::checks('transport_quotes', ['amount' => 'amount > 0']);
        KS::uniqueWhere('transport_quotes', ['shipment_id'], "status = 'accepted'", 'transport_quotes_one_accepted');

        Schema::create('shipment_events', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('shipment_id')->constrained()->cascadeOnDelete();
            $t->string('type', 30); // assigned | arrived_hub | weighed | loaded | departed | location | arrived | delivered | issue
            $t->text('note')->nullable();
            $t->json('data')->nullable(); // e.g. {"order_id": "...", "weighed_kg": 296}
            KS::point($t, 'location');
            $t->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('occurred_at');
            $t->timestamps();
            $t->index(['shipment_id', 'occurred_at']);
        });
    }

    public function down(): void
    {
        foreach (['shipment_events', 'transport_quotes', 'shipment_members', 'shipments', 'vehicles', 'transport_providers'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
