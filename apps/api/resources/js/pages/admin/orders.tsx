// AD8 · Orders & audit log
import { Head, router } from '@inertiajs/react';
import { Search, X } from 'lucide-react';
import { Fragment, useState } from 'react';
import {
    Page,
    PageHeader,
    Panel,
    Pagination,
    Stat,
    StatusPill,
    Table,
    clean,
    dateTime,
    fmt,
    inputClass,
    label,
    rupees,
} from '@/components/admin/ui';
import type { Paginated } from '@/components/admin/ui';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Order = {
    id: string;
    number: string;
    buyer: string | null;
    farmer: string | null;
    crop: string | null;
    quantity_kg: number;
    amount: number;
    status: string;
    payout_status: string | null;
    created_at: string | null;
};
type Audit = {
    id: string;
    action: string;
    entity_type: string;
    entity_id: string;
    actor: string;
    previous: Record<string, unknown> | null;
    new: Record<string, unknown> | null;
    ip: string | null;
    at: string | null;
};
type Selected = {
    number: string;
    status: string;
    buyer: string | null;
    farmer: string | null;
    crop: string | null;
    grade: string | null;
    quantity_kg: number;
    accepted_kg: number | null;
    unit_price: number;
    gross_amount: number;
    final_amount: number | null;
    payment_terms: string;
    payout: { status: string; net: number; utr: string | null } | null;
    history: {
        from: string | null;
        to: string;
        note: string | null;
        by: string | null;
        at: string | null;
    }[];
};
type Filter = { q: string; status: string | null; entity: string | null };

