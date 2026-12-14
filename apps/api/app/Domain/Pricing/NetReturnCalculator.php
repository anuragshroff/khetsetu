<?php

namespace App\Domain\Pricing;

use InvalidArgumentException;

/**
 * PRD Module H: Net Return = Expected Sale Revenue − Total Selling Costs.
 * Money is handled as integer hundredths (paise / 0.01 kg) — never floating point.
 */
final class NetReturnCalculator
{
    /**
     * @param  array<string, string|int|float>  $costs  e.g. ['transport' => 1000, 'handling' => 300]
     * @return array{gross_revenue: string, total_costs: string, estimated_net_return: string, estimated_net_per_unit: string, costs: array<string, string>}
     */
    public function calculate(string|int|float $quantity, string|int|float $unitPrice, array $costs = []): array
    {
        $qty = $this->toCents($quantity, 'quantity');
        $price = $this->toCents($unitPrice, 'unit_price');

        if ($qty <= 0) {
            throw new InvalidArgumentException('Quantity must be greater than zero.');
        }

        // (qty/100) × (price/100) in paise = qty × price / 100, rounded half up.
        $gross = intdiv($qty * $price + 50, 100);

        $normalised = [];
        $total = 0;
        foreach ($costs as $label => $amount) {
            $cents = $this->toCents($amount, (string) $label);
            $normalised[$label] = self::format($cents);
            $total += $cents;
        }

        $net = $gross - $total;
        // net per unit in paise = net / (qty/100) = net × 100 / qty, rounded half away from zero.
        $perUnit = (int) round($net * 100 / $qty, 0, PHP_ROUND_HALF_UP);

        return [
            'gross_revenue' => self::format($gross),
            'total_costs' => self::format($total),
            'estimated_net_return' => self::format($net),
            'estimated_net_per_unit' => self::format($perUnit),
            'costs' => $normalised,
        ];
    }

    private function toCents(string|int|float $value, string $field): int
    {
        $value = is_float($value) ? number_format($value, 2, '.', '') : trim((string) $value);

        if (! preg_match('/^(\d+)(?:\.(\d{1,2}))?$/', $value, $m)) {
            throw new InvalidArgumentException("{$field} must be a non-negative number with at most 2 decimals.");
        }

        return (int) $m[1] * 100 + (int) str_pad($m[2] ?? '0', 2, '0');
    }

    private static function format(int $cents): string
    {
        $sign = $cents < 0 ? '-' : '';
        $cents = abs($cents);

        return sprintf('%s%d.%02d', $sign, intdiv($cents, 100), $cents % 100);
    }
}
