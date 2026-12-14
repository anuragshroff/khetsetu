<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class SupplyMatch extends Model
{
    use HasUuids;

    protected $table = 'matches';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'match_score' => 'decimal:2',
            'score_breakdown' => 'array',
            'suggested_quantity' => 'decimal:2',
            'offered_price' => 'decimal:2',
            'estimated_costs' => 'decimal:2',
            'estimated_net_price' => 'decimal:2',
            'cost_assumptions' => 'array',
            'distance_km' => 'decimal:2',
            'provisional' => 'boolean',
            'generated_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    public function demand(): BelongsTo
    {
        return $this->belongsTo(BuyerDemand::class, 'buyer_demand_id');
    }

    public function farmer(): BelongsTo
    {
        return $this->belongsTo(FarmerProfile::class, 'farmer_id');
    }

    public function produceLot(): BelongsTo
    {
        return $this->belongsTo(ProduceLot::class);
    }

    public function harvestForecast(): BelongsTo
    {
        return $this->belongsTo(HarvestForecast::class);
    }

    public function responses(): HasMany
    {
        return $this->hasMany(MatchResponse::class, 'match_id');
    }

    public function order(): HasOne
    {
        return $this->hasOne(Order::class, 'match_id');
    }
}
