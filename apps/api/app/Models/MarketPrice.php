<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MarketPrice extends Model
{
    use HasUuids;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'minimum_price' => 'decimal:2',
            'maximum_price' => 'decimal:2',
            'modal_price' => 'decimal:2',
            'observed_at' => 'datetime',
            'fetched_at' => 'datetime',
        ];
    }

    public function crop(): BelongsTo
    {
        return $this->belongsTo(Crop::class);
    }

    public function market(): BelongsTo
    {
        return $this->belongsTo(Market::class);
    }

    public function source(): BelongsTo
    {
        return $this->belongsTo(PriceSource::class, 'source_id');
    }
}
