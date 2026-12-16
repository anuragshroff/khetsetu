<?php

namespace App\Support;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Model;

/** Writes one row to `audit_logs` for an admin or system action (shown on AD1 and AD8). */
final class Audit
{
    /**
     * @param  array<string, mixed>|null  $previous
     * @param  array<string, mixed>|null  $new
     */
    public static function record(string $action, Model|string $entity, ?array $previous = null, ?array $new = null, ?string $entityId = null): AuditLog
    {
        $request = request();

        return AuditLog::create([
            'actor_id' => $request->user()?->id,
            'entity_type' => $entity instanceof Model ? class_basename($entity) : $entity,
            'entity_id' => (string) ($entity instanceof Model ? $entity->getKey() : $entityId),
            'action' => $action,
            'previous_values' => $previous,
            'new_values' => $new,
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 255) ?: null,
        ]);
    }
}
