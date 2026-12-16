<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\BuyerProfile;
use App\Models\FarmerProfile;
use App\Models\Organization;
use App\Models\TransportProvider;
use App\Models\VerificationDocument;
use App\Support\Audit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/** AD2 · Verification review: farmers, buyers, FPOs/organisations and transporters waiting for approval. */
class VerificationController extends Controller
{
    /** @var array<string, class-string<Model>> */
    public const TYPES = [
        'farmer' => FarmerProfile::class,
        'buyer' => BuyerProfile::class,
        'organization' => Organization::class,
        'transport' => TransportProvider::class,
    ];

    public function index(Request $request): Response
    {
        $status = in_array($request->query('status'), ['pending', 'approved', 'rejected'], true) ? $request->query('status') : 'pending';
        $type = array_key_exists((string) $request->query('type'), self::TYPES) ? $request->query('type') : null;

        $items = collect(self::TYPES)
            ->filter(fn ($_, $key) => $type === null || $type === $key)
            ->flatMap(fn ($class, $key) => $this->rows($key, $status))
            ->sortByDesc('submitted_at')->values();

        $selected = null;
        $pick = $request->query('id') && $request->query('kind')
            ? ['kind' => $request->query('kind'), 'id' => $request->query('id')]
            : $items->first();
        if ($pick && array_key_exists($pick['kind'], self::TYPES)) {
            $model = self::TYPES[$pick['kind']]::find($pick['id']);
            $selected = $model ? $this->detail($pick['kind'], $model) : null;
        }

        return Inertia::render('admin/verification', [
            'filters' => ['status' => $status, 'type' => $type],
            'counts' => collect(self::TYPES)->map(fn ($class) => $class::where('verification_status', 'pending')->count()),
            'items' => $items->take(100),
            'selected' => $selected,
        ]);
    }

    public function decide(Request $request, string $kind, string $id): RedirectResponse
    {
        abort_unless(array_key_exists($kind, self::TYPES), 404);
        $data = $request->validate([
            'decision' => ['required', 'in:approved,rejected'],
            'notes' => ['nullable', 'string', 'max:1000', 'required_if:decision,rejected'],
        ], ['notes.required_if' => 'Tell the applicant why they were rejected.']);

        $model = self::TYPES[$kind]::findOrFail($id);
        $before = $model->verification_status;

        DB::transaction(function () use ($model, $data, $request, $before) {
            $model->update(['verification_status' => $data['decision']]);
            VerificationDocument::where('verifiable_type', $model::class)->where('verifiable_id', $model->getKey())
                ->where('status', 'pending')
                ->update(['status' => $data['decision'], 'reviewed_by' => $request->user()->id, 'reviewed_at' => now(), 'notes' => $data['notes'] ?? null]);
            Audit::record("verification.{$data['decision']}", $model, ['verification_status' => $before], ['verification_status' => $data['decision'], 'notes' => $data['notes'] ?? null]);
        });

        return back();
    }

    /** @return Collection<int, array<string, mixed>> */
    private function rows(string $kind, string $status): Collection
    {
        $query = self::TYPES[$kind]::query()->where('verification_status', $status)->latest()->limit(100);

        return match ($kind) {
            'farmer' => $query->with('user:id,name,phone')->get()->map(fn (FarmerProfile $f) => $this->row($kind, $f, $f->user?->name ?? 'Farmer', collect([$f->village, $f->district])->filter()->implode(', '))),
            'buyer' => $query->get()->map(fn (BuyerProfile $b) => $this->row($kind, $b, $b->business_name, ucfirst($b->business_type))),
            'organization' => $query->get()->map(fn (Organization $o) => $this->row($kind, $o, $o->name, strtoupper($o->type === 'fpo' ? 'FPO' : str_replace('_', ' ', $o->type)))),
            'transport' => $query->get()->map(fn (TransportProvider $t) => $this->row($kind, $t, $t->name, 'Transporter')),
        };
    }

