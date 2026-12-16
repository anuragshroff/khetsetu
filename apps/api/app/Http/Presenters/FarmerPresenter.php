<?php

namespace App\Http\Presenters;

use App\Domain\Pricing\NetReturnCalculator;
use App\Models\FarmerProfile;
use App\Models\Order;
use App\Models\SupplyMatch;
use App\Support\Settings;
use Illuminate\Support\Carbon;

/**
 * JSON shapes for the farmer app. Numbers are plain JSON numbers (rupees, kg); dates are ISO strings.
 * Wording and date formatting stay in the app so they follow the farmer's language.
 */
final class FarmerPresenter
{
    private const BANKS = ['SBIN' => 'SBI', 'HDFC' => 'HDFC', 'ICIC' => 'ICICI', 'UTIB' => 'Axis', 'PUNB' => 'PNB', 'BKID' => 'Bank of India', 'MAHB' => 'Bank of Maharashtra', 'BARB' => 'Bank of Baroda', 'CNRB' => 'Canara', 'KKBK' => 'Kotak', 'UBIN' => 'Union Bank'];

    /** SBI ••4821 */
    public static function bank(?string $ifsc, ?string $last4): ?string
    {
        if (! $last4) {
            return null;
        }
        $prefix = strtoupper(substr((string) $ifsc, 0, 4));

        return (self::BANKS[$prefix] ?? ($prefix ?: 'Bank')).' ••'.$last4;
    }

    public static function initials(?string $name): string
    {
        return collect(preg_split('/\s+/', trim((string) $name)))->filter()->take(2)->map(fn ($p) => mb_strtoupper(mb_substr($p, 0, 1)))->implode('');
    }

    /** "FreshMart DC, Pune" → "Pune" */
    public static function city(?string $label): ?string
    {
        $parts = array_map('trim', explode(',', (string) $label));

        return count($parts) > 1 ? end($parts) : null;
    }

    /** "Hotel Panchavati" → "Panchavati", "FreshMart Foods" → "FreshMart" */
    public static function shortName(string $business): string
    {
        $words = array_values(array_diff(preg_split('/\s+/', trim($business)), ['Hotel', 'The', 'M/s', 'M/s.']));

        return $words[0] ?? $business;
    }

    public static function kg(mixed $qty, ?string $unit = 'kg'): float
    {
        return round((float) $qty * match ($unit) {
            'quintal' => 100, 'tonne' => 1000, default => 1
        }, 2);
    }

    public static function date(mixed $value): ?string
    {
        return $value ? Carbon::parse($value)->toDateString() : null;
    }

    public static function time(mixed $value): ?string
    {
        return $value ? Carbon::parse($value)->toIso8601String() : null;
    }

    /** @param array<int, array{label: string, amount: mixed}>|null $costs */
    public static function costs(?array $costs): array
    {
        return array_values(array_map(fn ($c) => ['label' => (string) $c['label'], 'amount' => (float) $c['amount']], $costs ?? []));
    }

    /** @return array{gross: float, total_costs: float, net: float, net_per_kg: float} */
    public static function net(float $qty, float $price, array $costs): array
    {
        $byLabel = [];
        foreach ($costs as $i => $c) {
            $byLabel[$c['label'].'#'.$i] = number_format($c['amount'], 2, '.', '');
        }
        $r = (new NetReturnCalculator)->calculate(number_format($qty, 2, '.', ''), number_format($price, 2, '.', ''), $byLabel);

        return ['gross' => (float) $r['gross_revenue'], 'total_costs' => (float) $r['total_costs'], 'net' => (float) $r['estimated_net_return'], 'net_per_kg' => (float) $r['estimated_net_per_unit']];
    }

