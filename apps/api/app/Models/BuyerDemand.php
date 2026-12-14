<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BuyerDemand extends Model
{
    use HasUuids;

    protected $guarded = ['id'];

    protected $hidden = ['delivery_location'];

    protected function casts(): array
    {
        return [
            'required_quantity' => 'decimal:2',
            'fulfilled_quantity' => 'decimal:2',
            'maximum_price' => 'decimal:2',
            'delivery_date' => 'date',
            'allow_pooling' => 'boolean',
            'published_at' => 'datetime',
        ];
    }

    public function buyer(): BelongsTo
    {
        return $this->belongsTo(BuyerProfile::class, 'buyer_id');
    }

    public function crop(): BelongsTo
    {
        return $this->belongsTo(Crop::class);
    }

    public function deliveryLocation(): BelongsTo
    {
        return $this->belongsTo(BuyerDeliveryLocation::class, 'delivery_location_id');
    }

    public function matches(): HasMany
    {
        return $this->hasMany(SupplyMatch::class);
    }

    public function variety(): BelongsTo
    {
        return $this->belongsTo(CropVariety::class, 'crop_variety_id');
    }
}
