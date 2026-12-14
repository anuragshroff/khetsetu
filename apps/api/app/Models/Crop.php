<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Crop extends Model
{
    use HasUuids;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'names' => 'array',
            'grades' => 'array',
            'active' => 'boolean',
        ];
    }

    public function varieties(): HasMany
    {
        return $this->hasMany(CropVariety::class);
    }
}
