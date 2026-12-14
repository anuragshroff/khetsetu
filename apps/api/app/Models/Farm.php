<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\DB;

class Farm extends Model
{
    use HasUuids, SoftDeletes;

    protected $guarded = ['id'];

    protected $hidden = ['location'];

    /** Keep the PostGIS point in sync with latitude/longitude. */
    protected static function booted(): void
    {
        static::saved(function (Farm $farm) {
            if (DB::getDriverName() === 'pgsql' && $farm->latitude !== null && $farm->longitude !== null
                && ($farm->wasRecentlyCreated || $farm->wasChanged(['latitude', 'longitude']))) {
                DB::update('UPDATE farms SET location = ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography WHERE id = ?', [$farm->longitude, $farm->latitude, $farm->id]);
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
