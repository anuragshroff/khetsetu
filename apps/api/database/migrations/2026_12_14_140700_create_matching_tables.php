<?php

use App\Support\Database\Schema as KS;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Match recommendations (B2, F7) and the accept / reject / counter-offer thread on each (F3, F8). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('matches', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('buyer_demand_id')->constrained()->cascadeOnDelete();
            $t->foreignUuid('farmer_id')->constrained('farmer_profiles')->cascadeOnDelete();
            $t->foreignUuid('produce_lot_id')->nullable()->constrained()->cascadeOnDelete();
            $t->foreignUuid('harvest_forecast_id')->nullable()->constrained()->cascadeOnDelete();
            $t->decimal('match_score', 5, 2);
            $t->json('score_breakdown')->nullable(); // {"q": 60, "d": 100, "t": 80, "p": 50, "r": 90}
            KS::quantity($t, 'suggested_quantity');
            KS::money($t, 'offered_price')->nullable(); // buyer price per unit at match time
            KS::money($t, 'estimated_costs')->nullable(); // farmer's share of transport, packaging, handling
            KS::money($t, 'estimated_net_price')->nullable(); // per unit, after costs
            $t->json('cost_assumptions')->nullable(); // itemised costs shown on F3
            $t->decimal('distance_km', 7, 2)->nullable();
            $t->boolean('provisional')->default(false); // forecast-based (§14.3)
            $t->string('status', 20)->default('suggested');
            $t->timestamp('generated_at');
            $t->timestamp('expires_at')->nullable();
            $t->timestamps();
            $t->unique(['buyer_demand_id', 'produce_lot_id']);
            $t->unique(['buyer_demand_id', 'harvest_forecast_id']);
            $t->index(['farmer_id', 'status']);
        });
        KS::checks('matches', [
            'source' => '(produce_lot_id IS NOT NULL) <> (harvest_forecast_id IS NOT NULL)',
            'provisional' => 'provisional = (harvest_forecast_id IS NOT NULL)',
            'score' => 'match_score BETWEEN 0 AND 100',
            'quantity' => 'suggested_quantity > 0',
            'status' => "status IN ('suggested', 'viewed', 'negotiating', 'accepted', 'rejected', 'expired', 'converted')",
        ]);

        // PRD §12.3 buyer_demand_responses: every accept / reject / counter on a match, from either side.
        Schema::create('match_responses', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('match_id')->constrained()->cascadeOnDelete();
            $t->foreignId('responder_id')->constrained('users');
            $t->string('party', 10); // farmer | buyer
            $t->string('action', 10); // accept | reject | counter
            KS::money($t, 'proposed_price')->nullable();
            KS::quantity($t, 'proposed_quantity')->nullable();
            $t->date('proposed_pickup_date')->nullable();
            $t->text('message')->nullable();
            $t->string('status', 20)->default('open'); // open | accepted | rejected | superseded | expired
            $t->timestamp('expires_at')->nullable();
            $t->timestamps();
            $t->index(['match_id', 'created_at']);
        });
        KS::checks('match_responses', [
            'party' => "party IN ('farmer', 'buyer')",
            'action' => "action IN ('accept', 'reject', 'counter')",
            'counter_has_terms' => "action <> 'counter' OR proposed_price IS NOT NULL OR proposed_quantity IS NOT NULL OR proposed_pickup_date IS NOT NULL",
            'positive' => '(proposed_price IS NULL OR proposed_price >= 0) AND (proposed_quantity IS NULL OR proposed_quantity > 0)',
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('match_responses');
        Schema::dropIfExists('matches');
    }
};
