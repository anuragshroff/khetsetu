<?php

use App\Support\Database\Schema as KS;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (KS::isPostgres()) {
            DB::statement('CREATE EXTENSION IF NOT EXISTS postgis');
        }
    }

    public function down(): void
    {
        // Leave the extension installed: other databases on the server may use it.
    }
};
