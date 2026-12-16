<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Order;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** AD8 · Orders & audit log: every order on the platform with its status trail, plus the audit log of sensitive actions. */
class OrdersController extends Controller
{
    public const STATUSES = ['pending_confirmation', 'confirmed', 'preparing', 'ready_for_pickup', 'picked_up', 'in_transit', 'delivered', 'partially_delivered', 'completed', 'disputed', 'cancelled'];

    public function index(Request $request): Response
    {
        $tab = $request->query('tab') === 'audit' ? 'audit' : 'orders';
        $search = trim((string) $request->query('q', ''));
        $status = in_array($request->query('status'), self::STATUSES, true) ? $request->query('status') : null;
        $entity = $request->query('entity') ?: null;

        $orders = Order::query()
            ->with(['buyer:id,business_name', 'farmer:id,user_id,farmer_code', 'farmer.user:id,name', 'crop:id,name', 'payout:id,order_id,status,net_amount'])
            ->when($search !== '', fn ($q) => $q->where(fn ($w) => $w
                ->whereRaw('lower(order_number) like ?', ['%'.mb_strtolower($search).'%'])
                ->orWhereHas('buyer', fn ($b) => $b->whereRaw('lower(business_name) like ?', ['%'.mb_strtolower($search).'%']))
                ->orWhereHas('farmer.user', fn ($u) => $u->whereRaw('lower(name) like ?', ['%'.mb_strtolower($search).'%']))))
            ->when($status, fn ($q) => $q->where('status', $status))
            ->latest()
            ->paginate(20, pageName: 'orders_page')
            ->withQueryString()
            ->through(fn (Order $o) => [
                'id' => $o->id,
                'number' => $o->order_number,
                'buyer' => $o->buyer?->business_name,
                'farmer' => $o->farmer?->user?->name,
                'crop' => $o->crop?->name,
                'quantity_kg' => (float) $o->total_quantity,
                'amount' => (float) ($o->final_amount ?? $o->gross_amount),
                'status' => $o->status,
                'payout_status' => $o->payout?->status,
                'created_at' => $o->created_at?->toIso8601String(),
            ]);

        $audit = AuditLog::query()
            ->leftJoin('users', 'users.id', '=', 'audit_logs.actor_id')
            ->when($entity, fn ($q) => $q->where('entity_type', $entity))
            ->when($tab === 'audit' && $search !== '', fn ($q) => $q->where(fn ($w) => $w
                ->whereRaw('lower(action) like ?', ['%'.mb_strtolower($search).'%'])
                ->orWhere('entity_id', $search)))
            ->latest('audit_logs.created_at')
            ->select('audit_logs.*', 'users.name as actor_name')
            ->paginate(25, pageName: 'audit_page')
            ->withQueryString()
            ->through(fn (AuditLog $a) => [
                'id' => $a->id,
                'action' => $a->action,
                'entity_type' => $a->entity_type,
                'entity_id' => $a->entity_id,
                'actor' => $a->actor_name ?? 'System',
                'previous' => $a->previous_values,
                'new' => $a->new_values,
                'ip' => $a->ip_address,
                'at' => $a->created_at?->toIso8601String(),
            ]);

        $selected = $request->query('order') ? Order::with(['history.actor:id,name', 'buyer:id,business_name', 'farmer.user:id,name', 'crop:id,name', 'payout', 'items'])->where('order_number', $request->query('order'))->first() : null;

        return Inertia::render('admin/orders', [
            'tab' => $tab,
            'filters' => ['q' => $search, 'status' => $status, 'entity' => $entity],
            'statuses' => self::STATUSES,
            'entities' => AuditLog::query()->distinct()->orderBy('entity_type')->pluck('entity_type'),
            'stats' => [
                'total' => Order::count(),
                'active' => Order::whereNotIn('status', ['completed', 'cancelled'])->count(),
                'disputed' => Order::where('status', 'disputed')->count(),
                'gmv' => (float) Order::where('status', 'completed')->sum('final_amount'),
            ],
            'orders' => $orders,
            'audit' => $audit,
            'selected' => $selected ? [
                'number' => $selected->order_number,
                'status' => $selected->status,
                'buyer' => $selected->buyer?->business_name,
                'farmer' => $selected->farmer?->user?->name,
                'crop' => $selected->crop?->name,
                'grade' => $selected->quality_grade,
                'quantity_kg' => (float) $selected->total_quantity,
                'accepted_kg' => $selected->accepted_quantity !== null ? (float) $selected->accepted_quantity : null,
                'unit_price' => (float) $selected->unit_price,
                'gross_amount' => (float) $selected->gross_amount,
                'final_amount' => $selected->final_amount !== null ? (float) $selected->final_amount : null,
                'payment_terms' => $selected->payment_terms,
                'payout' => $selected->payout ? ['status' => $selected->payout->status, 'net' => (float) $selected->payout->net_amount, 'utr' => $selected->payout->utr] : null,
                'history' => $selected->history->sortBy('created_at')->values()->map(fn ($h) => [
                    'from' => $h->from_status, 'to' => $h->to_status, 'note' => $h->note, 'by' => $h->actor?->name, 'at' => $h->created_at?->toIso8601String(),
                ]),
            ] : null,
        ]);
    }
}
