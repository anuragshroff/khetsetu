<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

/**
 * Platform settings stored in `system_settings` (edited from Admin › Settings, AD5).
 * Falls back to the given default when the key is missing.
 */
final class Settings
{
    public static function get(string $key, mixed $default = null): mixed
    {
        $value = DB::table('system_settings')->where('key', $key)->value('value');

        return $value === null ? $default : json_decode((string) $value, true);
    }

    /** @return array<string, mixed> */
    public static function all(): array
    {
        return DB::table('system_settings')->pluck('value', 'key')
            ->map(fn ($v) => json_decode((string) $v, true))
            ->all();
    }

    public static function put(string $key, mixed $value): void
    {
        DB::table('system_settings')->updateOrInsert(
            ['key' => $key],
            ['value' => json_encode($value), 'updated_at' => now(), 'created_at' => now()],
        );
    }
}
