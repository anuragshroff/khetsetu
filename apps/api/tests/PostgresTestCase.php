<?php

namespace Tests;

use App\Models\User;
use Database\Seeders\CatalogueSeeder;
use Database\Seeders\DemoSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Runs against a real PostgreSQL + PostGIS database (khetsetu_test on the docker-compose server)
 * so CHECK constraints, partial indexes and geography queries are exercised. Skips when it is unreachable.
 * Override with PG_TEST_HOST / PG_TEST_PORT / PG_TEST_DATABASE.
 */
abstract class PostgresTestCase extends TestCase
{
    private static bool $migrated = false;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'database.connections.pgsql_test' => array_merge(config('database.connections.pgsql'), [
                'host' => env('PG_TEST_HOST', '127.0.0.1'),
                'port' => env('PG_TEST_PORT', '5433'),
                'database' => env('PG_TEST_DATABASE', 'khetsetu_test'),
                'username' => env('PG_TEST_USERNAME', 'khetsetu'),
                'password' => env('PG_TEST_PASSWORD', 'khetsetu'),
            ]),
            'database.default' => 'pgsql_test',
        ]);
        DB::purge('pgsql_test');

        try {
            DB::connection('pgsql_test')->getPdo();
        } catch (Throwable $e) {
            $this->markTestSkipped('PostgreSQL test database unavailable: '.$e->getMessage());
        }

        if (! self::$migrated) {
            Artisan::call('migrate:fresh', ['--database' => 'pgsql_test', '--force' => true]);
            $admin = User::create(['name' => 'Admin', 'email' => 'admin@khetsetu.test', 'password' => 'x']);
            $admin->roles()->create(['role' => 'admin']);
            $this->seed([CatalogueSeeder::class, DemoSeeder::class]);
            self::$migrated = true;
        }

        DB::beginTransaction();
    }

    protected function tearDown(): void
    {
        if (DB::transactionLevel() > 0) {
            DB::rollBack();
        }
        parent::tearDown();
    }

    /** Runs $fn and asserts PostgreSQL rejected it with the given SQLSTATE (23514 check, 23505 unique). */
    protected function assertRejected(callable $fn, string $sqlState = '23514', ?string $constraint = null): void
    {
        DB::statement('SAVEPOINT expect_violation');
        try {
            $fn();
            $this->fail('Expected the database to reject this write.');
        } catch (QueryException $e) {
            $this->assertSame($sqlState, $e->getCode(), $e->getMessage());
            if ($constraint) {
                $this->assertStringContainsString($constraint, $e->getMessage());
            }
        } finally {
            DB::statement('ROLLBACK TO SAVEPOINT expect_violation');
        }
    }
}
