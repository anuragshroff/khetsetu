<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Persist buyer onboarding fields (monthly volume, GST certificate metadata, receiving contact). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('buyer_profiles', function (Blueprint $table) {
            $table->unsignedInteger('monthly_volume_kg')->nullable()->after('pan');
            $table->string('gst_certificate_name')->nullable()->after('monthly_volume_kg');
            $table->unsignedInteger('gst_certificate_size')->nullable()->after('gst_certificate_name');
            $table->string('gst_certificate_path')->nullable()->after('gst_certificate_size');
            $table->string('receiving_contact', 180)->nullable()->after('address');
        });
    }

    public function down(): void
    {
        Schema::table('buyer_profiles', function (Blueprint $table) {
            $table->dropColumn([
                'monthly_volume_kg',
                'gst_certificate_name',
                'gst_certificate_size',
                'gst_certificate_path',
                'receiving_contact',
            ]);
        });
    }
};