export default function Orders({
    tab,
    filters,
    statuses,
    entities,
    stats,
    orders,
    audit,
    selected,
}: {
    tab: 'orders' | 'audit';
    filters: Filter;
    statuses: string[];
    entities: string[];
    stats: { total: number; active: number; disputed: number; gmv: number };
    orders: Paginated<Order>;
    audit: Paginated<Audit>;
    selected: Selected | null;
}) {
    const [q, setQ] = useState(filters.q);
    const go = (params: Record<string, string | null | undefined>) =>
        router.get('/admin/orders', clean(params), {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });

    return (
        <>
            <Head title="Orders & audit log" />
            <Page>
                <PageHeader
                    title="Orders & audit log"
                    description="Every order on the platform, and who changed what."
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Stat label="Orders" value={fmt(stats.total)} />
                    <Stat
                        label="In progress"
                        value={fmt(stats.active)}
                        note="Not completed or cancelled"
                    />
                    <Stat label="Disputed" value={fmt(stats.disputed)} />
                    <Stat
                        label="Farmer earnings"
                        value={rupees(stats.gmv)}
                        note="Completed orders, net of costs"
                    />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex gap-1 rounded-full border bg-card p-1">
                        {(['orders', 'audit'] as const).map((t) => (
                            <button
                                key={t}
                                type="button"
                                onClick={() => {
                                    setQ('');
                                    go({ tab: t === 'audit' ? 'audit' : null });
                                }}
                                className={cn(
                                    'rounded-full px-4 py-1.5 text-sm',
                                    tab === t
                                        ? 'bg-primary text-primary-foreground'
                                        : 'text-muted-foreground',
                                )}
                            >
                                {t === 'orders' ? 'Orders' : 'Audit log'}
                            </button>
                        ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        {tab === 'orders' ? (
                            <select
                                value={filters.status ?? ''}
                                onChange={(e) =>
                                    go({
                                        ...filters,
                                        status: e.target.value || null,
                                    })
                                }
                                className={inputClass + ' w-52'}
                                aria-label="Filter by status"
                            >
                                <option value="">Any status</option>
                                {statuses.map((s) => (
                                    <option key={s} value={s}>
                                        {label(s)}
                                    </option>
                                ))}
                            </select>
                        ) : (
                            <select
                                value={filters.entity ?? ''}
                                onChange={(e) =>
                                    go({
                                        tab: 'audit',
                                        q: filters.q,
                                        entity: e.target.value || null,
                                    })
                                }
                                className={inputClass + ' w-52'}
                                aria-label="Filter by record type"
                            >
                                <option value="">Every record type</option>
                                {entities.map((e) => (
                                    <option key={e} value={e}>
                                        {e}
                                    </option>
                                ))}
                            </select>
                        )}
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                go(
                                    tab === 'audit'
                                        ? { tab, q, entity: filters.entity }
                                        : { q, status: filters.status },
                                );
                            }}
                            className="relative"
                        >
                            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <input
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                placeholder={
                                    tab === 'audit'
                                        ? 'Action or record id'
                                        : 'Order no., buyer or farmer'
                                }
                                className={inputClass + ' w-64 pl-9'}
                                aria-label="Search"
                            />
                        </form>
                    </div>
                </div>

                {tab === 'orders' ? (
                    <div
                        className={cn(
                            'grid gap-6',
                            selected && 'xl:grid-cols-[1fr_380px]',
                        )}
                    >
                        <Panel>
                            <Table
                                head={[
                                    'Order',
                                    'Buyer',
                                    'Farmer',
                                    'Crop',
                                    'Quantity',
                                    'Amount',
                                    'Status',
                                    'Payout',
                                    'Created',
                                ]}
                                empty={
                                    orders.data.length === 0
                                        ? 'No orders match these filters.'
                                        : undefined
                                }
                            >
                                {orders.data.map((o) => (
                                    <tr
                                        key={o.id}
                                        onClick={() =>
                                            go({ ...filters, order: o.number })
                                        }
                                        className={cn(
                                            'cursor-pointer border-b last:border-0 hover:bg-ks-surface',
                                            selected?.number === o.number &&
                                                'bg-ks-primary-subtle',
                                        )}
                                    >
                                        <td className="px-5 py-3 font-medium whitespace-nowrap">
                                            {o.number}
                                        </td>
                                        <td className="px-5">{o.buyer}</td>
                                        <td className="px-5">{o.farmer}</td>
                                        <td className="px-5">{o.crop}</td>
                                        <td className="num px-5 whitespace-nowrap">
                                            {fmt(o.quantity_kg)} kg
                                        </td>
                                        <td className="num px-5">
                                            {rupees(o.amount)}
                                        </td>
                                        <td className="px-5">
                                            <StatusPill status={o.status} />
                                        </td>
                                        <td className="px-5">
                                            {o.payout_status ? (
                                                <StatusPill
                                                    status={o.payout_status}
                                                />
                                            ) : (
                                                <span className="text-muted-foreground">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-5 whitespace-nowrap text-muted-foreground">
                                            {dateTime(o.created_at)}
                                        </td>
                                    </tr>
                                ))}
                            </Table>
                            <Pagination page={orders} />
                        </Panel>

                        {selected && (
                            <Panel
                                className="h-fit"
                                title={selected.number}
                                actions={
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => go(filters)}
                                        aria-label="Close"
                                    >
                                        <X className="size-4" />
                                    </Button>
                                }
                            >
                                <div className="space-y-4 border-t p-5 text-sm">
                                    <div className="flex items-center gap-2">
                                        <StatusPill status={selected.status} />
                                        {selected.payout && (
                                            <StatusPill
                                                status={selected.payout.status}
                                            >
                                                Payout{' '}
                                                {label(
                                                    selected.payout.status,
                                                ).toLowerCase()}
                                            </StatusPill>
                                        )}
                                    </div>
                                    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
                                        <dt className="text-muted-foreground">
                                            Buyer
                                        </dt>
                                        <dd>{selected.buyer}</dd>
                                        <dt className="text-muted-foreground">
                                            Farmer
                                        </dt>
                                        <dd>{selected.farmer}</dd>
                                        <dt className="text-muted-foreground">
                                            Crop
                                        </dt>
                                        <dd>
                                            {selected.crop}
                                            {selected.grade
                                                ? ` · ${selected.grade}`
                                                : ''}
                                        </dd>
                                        <dt className="text-muted-foreground">
                                            Quantity
                                        </dt>
                                        <dd className="num">
                                            {fmt(selected.quantity_kg)} kg
                                            {selected.accepted_kg !== null
                                                ? ` · ${fmt(selected.accepted_kg)} kg accepted`
                                                : ''}
                                        </dd>
                                        <dt className="text-muted-foreground">
                                            Price
                                        </dt>
                                        <dd className="num">
                                            {rupees(selected.unit_price, 2)}/kg
                                            · {rupees(selected.gross_amount)}{' '}
                                            gross
                                        </dd>
                                        {selected.final_amount !== null && (
                                            <>
                                                <dt className="text-muted-foreground">
                                                    Net to farmer
                                                </dt>
                                                <dd className="num">
                                                    {rupees(
                                                        selected.final_amount,
                                                        2,
                                                    )}
                                                </dd>
                                            </>
                                        )}
                                        <dt className="text-muted-foreground">
                                            Terms
                                        </dt>
                                        <dd>{selected.payment_terms}</dd>
                                        {selected.payout?.utr && (
                                            <>
                                                <dt className="text-muted-foreground">
                                                    UTR
                                                </dt>
                                                <dd className="num">
                                                    {selected.payout.utr}
                                                </dd>
                                            </>
                                        )}
                                    </dl>
                                    <div>
                                        <p className="font-medium">
                                            Status history
                                        </p>
                                        <ol className="mt-3 space-y-3 border-l pl-4">
                                            {selected.history.length === 0 && (
                                                <li className="text-muted-foreground">
                                                    No changes recorded.
                                                </li>
                                            )}
                                            {selected.history.map((h, i) => (
                                                <li key={i}>
                                                    <p>
                                                        {h.from
                                                            ? `${label(h.from)} → `
                                                            : ''}
                                                        {label(h.to)}
                                                    </p>
                                                    <p className="text-muted-foreground">
                                                        {dateTime(h.at)}
                                                        {h.by
                                                            ? ` · ${h.by}`
                                                            : ''}
                                                    </p>
                                                    {h.note && (
                                                        <p className="text-muted-foreground">
                                                            {h.note}
                                                        </p>
                                                    )}
                                                </li>
                                            ))}
                                        </ol>
                                    </div>
                                </div>
                            </Panel>
                        )}
                    </div>
                ) : (
                    <AuditTable audit={audit} />
                )}
            </Page>
        </>
    );
}

function AuditTable({ audit }: { audit: Paginated<Audit> }) {
    const [open, setOpen] = useState<string | null>(null);

    return (
        <Panel>
            <Table
                head={['When', 'Who', 'Action', 'Record', '']}
                empty={
                    audit.data.length === 0 ? 'Nothing logged yet.' : undefined
                }
            >
                {audit.data.map((a) => (
                    <Fragment key={a.id}>
                        <tr className="border-b last:border-0">
                            <td className="px-5 py-3 whitespace-nowrap">
                                {dateTime(a.at)}
                            </td>
                            <td className="px-5">{a.actor}</td>
                            <td className="px-5">{label(a.action)}</td>
                            <td className="px-5 text-muted-foreground">
                                {a.entity_type}{' '}
                                <span className="num text-xs">
                                    {a.entity_id.length > 12
                                        ? a.entity_id.slice(0, 8) + '…'
                                        : a.entity_id}
                                </span>
                            </td>
                            <td className="px-5 text-right">
                                {(a.previous || a.new) && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                            setOpen(open === a.id ? null : a.id)
                                        }
                                    >
                                        {open === a.id ? 'Hide' : 'Changes'}
                                    </Button>
                                )}
                            </td>
                        </tr>
                        {open === a.id && (
                            <tr className="border-b bg-ks-surface">
                                <td colSpan={5} className="px-5 py-3">
                                    <Diff previous={a.previous} next={a.new} />
                                    <p className="mt-2 text-xs text-muted-foreground">
                                        Record id {a.entity_id}
                                        {a.ip ? ` · from ${a.ip}` : ''}
                                    </p>
                                </td>
                            </tr>
                        )}
                    </Fragment>
                ))}
            </Table>
            <Pagination page={audit} />
        </Panel>
    );
}

function Diff({
    previous,
    next,
}: {
    previous: Record<string, unknown> | null;
    next: Record<string, unknown> | null;
}) {
    const keys = Array.from(
        new Set([...Object.keys(previous ?? {}), ...Object.keys(next ?? {})]),
    );
    const show = (v: unknown) =>
        v === null || v === undefined
            ? '—'
            : typeof v === 'object'
              ? JSON.stringify(v)
              : String(v as string | number | boolean);

    return (
        <table className="text-xs">
            <tbody>
                {keys.map((k) => (
                    <tr key={k}>
                        <td className="py-0.5 pr-4 text-muted-foreground">
                            {k}
                        </td>
                        <td className="py-0.5 pr-2 break-all text-ks-on-danger-subtle line-through decoration-1">
                            {previous && k in previous ? show(previous[k]) : ''}
                        </td>
                        <td className="py-0.5 break-all text-ks-on-success-subtle">
                            {show(next?.[k])}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