    /** @return array<string, mixed> */
    private function row(string $kind, Model $m, string $name, string $detail): array
    {
        return [
            'kind' => $kind,
            'id' => $m->getKey(),
            'name' => $name,
            'detail' => $detail,
            'status' => $m->verification_status,
            'submitted_at' => $m->created_at?->toIso8601String(),
            'documents' => VerificationDocument::where('verifiable_type', $m::class)->where('verifiable_id', $m->getKey())->count(),
        ];
    }

    /** @return array<string, mixed> */
    private function detail(string $kind, Model $m): array
    {
        $fields = match ($kind) {
            'farmer' => (function (FarmerProfile $f) {
                $f->loadMissing('user', 'organization', 'collectionHub', 'farms');

                return [
                    'name' => $f->user?->name ?? 'Farmer',
                    'facts' => [
                        'Farmer code' => $f->farmer_code,
                        'Phone' => $f->user?->phone,
                        'Village' => collect([$f->village, $f->district, $f->state])->filter()->implode(', '),
                        'FPO' => $f->organization?->name,
                        'Collection hub' => $f->collectionHub?->name,
                        'Farms' => $f->farms->count() ? $f->farms->map(fn ($farm) => "{$farm->name} · {$farm->area} {$farm->area_unit}")->implode('; ') : null,
                        'Crops' => collect($f->crops ?? [])->implode(', ') ?: null,
                    ],
                    'bank' => [
                        'holder' => $f->account_holder,
                        'account' => $f->account_last4 ? '•••• '.$f->account_last4 : null,
                        'ifsc' => $f->ifsc,
                        'upi' => $f->upi_id,
                        'status' => $f->payout_verification_status,
                        'name_matches' => $f->account_holder && $f->user?->name
                            ? strcasecmp(trim($f->account_holder), trim($f->user->name)) === 0
                            : null,
                    ],
                ];
            })($m),
            'buyer' => (function (BuyerProfile $b) {
                $b->loadMissing('user');

                return ['name' => $b->business_name, 'facts' => [
                    'Business type' => ucfirst($b->business_type),
                    'Contact' => $b->user?->name,
                    'Email' => $b->user?->email,
                    'Phone' => $b->user?->phone,
                    'GSTIN' => $b->gstin,
                    'PAN' => $b->pan,
                    'Address' => $b->address,
                ]];
            })($m),
            'organization' => ['name' => $m->name, 'facts' => [
                'Type' => $m->type === 'fpo' ? 'FPO' : ucfirst(str_replace('_', ' ', $m->type)),
                'Registration no.' => $m->registration_number,
                'GSTIN' => $m->gstin,
                'District' => collect([$m->district, $m->state])->filter()->implode(', '),
                'Members' => (string) $m->members()->count(),
            ]],
            'transport' => ['name' => $m->name, 'facts' => [
                'Phone' => $m->phone,
                'Vehicles' => (string) $m->vehicles()->count(),
                'Reliability score' => $m->reliability_score !== null ? "{$m->reliability_score}/100" : null,
            ]],
        };

        return [
            'kind' => $kind,
            'id' => $m->getKey(),
            'status' => $m->verification_status,
            'submitted_at' => $m->created_at?->toIso8601String(),
            'bank' => null,
            ...$fields,
            'facts' => collect($fields['facts'])->filter(fn ($v) => $v !== null && $v !== '')->map(fn ($v, $k) => ['label' => $k, 'value' => $v])->values(),
            'documents' => VerificationDocument::where('verifiable_type', $m::class)->where('verifiable_id', $m->getKey())
                ->with('reviewer:id,name')->latest()->get()
                ->map(fn (VerificationDocument $d) => [
                    'id' => $d->id,
                    'type' => $d->type,
                    'status' => $d->status,
                    'file' => basename($d->file_path),
                    'notes' => $d->notes,
                    'reviewed_by' => $d->reviewer?->name,
                    'reviewed_at' => $d->reviewed_at?->toIso8601String(),
                ]),
            'history' => AuditLog::where('entity_type', class_basename($m))->where('entity_id', (string) $m->getKey())
                ->where('action', 'like', 'verification.%')->latest('created_at')->limit(5)->get()
                ->map(fn ($a) => ['action' => $a->action, 'notes' => $a->new_values['notes'] ?? null, 'at' => $a->created_at?->toIso8601String()]),
        ];
    }
}
