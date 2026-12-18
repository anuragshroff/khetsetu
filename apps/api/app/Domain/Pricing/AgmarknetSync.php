<?php

namespace App\Domain\Pricing;

use App\Models\Crop;
use App\Models\Market;
use App\Models\MarketPrice;
use App\Models\PriceHistoryImport;
use App\Models\PriceSource;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Throwable;

/**
 * Pulls today's mandi prices from AGMARKNET (data.gov.in) into market_prices.
 *
 * - Only the crops and markets mapped in config('khetsetu.agmarknet') are stored. Rows for other markets are counted
 *   as "unmapped", so an admin can see which mandis to add.
 * - The feed can list several varieties of one crop at one market on one day. We keep the one with the highest modal
 *   price. That makes the mandi look as good as it can, so "more than the mandi" claims are never overstated.
 * - Rows are stored as unverified. AD7 can verify or reject them. Rejected rows are not used for net prices.
 * - Each run is written to price_history_imports, and the source's last_synced_at / last_error are updated.
 */
class AgmarknetSync
{
    public function run(?PriceSource $source = null): PriceHistoryImport
    {
        $source ??= PriceSource::where('source_type', 'agmarknet')->orderBy('created_at')->firstOrFail();
        $import = PriceHistoryImport::create(['source_id' => $source->id, 'status' => 'running', 'started_at' => now()]);

        try {
            $config = config('khetsetu.agmarknet');
            if (blank($config['key'] ?? null)) {
                throw new RuntimeException('DATA_GOV_IN_KEY is not set, so AGMARKNET cannot be fetched.');
            }

            [$best, $total, $failed, $unmapped] = $this->collect($config);
            foreach ($best as $row) {
                MarketPrice::updateOrCreate(
                    ['crop_id' => $row['crop_id'], 'market_id' => $row['market_id'], 'source_id' => $source->id, 'price_type' => 'modal', 'observed_at' => $row['observed_at']],
                    [
                        'minimum_price' => $row['min'], 'maximum_price' => $row['max'], 'modal_price' => $row['modal'],
                        'unit' => 'quintal', 'currency' => 'INR', 'quality_status' => 'unverified', 'fetched_at' => now(),
                    ],
                );
            }

            $import->update([
                'status' => 'completed', 'finished_at' => now(),
                'rows_total' => $total, 'rows_imported' => count($best), 'rows_failed' => count($failed),
                'errors' => array_filter([
                    'unmapped_markets' => array_values(array_unique($unmapped)) ?: null,
                    'invalid_rows' => array_slice($failed, 0, 20) ?: null,
                ]) ?: null,
            ]);
            $source->update(['last_synced_at' => now(), 'last_error' => null]);
        } catch (Throwable $e) {
            $import->update(['status' => 'failed', 'finished_at' => now(), 'errors' => ['message' => $e->getMessage()]]);
            $source->update(['last_error' => $e->getMessage()]);
        }

        return $import->refresh();
    }

    /**
     * @param  array<string, mixed>  $config
     * @return array{0: array<string, array<string, mixed>>, 1: int, 2: list<string>, 3: list<string>}
     */
    private function collect(array $config): array
    {
        $norm = fn (?string $s) => mb_strtolower(preg_replace('/\s+/', ' ', trim((string) $s)));

        $crops = Crop::whereIn('code', array_keys($config['commodities']))->pluck('id', 'code');
        $commodityToCrop = [];
        foreach ($config['commodities'] as $code => $names) {
            foreach ($names as $name) {
                if (isset($crops[$code])) {
                    $commodityToCrop[$norm($name)] = $crops[$code];
                }
            }
        }

        $markets = Market::whereIn('name', array_keys($config['markets']))->pluck('id', 'name');
        $feedToMarket = [];
        foreach ($config['markets'] as $ours => $names) {
            foreach ($names as $name) {
                if (isset($markets[$ours])) {
                    $feedToMarket[$norm($name)] = $markets[$ours];
                }
            }
        }

        $best = [];
        $total = 0;
        $failed = [];
        $unmapped = [];
        foreach ($config['states'] as $state) {
            foreach ($config['commodities'] as $names) {
                foreach ($names as $commodity) {
                    foreach ($this->fetch($config, $state, $commodity) as $r) {
                        $cropId = $commodityToCrop[$norm($r['commodity'] ?? '')] ?? null;
                        if ($cropId === null) {
                            continue; // the filter is a fuzzy match: "Onion" also returns "Onion Green"
                        }
                        $total++;
                        $marketId = $feedToMarket[$norm($r['market'] ?? '')] ?? null;
                        if ($marketId === null) {
                            $unmapped[] = trim(($r['market'] ?? '').' ('.($r['district'] ?? '').')');

                            continue;
                        }
                        $row = $this->parse($r);
                        if (is_string($row)) {
                            $failed[] = trim($r['market'] ?? '').' · '.($r['commodity'] ?? '').': '.$row;

                            continue;
                        }
                        $key = $cropId.'|'.$marketId.'|'.$row['observed_at']->toDateString();
                        if (! isset($best[$key]) || $row['modal'] > $best[$key]['modal']) {
                            $best[$key] = $row + ['crop_id' => $cropId, 'market_id' => $marketId];
                        }
                    }
                }
            }
        }

        return [$best, $total, $failed, $unmapped];
    }

    /**
     * @param  array<string, mixed>  $config
     * @return iterable<array<string, mixed>>
     */
    private function fetch(array $config, string $state, string $commodity): iterable
    {
        $size = max(1, $config['page_size']);
        for ($offset = 0; ; $offset += $size) {
            $res = Http::timeout(30)->retry(2, 1000, throw: false)->acceptJson()->get($config['url'], [
                'api-key' => $config['key'], 'format' => 'json', 'limit' => $size, 'offset' => $offset,
                'filters[state.keyword]' => $state, 'filters[commodity]' => $commodity,
            ]);
            if (! $res->successful() || ! is_array($res->json('records'))) {
                $why = $res->json('message') ?? $res->json('error') ?? 'HTTP '.$res->status();
                throw new RuntimeException("AGMARKNET request failed for {$commodity} in {$state}: {$why}");
            }
            $records = $res->json('records');
            yield from $records;

            if (count($records) < $size || $offset + $size >= (int) $res->json('total', 0)) {
                return;
            }
        }
    }

    /**
     * ₹ per quintal, as published. Returns the reason as a string when the row cannot be used.
     *
     * @param  array<string, mixed>  $r
     * @return array{min: float|null, max: float|null, modal: float, observed_at: Carbon}|string
     */
    private function parse(array $r): array|string
    {
        $num = fn ($v) => is_numeric($v) ? (float) $v : null;
        [$min, $max, $modal] = [$num($r['min_price'] ?? null), $num($r['max_price'] ?? null), $num($r['modal_price'] ?? null)];

        if ($modal === null || $modal <= 0) {
            return 'no modal price';
        }
        if (($min !== null && $min < 0) || ($max !== null && $max < 0) || ($min !== null && $max !== null && $min > $max)) {
            return 'min/max out of order';
        }
        try {
            $observed = Carbon::createFromFormat('!d/m/Y', (string) ($r['arrival_date'] ?? ''), config('app.timezone'));
        } catch (Throwable) {
            $observed = null;
        }
        if (! $observed || $observed->isAfter(now()->endOfDay())) {
            return 'bad arrival date';
        }

        return ['min' => $min, 'max' => $max, 'modal' => $modal, 'observed_at' => $observed];
    }
}
