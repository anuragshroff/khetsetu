<?php

namespace App\Support;

use App\Support\Database\Schema as KS;
use Illuminate\Support\Facades\DB;

/**
 * Points and distances on any database.
 *
 * PostgreSQL stores geography(Point, 4326) and measures with PostGIS. MySQL, MariaDB and SQLite store the same
 * point as "lat,lng" text (see Schema::point) and distances are computed here with the haversine formula, which
 * agrees with ST_Distance to well under 1% at these ranges. Both are straight-line distances, not road distance.
 */
final class Geo
{
    private const EARTH_RADIUS_KM = 6371.0088;

    /** Write a point into a location column. */
    public static function set(string $table, string $id, float $lat, float $lng, string $column = 'location'): void
    {
        if (KS::isPostgres()) {
            DB::update("UPDATE {$table} SET {$column} = ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography WHERE id = ?", [$lng, $lat, $id]);
        } else {
            DB::table($table)->where('id', $id)->update([$column => self::encode($lat, $lng)]);
        }
    }

    /** @return array{0: float, 1: float}|null [lat, lng] stored in a location column */
    public static function get(string $table, string $id, string $column = 'location'): ?array
    {
        if (KS::isPostgres()) {
            $p = DB::selectOne("SELECT ST_Y({$column}::geometry) AS lat, ST_X({$column}::geometry) AS lng FROM {$table} WHERE id = ? AND {$column} IS NOT NULL", [$id]);

            return $p ? [(float) $p->lat, (float) $p->lng] : null;
        }

        return self::decode(DB::table($table)->where('id', $id)->value($column));
    }

    /**
     * Kilometres from each row's point to [lat, lng], rows without a point left out.
     *
     * @param  iterable<string>  $ids
     * @return array<string, float> id => km (2 decimals)
     */
    public static function distances(string $table, iterable $ids, float $lat, float $lng, string $column = 'location'): array
    {
        $ids = collect($ids)->filter()->unique()->values()->all();
        if ($ids === []) {
            return [];
        }

        if (KS::isPostgres()) {
            return DB::table($table)->whereIn('id', $ids)->whereNotNull($column)
                ->selectRaw("id, ST_Distance({$column}, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography) / 1000 as km", [$lng, $lat])
                ->pluck('km', 'id')->map(fn ($v) => round((float) $v, 2))->all();
        }

        return DB::table($table)->whereIn('id', $ids)->whereNotNull($column)->pluck($column, 'id')
            ->map(fn ($v) => ($p = self::decode($v)) ? self::km($p, [$lat, $lng]) : null)
            ->filter(fn ($v) => $v !== null)->all();
    }

    /**
     * Great-circle distance in km between two [lat, lng] points.
     *
     * @param  array{0: float, 1: float}|null  $a
     * @param  array{0: float, 1: float}|null  $b
     */
    public static function km(?array $a, ?array $b): ?float
    {
        if ($a === null || $b === null) {
            return null;
        }
        [$lat1, $lng1] = [deg2rad($a[0]), deg2rad($a[1])];
        [$lat2, $lng2] = [deg2rad($b[0]), deg2rad($b[1])];
        $h = sin(($lat2 - $lat1) / 2) ** 2 + cos($lat1) * cos($lat2) * sin(($lng2 - $lng1) / 2) ** 2;

        return round(2 * self::EARTH_RADIUS_KM * asin(min(1.0, sqrt($h))), 2);
    }

    /** "lat,lng" text form used off PostgreSQL. */
    public static function encode(float $lat, float $lng): string
    {
        return round($lat, 7).','.round($lng, 7);
    }

    /** @return array{0: float, 1: float}|null */
    public static function decode(mixed $value): ?array
    {
        if (! is_string($value) || ! preg_match('/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/', $value, $m)) {
            return null;
        }
        [$lat, $lng] = [(float) $m[1], (float) $m[2]];

        return abs($lat) <= 90 && abs($lng) <= 180 ? [$lat, $lng] : null;
    }
}
