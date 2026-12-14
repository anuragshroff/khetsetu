<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Shipment extends Model
{
    use HasUuids;

    protected $guarded = ['id'];

    protected $hidden = ['origin_location', 'destination_location'];

    protected function casts(): array
    {
        return [
            'total_quantity' => 'decimal:2',
            'vehicle_capacity' => 'decimal:2',
            'transport_cost' => 'decimal:2',
            'distance_km' => 'decimal:2',
            'pickup_date' => 'datetime',
            'expected_delivery' => 'datetime',
            'delivered_at' => 'datetime',
        ];
    }

    public function originHub(): BelongsTo
    {
        return $this->belongsTo(CollectionHub::class, 'origin_hub_id');
    }

    public function deliveryLocation(): BelongsTo
    {
        return $this->belongsTo(BuyerDeliveryLocation::class, 'delivery_location_id');
    }

    public function provider(): BelongsTo
    {
        return $this->belongsTo(TransportProvider::class, 'transport_provider_id');
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function members(): HasMany
    {
        return $this->hasMany(ShipmentMember::class);
    }

    public function quotes(): HasMany
    {
        return $this->hasMany(TransportQuote::class);
    }

    public function events(): HasMany
    {
        return $this->hasMany(ShipmentEvent::class);
    }
}
