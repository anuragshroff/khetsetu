<?php

namespace App\Http\Controllers\Admin;

use App\Domain\Pricing\AgmarknetSync;
use App\Http\Controllers\Controller;
use App\Models\Crop;
use App\Models\Market;
use App\Models\MarketPrice;
use App\Models\PriceHistoryImport;
use App\Models\PriceSource;
use App\Support\Audit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * AD7 · Market price sources: where mandi prices come from, how fresh they are, a quality check on recent rows and
 * manual entry for sources without a feed. AGMARKNET is fetched by `agmarknet:sync` (scheduled, or "Sync now" here).
 * eNAM has no fetch job yet.
 */
class PriceSourcesController extends Controller
{
    public const TYPES = ['agmarknet', 'enam', 'official_publication', 'operator', 'manual'];

    public function index(Request $request): Response
    {
        $stats = DB::table('market_prices')
            ->select('source_id', DB::raw('count(*) as n'), DB::raw('max(observed_at) as latest'))
            ->groupBy('source_id')->get()->keyBy('source_id');
        $quality = in_array($request->query('quality'), ['unverified', 'verified', 'rejected'], true) ? $request->query('quality') : null;

        return Inertia::render('admin/price-sources', [
            'types' => self::TYPES,
            'filters' => ['quality' => $quality],
            'sources' => PriceSource::orderBy('name')->get()->map(fn (PriceSource $s) => [
                'id' => $s->id,
                'name' => $s->name,
                'source_type' => $s->source_type,
                'source_url' => $s->source_url,
                'update_frequency' => $s->update_frequency,
                'active' => $s->active,
                'last_synced_at' => $s->last_synced_at?->toIso8601String(),
                'last_error' => $s->last_error,
                'records' => (int) ($stats[$s->id]->n ?? 0),
                'latest_observed_at' => isset($stats[$s->id]) && $stats[$s->id]->latest ? Carbon::parse($stats[$s->id]->latest)->toIso8601String() : null,
            ]),
            'imports' => PriceHistoryImport::with('source:id,name')->latest('started_at')->limit(10)->get()->map(fn (PriceHistoryImport $i) => [
                'id' => $i->id,
                'source' => $i->source?->name,
                'status' => $i->status,
                'rows_total' => $i->rows_total,
                'rows_imported' => $i->rows_imported,
                'rows_failed' => $i->rows_failed,
                'started_at' => $i->started_at?->toIso8601String(),
                'finished_at' => $i->finished_at?->toIso8601String(),
            ]),
            'prices' => MarketPrice::with(['crop:id,name', 'market:id,name,district', 'source:id,name'])
                ->when($quality, fn ($q) => $q->where('quality_status', $quality))
                ->latest('observed_at')->limit(40)->get()->map(fn (MarketPrice $p) => [
                    'id' => $p->id,
                    'crop' => $p->crop?->name,
                    'market' => $p->market?->name,
                    'district' => $p->market?->district,
                    'source' => $p->source?->name,
                    'min' => $p->minimum_price !== null ? (float) $p->minimum_price : null,
                    'max' => $p->maximum_price !== null ? (float) $p->maximum_price : null,
                    'modal' => $p->modal_price !== null ? (float) $p->modal_price : null,
                    'unit' => $p->unit,
                    'quality_status' => $p->quality_status,
                    'observed_at' => $p->observed_at?->toIso8601String(),
                ]),
            'crops' => Crop::where('active', true)->orderBy('name')->get(['id', 'name']),
            'markets' => Market::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $source = PriceSource::create($this->validated($request));
        Audit::record('price_source.created', $source, null, $source->only('name', 'source_type'));

        return back();
    }

    public function update(Request $request, PriceSource $source): RedirectResponse
    {
        $before = $source->only('name', 'source_type', 'source_url', 'update_frequency', 'active');
        $source->update($request->has('name') ? $this->validated($request, $source) : $request->validate(['active' => ['required', 'boolean']]));
        Audit::record('price_source.updated', $source, $before, $source->only('name', 'source_type', 'source_url', 'update_frequency', 'active'));

        return back();
    }

    /** "Sync now" for the AGMARKNET feed. The result shows on the source card and in recent imports. */
    public function sync(PriceSource $source, AgmarknetSync $sync): RedirectResponse
    {
        abort_unless($source->source_type === 'agmarknet', 422, 'Only AGMARKNET sources have a feed to sync.');
        $import = $sync->run($source);
        Audit::record('price_source.synced', $source, null, $import->only('status', 'rows_total', 'rows_imported', 'rows_failed'));

        return $import->status === 'completed'
            ? back()
            : back()->withErrors(['sync' => $import->errors['message'] ?? 'AGMARKNET sync failed.']);
    }

    /** Manual entry: one observed mandi price, ₹ per quintal as published by APMCs. */
    public function storePrice(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'source_id' => ['required', Rule::exists('price_sources', 'id')->where('active', true)],
            'crop_id' => ['required', 'exists:crops,id'],
            'market_id' => ['required', 'exists:markets,id'],
            'minimum_price' => ['nullable', 'numeric', 'min:0'],
            'maximum_price' => ['nullable', 'numeric', 'min:0', Rule::when($request->filled('minimum_price'), 'gte:minimum_price')],
            'modal_price' => ['required', 'numeric', 'min:0'],
            'observed_on' => ['required', 'date', 'before_or_equal:today'],
        ], ['maximum_price.gte' => 'The maximum must be at least the minimum.']);

        $price = MarketPrice::updateOrCreate(
            ['crop_id' => $data['crop_id'], 'market_id' => $data['market_id'], 'source_id' => $data['source_id'], 'price_type' => 'modal', 'observed_at' => Carbon::parse($data['observed_on'])->startOfDay()],
            [
                'minimum_price' => $data['minimum_price'] ?? null, 'maximum_price' => $data['maximum_price'] ?? null, 'modal_price' => $data['modal_price'],
                'unit' => 'quintal', 'quality_status' => 'verified', 'fetched_at' => now(),
            ],
        );
        Audit::record('market_price.entered', $price, null, $price->only('modal_price', 'observed_at'));

        return back();
    }

    public function reviewPrice(Request $request, MarketPrice $price): RedirectResponse
    {
        $data = $request->validate(['quality_status' => ['required', 'in:verified,rejected,unverified']]);
        $before = $price->quality_status;
        $price->update($data);
        Audit::record("market_price.{$data['quality_status']}", $price, ['quality_status' => $before], $data);

        return back();
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, ?PriceSource $source = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:80', Rule::unique('price_sources', 'name')->ignore($source?->id)],
            'source_type' => ['required', Rule::in(self::TYPES)],
            'source_url' => ['nullable', 'url', 'max:500'],
            'update_frequency' => ['nullable', 'in:daily,weekly,manual'],
            'active' => ['boolean'],
        ]);
    }
}