    public static function offer(SupplyMatch $m, ?array $mandi = null): array
    {
        $d = $m->demand;
        $source = $m->produceLot ?? $m->harvestForecast;
        $location = $d->deliveryLocation ?? $d->buyer->deliveryLocations->firstWhere('is_default', true);
        $qty = self::kg($m->suggested_quantity, $d->unit);
        $price = (float) $m->offered_price;
        $costs = self::costs($m->cost_assumptions);
        $mine = $m->responses->where('party', 'farmer')->sortByDesc('created_at')->first();

        return [
            'id' => $m->id,
            'reference' => $d->reference,
            'status' => $m->status,
            'provisional' => $m->provisional,
            'crop' => ['id' => $d->crop->id, 'code' => $d->crop->code, 'name' => $d->crop->name],
            'variety' => $m->harvestForecast?->variety,
            'grade' => $d->minimum_quality,
            'buyer' => [
                'name' => $d->buyer->business_name,
                'short' => self::shortName($d->buyer->business_name),
                'city' => self::city($location?->label),
                'verified' => $d->buyer->verification_status === 'approved',
            ],
            'quantity_kg' => $qty,
            'price_per_kg' => $price,
            'costs' => $costs,
            ...self::net($qty, $price, $costs),
            'still_needed_kg' => max(0, self::kg((float) $d->required_quantity - (float) $d->fulfilled_quantity, $d->unit)),
            'deliver_by' => self::date($d->delivery_date),
            'pickup_date' => self::date($m->produceLot?->available_from ?? $m->harvestForecast?->expected_harvest_date),
            'pickup_point' => $source?->collectionHub?->name,
            'distance_km' => $m->distance_km === null ? null : (float) $m->distance_km,
            'payment_terms' => $d->payment_terms,
            'expires_at' => self::time($m->expires_at),
            'mandi' => $mandi ? ['market' => $mandi['name'], 'net_per_kg' => $mandi['net'], 'amount' => round($mandi['net'] * $qty)] : null,
            'my_response' => $mine ? [
                'action' => $mine->action,
                'price_per_kg' => $mine->proposed_price === null ? null : (float) $mine->proposed_price,
                'quantity_kg' => $mine->proposed_quantity === null ? null : (float) $mine->proposed_quantity,
                'pickup_date' => self::date($mine->proposed_pickup_date),
                'at' => self::time($mine->created_at),
            ] : null,
        ];
    }

    public static function order(Order $o): array
    {
        $member = $o->shipmentMember;
        $shipment = $member?->shipment;
        $payout = $o->payout;
        $location = $shipment?->deliveryLocation ?? $o->buyer->deliveryLocations->firstWhere('is_default', true);
        $estimated = (float) $o->gross_amount - (float) $o->estimated_costs;

        return [
            'id' => $o->id,
            'number' => $o->order_number,
            'status' => $o->status,
            'crop' => $o->crop->name,
            'grade' => $o->quality_grade,
            'buyer' => ['name' => $o->buyer->business_name, 'city' => self::city($location?->label)],
            'quantity_kg' => self::kg($o->total_quantity, $o->unit),
            'weighed_kg' => $o->accepted_quantity === null ? null : self::kg($o->accepted_quantity, $o->unit),
            'price_per_kg' => (float) $o->unit_price,
            'amount' => $payout ? (float) $payout->net_amount : ($o->final_amount !== null ? (float) $o->final_amount : $estimated),
            'deliver_by' => self::date($o->match?->demand?->delivery_date),
            'agreement_signed_at' => self::time($o->agreement?->signed_at),
            'confirmed_at' => self::time($o->confirmed_at),
            'picked_up_at' => self::time($o->picked_up_at),
            'delivered_at' => self::time($o->delivered_at),
            'completed_at' => self::time($o->completed_at),
            'expected_delivery' => self::time($shipment?->expected_delivery),
            'payout_due' => self::time($o->delivered_at ? Carbon::parse($o->delivered_at)->addHours((int) Settings::get('payouts.target_hours_after_delivery', config('khetsetu.payout_hours', 24))) : null),
            'payout' => $payout ? ['status' => $payout->status, 'amount' => (float) $payout->net_amount, 'paid_at' => self::time($payout->paid_at)] : null,
            'shipment' => $shipment ? [
                'id' => $shipment->id,
                'number' => $shipment->shipment_number,
                'status' => $shipment->status,
                'fill_percent' => $shipment->vehicle_capacity ? (int) round((float) $shipment->total_quantity / (float) $shipment->vehicle_capacity * 100) : null,
                'my_approval' => $member->approval_status,
            ] : null,
        ];
    }

    public static function farmer(FarmerProfile $f): array
    {
        $user = $f->user;
        $officer = $f->organization?->members()->whereIn('role', ['staff', 'admin'])->with('user')->first()?->user;

        return [
            'name' => explode(' ', trim((string) $user->name))[0] ?: null,
            'full_name' => $user->name,
            'initials' => self::initials($user->name),
            'phone' => $user->phone,
            'farmer_code' => $f->farmer_code,
            'verification_status' => $f->verification_status,
            'location' => collect([$f->village, $f->district])->filter()->implode(', '),
            'acres' => round((float) $f->farms->sum(fn ($farm) => (float) $farm->area * match ($farm->area_unit) {
                'hectare' => 2.471, 'guntha' => 0.025, 'bigha' => 0.62, default => 1
            }), 1),
            'bank' => self::bank($f->ifsc, $f->account_last4),
            'payout_verification_status' => $f->payout_verification_status,
            'collection_hub' => $f->collectionHub ? ['id' => $f->collectionHub->id, 'name' => $f->collectionHub->name] : null,
            'organization' => $f->organization?->name,
            'field_officer' => $officer ? ['name' => $officer->name, 'phone' => $officer->phone, 'hours' => config('khetsetu.support_hours')] : null,
        ];
    }
}
