<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Agreement extends Model
{
    use HasUuids;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'unit_price' => 'decimal:2',
            'total_quantity' => 'decimal:2',
            'terms' => 'array',
            'signed_at' => 'datetime',
        ];
    }

    public function buyer(): BelongsTo
    {
        return $this->belongsTo(BuyerProfile::class, 'buyer_id');
    }

    public function demand(): BelongsTo
    {
        return $this->belongsTo(BuyerDemand::class, 'buyer_demand_id');
    }

    public function parties(): HasMany
    {
        return $this->hasMany(AgreementParty::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }
}
