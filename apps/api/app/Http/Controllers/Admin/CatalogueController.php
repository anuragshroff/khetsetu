<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Crop;
use App\Models\CropVariety;
use App\Support\Audit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/** AD6 · Crop catalogue: crops, local names (मराठी / हिंदी / বাংলা), grades and varieties shown in every app. */
class CatalogueController extends Controller
{
    public const CATEGORIES = ['vegetable', 'fruit', 'grain', 'pulse', 'spice'];

    public function index(Request $request): Response
    {
        $usage = fn (string $table) => DB::table($table)->select('crop_id', DB::raw('count(*) as n'))->groupBy('crop_id')->pluck('n', 'crop_id');
        $demands = $usage('buyer_demands');
        $forecasts = $usage('harvest_forecasts');
        $prices = $usage('market_prices');

        return Inertia::render('admin/catalogue', [
            'categories' => self::CATEGORIES,
            'crops' => Crop::with(['varieties' => fn ($q) => $q->orderBy('name')])->orderBy('name')->get()->map(fn (Crop $c) => [
                'id' => $c->id,
                'name' => $c->name,
                'code' => $c->code,
                'category' => $c->category,
                'scientific_name' => $c->scientific_name,
                'default_unit' => $c->default_unit,
                'names' => ['mr' => $c->names['mr'] ?? '', 'hi' => $c->names['hi'] ?? '', 'bn' => $c->names['bn'] ?? ''],
                'grades' => $c->grades ?? [],
                'active' => $c->active,
                'varieties' => $c->varieties->map(fn (CropVariety $v) => ['id' => $v->id, 'name' => $v->name, 'active' => $v->active]),
                'usage' => [
                    'demands' => (int) ($demands[$c->id] ?? 0),
                    'forecasts' => (int) ($forecasts[$c->id] ?? 0),
                    'prices' => (int) ($prices[$c->id] ?? 0),
                ],
            ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $crop = Crop::create($this->validated($request));
        Audit::record('crop.created', $crop, null, $crop->only('name', 'code', 'category'));

        return back();
    }

    public function update(Request $request, Crop $crop): RedirectResponse
    {
        $before = $crop->only('name', 'code', 'category', 'names', 'grades', 'active');
        $crop->update($this->validated($request, $crop));
        Audit::record('crop.updated', $crop, $before, $crop->only('name', 'code', 'category', 'names', 'grades', 'active'));

        return back();
    }

    public function storeVariety(Request $request, Crop $crop): RedirectResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:80', Rule::unique('crop_varieties')->where('crop_id', $crop->id)]], ['name.unique' => 'This crop already has that variety.']);
        $variety = $crop->varieties()->create($data);
        Audit::record('crop.variety_added', $crop, null, ['variety' => $variety->name]);

        return back();
    }

    public function updateVariety(Request $request, CropVariety $variety): RedirectResponse
    {
        $data = $request->validate(['active' => ['required', 'boolean']]);
        $variety->update($data);
        Audit::record($data['active'] ? 'crop.variety_enabled' : 'crop.variety_disabled', $variety->crop, null, ['variety' => $variety->name]);

        return back();
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, ?Crop $crop = null): array
    {
        $request->merge(['code' => strtoupper((string) $request->input('code'))]);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'code' => ['required', 'alpha', 'between:2,5', Rule::unique('crops', 'code')->ignore($crop?->id)],
            'category' => ['required', Rule::in(self::CATEGORIES)],
            'scientific_name' => ['nullable', 'string', 'max:120'],
            'default_unit' => ['required', 'in:kg,quintal,tonne,crate,dozen'],
            'names' => ['array'],
            'names.mr' => ['nullable', 'string', 'max:80'],
            'names.hi' => ['nullable', 'string', 'max:80'],
            'names.bn' => ['nullable', 'string', 'max:80'],
            'grades' => ['array'],
            'grades.*' => ['string', 'max:30'],
            'active' => ['boolean'],
        ], ['code.between' => 'Use a 2–5 letter code, like TOM.']);
        $data['names'] = array_filter($data['names'] ?? [], fn ($v) => filled($v));
        $data['grades'] = array_values(array_unique(array_filter(array_map('trim', $data['grades'] ?? []))));

        return $data;
    }
}
