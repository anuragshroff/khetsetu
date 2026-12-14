<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class FarmerProfile extends Model
{
    use HasUuids, SoftDeletes;

    protected $guarded = ['id'];

    protected $hidden = ['account_number'];

    protected function casts(): array
    {
        return [
            'crops' => 'array',
            'account_number' => 'encrypted',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function collectionHub(): BelongsTo
    {
        return $this->belongsTo(CollectionHub::class);
    }

    public function farms(): HasMany
    {
        return $this->hasMany(Farm::class, 'farmer_id');
    }

    public function harvestForecasts(): HasMany
    {
        return $this->hasMany(HarvestForecast::class, 'farmer_id');
    }

    public function produceLots(): HasMany
    {
        return $this->hasMany(ProduceLot::class, 'farmer_id');
    }

    public function matches(): HasMany
    {
        return $this->hasMany(SupplyMatch::class, 'farmer_id');
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class, 'farmer_id');
    }

    public function payouts(): HasMany
    {
        return $this->hasMany(FarmerPayout::class, 'farmer_id');
    }
}
