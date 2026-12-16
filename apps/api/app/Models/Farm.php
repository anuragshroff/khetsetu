<?php

namespace App\Models;

use App\Support\Geo;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Farm extends Model
{
    use HasUuids, SoftDeletes;

    protected $guarded = ['id'];

    protected $hidden = ['location'];

    /** Keep the location point (PostGIS, or "lat,lng" text elsewhere) in sync with latitude/longitude. */
    protected static function booted(): void
    {
        static::saved(function (Farm $farm) {
            if ($farm->latitude !== null && $farm->longitude !== null
                && ($farm->wasRecentlyCreated || $farm->wasChanged(['latitude', 'longitude']))) {
                Geo::set('farms', $farm->id, (float) $farm->latitude, (float) $farm->longitude);
            }
        });
    }

    protected function casts(): array
    {
        return ['area' => 'decimal:2', 'latitude' => 'decimal:7', 'longitude' => 'decimal:7', 'leased' => 'boolean'];
    }

    public function farmer(): BelongsTo
    {
        return $this->belongsTo(FarmerProfile::class, 'farmer_id');
    }

    public function crops(): HasMany
    {
        return $this->hasMany(FarmCrop::class);
    }

    public function harvestForecasts(): HasMany
    {
        return $this->hasMany(HarvestForecast::class);
    }
}
