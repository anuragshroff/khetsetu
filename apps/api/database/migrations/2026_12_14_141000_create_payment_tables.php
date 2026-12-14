<?php

use App\Support\Database\Schema as KS;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Buyer payments, farmer payouts in batches (O2, F5, F6) and disputes (AD4). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('order_id')->constrained();
            KS::money($t, 'amount');
            $t->char('currency', 3)->default('INR');
            $t->string('payment_method', 30)->nullable(); // upi | neft | rtgs | gateway
            $t->string('gateway', 30)->nullable();
            $t->string('payment_reference')->nullable()->unique(); // gateway id: duplicate callbacks hit this (§21.4)
            $t->string('status', 20)->default('pending'); // pending | authorised | captured | failed | refunded
            $t->timestamp('paid_at')->nullable();
            $t->timestamps();
        });
        KS::checks('payments', ['amount' => 'amount > 0']);

        Schema::create('payout_batches', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('reference', 20)->unique(); // PB-2027-0118
            $t->foreignId('created_by')->constrained('users');
            $t->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            KS::money($t, 'total_amount')->default(0);
            $t->unsignedInteger('payout_count')->default(0);
            $t->string('status', 20)->default('draft'); // draft | approved | processing | completed | failed
            $t->timestamp('approved_at')->nullable();
            $t->timestamp('processed_at')->nullable();
            $t->timestamps();
        });

        Schema::create('farmer_payouts', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('order_id')->unique()->constrained(); // one payout per order
            $t->foreignUuid('farmer_id')->constrained('farmer_profiles');
            $t->foreignUuid('payout_batch_id')->nullable()->constrained()->nullOnDelete();
            KS::money($t, 'gross_amount');
            $t->json('deductions'); // [{"label": "Transport (your 30% share)", "amount": "360.00"}, ...]
            KS::money($t, 'net_amount');
            $t->string('account_last4', 4)->nullable();
            $t->string('ifsc', 11)->nullable();
            $t->string('utr', 30)->nullable()->unique(); // bank reference shown on F5/F6
            $t->string('receipt_number', 30)->nullable()->unique(); // KS-RCPT-0142-RP
            $t->string('status', 20)->default('pending'); // pending | processing | paid | failed | on_hold
            $t->text('failure_reason')->nullable();
            $t->timestamp('paid_at')->nullable();
            $t->timestamps();
            $t->index(['farmer_id', 'status']);
        });
        KS::checks('farmer_payouts', [
            'amounts' => 'gross_amount >= 0 AND net_amount >= 0 AND net_amount <= gross_amount',
            'paid_has_utr' => "status <> 'paid' OR (utr IS NOT NULL AND paid_at IS NOT NULL)",
            'status' => "status IN ('pending', 'processing', 'paid', 'failed', 'on_hold')",
        ]);

        Schema::create('disputes', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('reference', 20)->unique(); // DSP-0139
            $t->foreignUuid('order_id')->constrained();
            $t->foreignId('raised_by')->constrained('users');
            $t->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $t->string('reason', 30); // weight | quality | late_delivery | non_payment | other
            $t->text('details')->nullable();
            KS::money($t, 'amount_held')->default(0);
            $t->string('status', 20)->default('open'); // open | investigating | resolved | rejected
            $t->text('resolution')->nullable();
            $t->foreignId('resolved_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('resolved_at')->nullable();
            $t->timestamps();
            $t->index(['status', 'created_at']);
        });
        KS::checks('disputes', [
            'held' => 'amount_held >= 0',
            'resolved' => "status NOT IN ('resolved', 'rejected') OR resolved_at IS NOT NULL",
        ]);
    }

    public function down(): void
    {
        foreach (['disputes', 'farmer_payouts', 'payout_batches', 'payments'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
