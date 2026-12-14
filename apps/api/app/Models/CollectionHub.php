<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CollectionHub extends Model
{
    use HasUuids;

    protected $guarded = ['id'];

    protected $hidden = ['location'];

    protected function casts(): array
    {
        return [
            'active' => 'boolean',
            'daily_capacity_kg' => 'decimal:2',
            'has_weighbridge' => 'boolean',
        ];
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }
}
