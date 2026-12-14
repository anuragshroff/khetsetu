<?php

namespace App\Support\Database;

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Schema\ColumnDefinition;
use Illuminate\Support\Facades\DB;

/**
 * Helpers shared by the KhetSetu migrations.
 * PostgreSQL gets PostGIS geography + CHECK constraints; SQLite (the fast test suite) gets fallbacks.
 */
final class Schema
{
    public static function isPostgres(): bool
    {
        return DB::getDriverName() === 'pgsql';
    }

    /** geography(Point, 4326) on PostgreSQL, nullable text elsewhere. */
    public static function point(Blueprint $table, string $column, bool $nullable = true): void
    {
        if (self::isPostgres()) {
            $table->geography($column, 'point', 4326)->nullable($nullable);
        } else {
            $table->string($column)->nullable();
        }
    }

    /** Money: DECIMAL(12,2), never float (PRD §12.1). */
    public static function money(Blueprint $table, string $column): ColumnDefinition
    {
        return $table->decimal($column, 12, 2);
    }

    /** Quantity: DECIMAL(12,2) with an explicit unit column elsewhere. */
    public static function quantity(Blueprint $table, string $column): ColumnDefinition
    {
        return $table->decimal($column, 12, 2);
    }

    /** @param  array<string, string>  $checks  name => SQL boolean expression */
    public static function checks(string $table, array $checks): void
    {
        if (! self::isPostgres()) {
            return;
        }
        foreach ($checks as $name => $expression) {
            DB::statement("ALTER TABLE {$table} ADD CONSTRAINT {$table}_{$name}_check CHECK ({$expression})");
        }
    }

    public static function spatialIndex(string $table, string $column): void
    {
        if (self::isPostgres()) {
            DB::statement("CREATE INDEX {$table}_{$column}_gix ON {$table} USING GIST ({$column})");
        }
    }

    /** Partial unique index (PostgreSQL only), e.g. one default delivery location per buyer. */
    public static function uniqueWhere(string $table, array $columns, string $where, string $name): void
    {
        if (self::isPostgres()) {
            DB::statement(sprintf('CREATE UNIQUE INDEX %s ON %s (%s) WHERE %s', $name, $table, implode(', ', $columns), $where));
        }
    }
}
