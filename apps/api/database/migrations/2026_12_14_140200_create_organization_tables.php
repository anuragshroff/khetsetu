<?php

use App\Support\Database\Schema as KS;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** FPOs, buyer businesses and transporters; their members; physical collection hubs (P1–P2, F2 "Sinnar collection hub"). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('organizations', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('name');
            $t->string('type', 30); // fpo | buyer_business | logistics
            $t->string('registration_number', 50)->nullable();
            $t->string('gstin', 15)->nullable();
            $t->string('district')->nullable();
            $t->string('state')->nullable();
            $t->string('verification_status', 20)->default('pending'); // pending | approved | rejected
            $t->string('subscription_plan', 20)->nullable(); // starter | growth | enterprise (PRD §25)
            $t->timestamps();
            $t->softDeletes();
            $t->index(['type', 'verification_status']);
        });
        KS::checks('organizations', [
            'type' => "type IN ('fpo', 'buyer_business', 'logistics')",
            'verification' => "verification_status IN ('pending', 'approved', 'rejected')",
        ]);

        Schema::create('organization_members', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('organization_id')->constrained()->cascadeOnDelete();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('role', 20)->default('member'); // member | admin | staff
            $t->timestamp('joined_at')->useCurrent();
            $t->timestamps();
            $t->unique(['organization_id', 'user_id']);
        });

        Schema::table('user_roles', function (Blueprint $t) {
            $t->foreign('organization_id')->references('id')->on('organizations')->nullOnDelete();
        });

        Schema::create('collection_hubs', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('organization_id')->nullable()->constrained()->nullOnDelete();
            $t->string('name');
            $t->string('village')->nullable();
            $t->string('district')->nullable();
            $t->string('state')->nullable();
            KS::point($t, 'location');
            KS::quantity($t, 'daily_capacity_kg')->nullable();
            $t->boolean('has_weighbridge')->default(false);
            $t->boolean('active')->default(true);
            $t->timestamps();
        });
        KS::spatialIndex('collection_hubs', 'location');
    }

    public function down(): void
    {
        Schema::dropIfExists('collection_hubs');
        Schema::table('user_roles', fn (Blueprint $t) => $t->dropForeign(['organization_id']));
        Schema::dropIfExists('organization_members');
        Schema::dropIfExists('organizations');
    }
};
