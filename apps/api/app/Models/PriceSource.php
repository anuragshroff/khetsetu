<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PriceSource extends Model
{
    use HasUuids;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'active' => 'boolean',
            'last_synced_at' => 'datetime',
        ];
    }

    public function prices(): HasMany
    {
        return $this->hasMany(MarketPrice::class, 'source_id');
    }

    public function imports(): HasMany
    {
        return $this->hasMany(PriceHistoryImport::class, 'source_id');
    }
}
