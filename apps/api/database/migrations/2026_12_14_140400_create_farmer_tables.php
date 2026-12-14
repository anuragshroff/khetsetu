<?php

use App\Support\Database\Schema as KS;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Farmer profiles with payout account (A4–A6), farms, crops grown per farm (F10), verification documents (AD2). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('farmer_profiles', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $t->foreignUuid('organization_id')->nullable()->constrained()->nullOnDelete(); // FPO, if a member
            $t->foreignUuid('collection_hub_id')->nullable()->constrained()->nullOnDelete();
            $t->string('farmer_code', 20)->unique(); // KS-NSK-0412
            $t->string('verification_status', 20)->default('pending');
            $t->string('village')->nullable();
            $t->string('district')->nullable();
            $t->string('state')->nullable();
            $t->string('pincode', 10)->nullable();
            $t->json('crops')->nullable(); // names picked during onboarding, before farms are detailed
            // Payout account. account_number uses Laravel's encrypted cast; last4 is for display (SBI ••4821).
            $t->string('account_holder')->nullable();
            $t->text('account_number')->nullable();
            $t->string('account_last4', 4)->nullable();
            $t->string('ifsc', 11)->nullable();
            $t->string('upi_id')->nullable();
            $t->string('payout_verification_status', 20)->default('unverified'); // unverified | pending | verified | failed (₹1 penny drop)
            $t->unsignedTinyInteger('reliability_score')->nullable(); // R in the §14.4 ranking, 0–100
            $t->timestamps();
            $t->softDeletes();
            $t->index(['district', 'verification_status']);
        });
        KS::checks('farmer_profiles', [
            'verification' => "verification_status IN ('pending', 'approved', 'rejected', 'suspended')",
            'reliability' => 'reliability_score IS NULL OR reliability_score <= 100',
        ]);

        Schema::create('farms', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('farmer_id')->constrained('farmer_profiles')->cascadeOnDelete();
            $t->string('name'); // Main farm · Gat 214
            $t->string('survey_number', 30)->nullable(); // Gat / survey no.
            $t->decimal('area', 10, 2);
            $t->string('area_unit', 10)->default('acre');
            $t->boolean('leased')->default(false);
            $t->decimal('latitude', 10, 7)->nullable();
            $t->decimal('longitude', 10, 7)->nullable();
            KS::point($t, 'location');
            $t->string('village')->nullable();
            $t->string('district')->nullable();
            $t->string('state')->nullable();
            $t->timestamps();
            $t->softDeletes();
        });
        KS::spatialIndex('farms', 'location');
        KS::checks('farms', ['area' => 'area > 0', 'unit' => "area_unit IN ('acre', 'hectare', 'guntha', 'bigha')"]);

        Schema::create('farm_crops', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('farm_id')->constrained()->cascadeOnDelete();
            $t->foreignUuid('crop_id')->constrained();
            $t->foreignUuid('crop_variety_id')->nullable()->constrained()->nullOnDelete();
            $t->decimal('area', 10, 2)->nullable();
            $t->date('sown_on')->nullable(); // "Sown 12 Oct on 1 acre"
            $t->string('season', 10)->nullable(); // kharif | rabi | zaid
            $t->timestamps();
        });

        Schema::create('verification_documents', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->uuidMorphs('verifiable'); // farmer_profiles, buyer_profiles, organizations, transport_providers
            $t->string('type', 30); // gst | pan | bank_proof | fssai | fpo_registration | vehicle_rc
            $t->string('file_path');
            $t->string('status', 20)->default('pending'); // pending | approved | rejected
            $t->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('reviewed_at')->nullable();
            $t->text('notes')->nullable();
            $t->timestamps();
            $t->index(['status', 'created_at']);
        });
    }

    public function down(): void
    {
        foreach (['verification_documents', 'farm_crops', 'farms', 'farmer_profiles'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
