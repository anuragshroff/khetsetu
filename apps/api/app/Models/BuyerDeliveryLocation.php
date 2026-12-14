<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BuyerDeliveryLocation extends Model
{
    use HasUuids;

    protected $guarded = ['id'];

    protected $hidden = ['location'];

    protected function casts(): array
    {
        return [
            'is_default' => 'boolean',
        ];
    }

    public function buyer(): BelongsTo
    {
        return $this->belongsTo(BuyerProfile::class, 'buyer_id');
    }
}
