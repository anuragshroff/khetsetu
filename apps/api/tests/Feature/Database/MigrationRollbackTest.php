<?php

namespace Tests\Feature\Database;

use App\Models\User;
use Database\Seeders\CatalogueSeeder;
use Database\Seeders\DemoSeeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Tests\PostgresTestCase;

class MigrationRollbackTest extends PostgresTestCase
{
    public function test_every_migration_rolls_back_and_reapplies(): void
    {
        DB::rollBack(); // DDL below must not run inside the per-test transaction

        $before = $this->tables();
        Artisan::call('migrate:reset', ['--database' => 'pgsql_test', '--force' => true]);
        $this->assertSame(['migrations', 'spatial_ref_sys'], array_values(array_diff($this->tables(), [])), 'tables left after reset');

        Artisan::call('migrate', ['--database' => 'pgsql_test', '--force' => true]);
        $this->assertSame($before, $this->tables());

        // Restore the shared fixture for the other tests in this run.
        $admin = User::create(['name' => 'Admin', 'email' => 'admin@khetsetu.test', 'password' => 'x']);
        $admin->roles()->create(['role' => 'admin']);
        $this->seed([CatalogueSeeder::class, DemoSeeder::class]);
        DB::beginTransaction();
    }

    /** @return list<string> */
    private function tables(): array
    {
        return array_column(DB::select("select tablename from pg_tables where schemaname = 'public' order by tablename"), 'tablename');
    }
}
