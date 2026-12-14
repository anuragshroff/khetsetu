<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** In-app notifications (F13), alert preferences (F12), idempotency keys (§8), settings (AD5), audit log (§12.2). */
return new class extends Migration
{
    public function up(): void
    {
        // Laravel's database notification channel layout.
        Schema::create('notifications', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('type');
            $t->morphs('notifiable');
            $t->json('data');
            $t->timestamp('read_at')->nullable();
            $t->timestamps();
        });

        Schema::create('notification_preferences', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $t->boolean('sms')->default(true);
            $t->boolean('whatsapp')->default(true);
            $t->boolean('voice_call')->default(false);
            $t->boolean('email')->default(false);
            $t->boolean('share_farm_location')->default(true);
            $t->time('quiet_hours_start')->nullable();
            $t->time('quiet_hours_end')->nullable();
            $t->timestamps();
        });

        Schema::create('notification_deliveries', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->uuid('notification_id')->nullable()->index();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('channel', 20); // sms | whatsapp | voice | email | push
            $t->string('event', 50); // MatchGenerated, OrderConfirmed… (§17)
            $t->string('provider_reference')->nullable();
            $t->string('status', 20)->default('queued'); // queued | sent | delivered | failed
            $t->text('error')->nullable();
            $t->timestamps();
            $t->index(['status', 'created_at']);
        });

        Schema::create('idempotency_keys', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignId('user_id')->nullable()->constrained()->cascadeOnDelete();
            $t->string('key', 64);
            $t->string('method', 10);
            $t->string('path');
            $t->char('request_hash', 64);
            $t->unsignedSmallInteger('response_status')->nullable();
            $t->json('response_body')->nullable();
            $t->timestamp('locked_until')->nullable();
            $t->timestamp('expires_at');
            $t->timestamps();
            $t->unique(['user_id', 'key']);
            $t->index('expires_at');
        });

        Schema::create('system_settings', function (Blueprint $t) {
            $t->string('key')->primary(); // matching.weights, verification.auto_approve_farmers, …
            $t->json('value');
            $t->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
        });

        Schema::create('audit_logs', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('entity_type');
            $t->string('entity_id', 64); // UUIDs for domain rows, integer ids for users
            $t->string('action', 50);
            $t->jsonb('previous_values')->nullable();
            $t->jsonb('new_values')->nullable();
            $t->string('ip_address', 45)->nullable();
            $t->string('user_agent')->nullable();
            $t->timestamp('created_at')->useCurrent();
            $t->index(['entity_type', 'entity_id']);
            $t->index('created_at');
        });
    }

    public function down(): void
    {
        foreach (['audit_logs', 'system_settings', 'idempotency_keys', 'notification_deliveries', 'notification_preferences', 'notifications'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
