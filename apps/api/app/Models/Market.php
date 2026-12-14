<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Market extends Model
{
    use HasUuids;

    protected $guarded = ['id'];

    protected $hidden = ['location'];

    public function prices(): HasMany
    {
        return $this->hasMany(MarketPrice::class);
    }
}
