<?php

namespace App\Http\Controllers\Admin;

use App\Domain\Payments\SettlementService;
use App\Http\Controllers\Controller;
use App\Models\Dispute;
use App\Support\Audit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/** AD4 · Disputes: buyer claims against orders. Admins investigate, then release or adjust the held farmer payout. */
class DisputesController extends Controller
{
    public const STATUSES = ['open', 'investigating', 'resolved', 'rejected'];

    public function index(Request $request): Response
    {
        $status = in_array($request->query('status'), [...self::STATUSES, 'all'], true) ? $request->query('status') : 'active';

        $disputes = Dispute::query()
            ->with(['order:id,order_number,buyer_id,farmer_id,crop_id', 'order.buyer:id,business_name', 'order.farmer:id,user_id', 'order.farmer.user:id,name', 'order.crop:id,name'])
            ->when($status === 'active', fn ($q) => $q->whereIn('status', ['open', 'investigating']))
            ->when(in_array($status, self::STATUSES, true), fn ($q) => $q->where('status', $status))
            ->latest()->limit(100)->get();

        $selectedId = $request->query('id') ?? $disputes->first()?->id;

        return Inertia::render('admin/disputes', [
            'filters' => ['status' => $status],
            'counts' => collect(self::STATUSES)->mapWithKeys(fn ($s) => [$s => Dispute::where('status', $s)->count()]),
            'held_total' => (float) Dispute::whereIn('status', ['open', 'investigating'])->sum('amount_held'),
            'disputes' => $disputes->map(fn (Dispute $d) => [
                'id' => $d->id,
                'reference' => $d->reference,
                'order_number' => $d->order?->order_number,
                'buyer' => $d->order?->buyer?->business_name,
                'farmer' => $d->order?->farmer?->user?->name,
                'crop' => $d->order?->crop?->name,
                'reason' => $d->reason,
                'amount_held' => (float) $d->amount_held,
                'status' => $d->status,
                'opened_at' => $d->created_at?->toIso8601String(),
            ]),
            'selected' => $selectedId ? $this->detail(Dispute::find($selectedId)) : null,
        ]);
    }

    public function assign(Request $request, Dispute $dispute): RedirectResponse
    {
        abort_if(in_array($dispute->status, ['resolved', 'rejected'], true), 409, 'This dispute is already closed.');
        $before = $dispute->only('status', 'assigned_to');
        $dispute->update(['assigned_to' => $request->user()->id, 'status' => 'investigating']);
        Audit::record('dispute.investigating', $dispute, $before, $dispute->only('status', 'assigned_to'));

        return back();
    }

    public function resolve(Request $request, Dispute $dispute, SettlementService $settlements): RedirectResponse
    {
        $data = $request->validate([
            'outcome' => ['required', 'in:released,adjusted,rejected'],
            'resolution' => ['required', 'string', 'max:2000'],
            'farmer_amount' => ['nullable', 'numeric', 'min:0', 'required_if:outcome,adjusted'],
        ], [
            'resolution.required' => 'Write down what was decided and why.',
            'farmer_amount.required_if' => 'Enter how much the farmer will be paid.',
        ]);

        if (in_array($dispute->status, ['resolved', 'rejected'], true)) {
            throw ValidationException::withMessages(['outcome' => 'This dispute is already closed.']);
        }
        $held = $dispute->order?->payout?->net_amount;
        if ($data['outcome'] === 'adjusted' && ($held === null || (float) $data['farmer_amount'] > (float) $held)) {
            throw ValidationException::withMessages(['farmer_amount' => $held === null
                ? 'There is no payout yet for this order, so the amount cannot be adjusted. Release or reject instead.'
                : 'The farmer amount cannot be more than the held payout of ₹'.number_format((float) $held, 2).'.']);
        }
        $before = $dispute->only('status', 'amount_held');
        $settlements->resolveDispute(
            $dispute,
            $data['outcome'],
            $data['resolution'],
            $data['outcome'] === 'adjusted' ? (float) $data['farmer_amount'] : null,
            $request->user(),
        );
        Audit::record("dispute.{$data['outcome']}", $dispute->refresh(), $before, [
            'status' => $dispute->status, 'resolution' => $data['resolution'], 'farmer_amount' => $data['farmer_amount'] ?? null,
        ]);

        return back();
    }

    /** @return array<string, mixed>|null */
    private function detail(?Dispute $d): ?array
    {
        if (! $d) {
            return null;
        }
        $d->load(['order.buyer.user', 'order.farmer.user', 'order.crop', 'order.payout', 'order.history.actor', 'raiser:id,name', 'assignee:id,name', 'resolver:id,name']);
        $o = $d->order;

        return [
            'id' => $d->id,
            'reference' => $d->reference,
            'reason' => $d->reason,
            'details' => $d->details,
            'status' => $d->status,
            'amount_held' => (float) $d->amount_held,
            'opened_at' => $d->created_at?->toIso8601String(),
            'raised_by' => $d->raiser?->name,
            'assigned_to' => $d->assignee?->name,
            'resolution' => $d->resolution,
            'resolved_by' => $d->resolver?->name,
            'resolved_at' => $d->resolved_at?->toIso8601String(),
            'order' => $o ? [
                'number' => $o->order_number,
                'crop' => $o->crop?->name,
                'grade' => $o->quality_grade,
                'buyer' => $o->buyer?->business_name,
                'farmer' => $o->farmer?->user?->name,
                'farmer_phone' => $o->farmer?->user?->phone,
                'total_kg' => (float) $o->total_quantity,
                'accepted_kg' => $o->accepted_quantity !== null ? (float) $o->accepted_quantity : null,
                'rejected_kg' => $o->rejected_quantity !== null ? (float) $o->rejected_quantity : null,
                'unit_price' => (float) $o->unit_price,
                'gross_amount' => (float) $o->gross_amount,
            ] : null,
            'payout' => $o?->payout ? [
                'status' => $o->payout->status,
                'gross' => (float) $o->payout->gross_amount,
                'net' => (float) $o->payout->net_amount,
                'deductions' => $o->payout->deductions ?? [],
            ] : null,
            'timeline' => $o ? $o->history->sortBy('created_at')->values()->map(fn ($h) => [
                'to' => $h->to_status,
                'note' => $h->note,
                'by' => $h->actor?->name,
                'at' => $h->created_at?->toIso8601String(),
            ]) : [],
        ];
    }
}
