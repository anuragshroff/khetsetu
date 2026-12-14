<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;

/** PRD §13.1 envelope: { success, message, data, meta }. */
final class ApiResponse
{
    public static function ok(mixed $data = null, string $message = 'Operation completed successfully', array $meta = [], int $status = 200): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => $data ?? (object) [],
            'meta' => (object) $meta,
        ], $status);
    }

    public static function created(mixed $data, string $message): JsonResponse
    {
        return self::ok($data, $message, [], 201);
    }
}
