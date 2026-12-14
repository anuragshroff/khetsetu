<?php

use App\Support\Database\Schema as KS;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Agreements (B9) signed by a buyer and one or more pooled farmers; per-farmer orders (F4, B11) with weighed quantities. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('agreements', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('reference', 20)->unique(); // AGR-0151
            $t->foreignUuid('buyer_id')->constrained('buyer_profiles');
            $t->foreignUuid('buyer_demand_id')->nullable()->constrained()->nullOnDelete();
            KS::money($t, 'unit_price');
            KS::quantity($t, 'total_quantity');
            $t->string('unit', 10)->default('kg');
            $t->json('terms'); // quality, rejection rules, payment terms, cost allocation method
            $t->string('document_path')->nullable();
            $t->char('document_hash', 64)->nullable(); // sha256 of the rendered PDF
            $t->string('status', 20)->default('draft'); // draft | sent | signed | void
            $t->timestamp('signed_at')->nullable();
            $t->timestamps();
        });
        KS::checks('agreements', [
            'positive' => 'unit_price >= 0 AND total_quantity > 0',
            'status' => "status IN ('draft', 'sent', 'signed', 'void')",
        ]);

        Schema::create('orders', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('order_number', 20)->unique(); // ORD-0142
            $t->foreignUuid('buyer_id')->constrained('buyer_profiles');
            $t->foreignUuid('farmer_id')->constrained('farmer_profiles');
            $t->foreignUuid('crop_id')->constrained();
            $t->foreignUuid('match_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignUuid('agreement_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignUuid('collection_hub_id')->nullable()->constrained()->nullOnDelete();
            KS::quantity($t, 'total_quantity');
            KS::quantity($t, 'accepted_quantity')->nullable(); // weighed and passed QC at pickup
            KS::quantity($t, 'rejected_quantity')->nullable();
            $t->string('unit', 10)->default('kg');
            KS::money($t, 'unit_price');
            KS::money($t, 'gross_amount');
            KS::money($t, 'estimated_costs')->default(0);
            KS::money($t, 'final_amount')->nullable();
            $t->string('quality_grade', 10)->nullable();
            $t->string('payment_terms', 50);
            $t->string('status', 30)->default('pending_confirmation');
            $t->string('idempotency_key', 64)->nullable()->unique();
            $t->timestamp('confirmed_at')->nullable();
            $t->timestamp('picked_up_at')->nullable();
            $t->timestamp('delivered_at')->nullable();
            $t->timestamp('completed_at')->nullable();
            $t->timestamp('cancelled_at')->nullable();
            $t->timestamps();
            $t->index(['farmer_id', 'status']);
            $t->index(['buyer_id', 'status']);
        });
        KS::checks('orders', [
            'positive' => 'total_quantity > 0 AND unit_price >= 0 AND gross_amount >= 0 AND estimated_costs >= 0',
            'weighed' => '(accepted_quantity IS NULL OR accepted_quantity >= 0) AND (rejected_quantity IS NULL OR rejected_quantity >= 0) AND COALESCE(accepted_quantity, 0) + COALESCE(rejected_quantity, 0) <= total_quantity * 1.10',
            'status' => "status IN ('pending_confirmation', 'confirmed', 'preparing', 'ready_for_pickup', 'picked_up', 'in_transit', 'delivered', 'partially_delivered', 'completed', 'disputed', 'cancelled')",
        ]);

        Schema::create('order_items', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('order_id')->constrained()->cascadeOnDelete();
            $t->foreignUuid('produce_lot_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignUuid('harvest_forecast_id')->nullable()->constrained()->nullOnDelete();
            KS::quantity($t, 'quantity');
            KS::money($t, 'unit_price');
            KS::money($t, 'subtotal');
            $t->timestamps();
        });
        KS::checks('order_items', [
            'positive' => 'quantity > 0 AND unit_price >= 0 AND subtotal >= 0',
            'source' => 'produce_lot_id IS NOT NULL OR harvest_forecast_id IS NOT NULL',
        ]);

        Schema::create('agreement_parties', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('agreement_id')->constrained()->cascadeOnDelete();
            $t->foreignId('user_id')->constrained();
            $t->string('role', 10); // buyer | farmer | fpo
            $t->foreignUuid('order_id')->nullable()->constrained()->nullOnDelete(); // the farmer's own order under this agreement
            KS::quantity($t, 'quantity')->nullable();
            $t->timestamp('signed_at')->nullable();
            $t->string('signature_ip', 45)->nullable();
            $t->string('signature_method', 20)->nullable(); // otp | click | aadhaar_esign
            $t->timestamps();
            $t->unique(['agreement_id', 'user_id']);
        });

        Schema::create('order_status_history', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('order_id')->constrained()->cascadeOnDelete();
            $t->string('from_status', 30)->nullable();
            $t->string('to_status', 30);
            $t->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $t->text('note')->nullable();
            $t->timestamp('created_at')->useCurrent();
            $t->index(['order_id', 'created_at']);
        });
    }

    public function down(): void
    {
        foreach (['order_status_history', 'agreement_parties', 'order_items', 'orders', 'agreements'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
