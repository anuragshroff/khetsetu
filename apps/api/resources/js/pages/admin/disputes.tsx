// AD4 · Disputes
import { Head, router, useForm } from '@inertiajs/react';
import { toast } from 'sonner';
import {
    Field,
    Filters,
    Page,
    PageHeader,
    Panel,
    Stat,
    StatusPill,
    clean,
    dateTime,
    fmt,
    inputClass,
    label,
    rupees,
    timeAgo,
} from '@/components/admin/ui';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Row = {
    id: string;
    reference: string;
    order_number: string | null;
    buyer: string | null;
    farmer: string | null;
    crop: string | null;
    reason: string;
    amount_held: number;
    status: string;
    opened_at: string | null;
};
type Detail = {
    id: string;
    reference: string;
    reason: string;
    details: string | null;
    status: string;
    amount_held: number;
    opened_at: string | null;
    raised_by: string | null;
    assigned_to: string | null;
    resolution: string | null;
    resolved_by: string | null;
    resolved_at: string | null;
    order: {
        number: string;
        crop: string | null;
        grade: string | null;
        buyer: string | null;
        farmer: string | null;
        farmer_phone: string | null;
        total_kg: number;
        accepted_kg: number | null;
        rejected_kg: number | null;
        unit_price: number;
        gross_amount: number;
    } | null;
    payout: {
        status: string;
        gross: number;
        net: number;
        deductions: { label: string; amount: number | string }[];
    } | null;
    timeline: {
        to: string;
        note: string | null;
        by: string | null;
        at: string | null;
    }[];
};

const reasonLabel: Record<string, string> = {
    weight: 'Weight short',
    quality: 'Quality',
    late_delivery: 'Late delivery',
    non_payment: 'Non-payment',
    other: 'Other',
};

export default function Disputes({
    filters,
    counts,
    held_total,
    disputes,
    selected,
}: {
    filters: { status: string };
    counts: Record<string, number>;
    held_total: number;
    disputes: Row[];
    selected: Detail | null;
}) {
    const active = (counts.open ?? 0) + (counts.investigating ?? 0);

    return (
        <>
            <Head title="Disputes" />
            <Page>
                <PageHeader
                    title="Disputes"
                    description={`${active} open. The farmer's payout stays on hold until you decide.`}
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Stat
                        label="New"
                        value={fmt(counts.open ?? 0)}
                        note="Not yet picked up"
                    />
                    <Stat
                        label="Investigating"
                        value={fmt(counts.investigating ?? 0)}
                    />
                    <Stat
                        label="Payouts on hold"
                        value={rupees(held_total)}
                        note="Across open disputes"
                    />
                    <Stat
                        label="Closed"
                        value={fmt(
                            (counts.resolved ?? 0) + (counts.rejected ?? 0),
                        )}
                        note={`${fmt(counts.rejected ?? 0)} rejected`}
                    />
                </div>

                <Filters
                    param="status"
                    value={filters.status}
                    options={[
                        { value: 'active', label: 'Open', count: active },
                        {
                            value: 'resolved',
                            label: 'Resolved',
                            count: counts.resolved,
                        },
                        {
                            value: 'rejected',
                            label: 'Rejected',
                            count: counts.rejected,
                        },
                        { value: 'all', label: 'All' },
                    ]}
                />

                <div className="grid gap-6 xl:grid-cols-[400px_1fr]">
                    <Panel className="h-fit">
                        <ul className="divide-y">
                            {disputes.length === 0 && (
                                <li className="p-10 text-center text-sm text-muted-foreground">
                                    No disputes here.
                                </li>
                            )}
                            {disputes.map((d) => (
                                <li key={d.id}>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            router.get(
                                                '/admin/disputes',
                                                clean({
                                                    status: filters.status,
                                                    id: d.id,
                                                }),
                                                {
                                                    preserveScroll: true,
                                                    preserveState: true,
                                                    replace: true,
                                                },
                                            )
                                        }
                                        className={cn(
                                            'w-full px-5 py-4 text-left text-sm hover:bg-ks-surface',
                                            selected?.id === d.id &&
                                                'bg-ks-primary-subtle',
                                        )}
                                    >
                                        <span className="flex items-center justify-between gap-3">
                                            <span className="font-medium">
                                                {d.reference} ·{' '}
                                                {reasonLabel[d.reason] ??
                                                    label(d.reason)}
                                            </span>
                                            <StatusPill status={d.status} />
                                        </span>
                                        <span className="mt-1 block text-muted-foreground">
                                            {d.order_number} · {d.buyer} ←{' '}
                                            {d.farmer}
                                        </span>
                                        <span className="mt-1 flex justify-between text-muted-foreground">
                                            <span>
                                                {d.crop} ·{' '}
                                                {rupees(d.amount_held)} held
                                            </span>
                                            <span>{timeAgo(d.opened_at)}</span>
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </Panel>

                    {selected ? (
                        <DisputeDetail key={selected.id} d={selected} />
                    ) : (
                        <Panel>
                            <p className="p-10 text-center text-sm text-muted-foreground">
                                Pick a dispute to see the order and decide.
                            </p>
                        </Panel>
                    )}
                </div>
            </Page>
        </>
    );
}

function DisputeDetail({ d }: { d: Detail }) {
    const closed = d.status === 'resolved' || d.status === 'rejected';
    const form = useForm<{
        outcome: 'released' | 'adjusted' | 'rejected';
        resolution: string;
        farmer_amount: string;
    }>({
        outcome: 'released',
        resolution: '',
        farmer_amount: d.payout ? String(d.payout.net) : '',
    });
    const o = d.order;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(`/admin/disputes/${d.id}/resolve`, {
            preserveScroll: true,
            onSuccess: () => toast.success(`${d.reference} closed`),
        });
    };

    return (
        <Panel
            title={`${d.reference} · ${reasonLabel[d.reason] ?? label(d.reason)}`}
            actions={
                <div className="flex items-center gap-3">
                    <StatusPill status={d.status} />
                    {d.status === 'open' && (
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                                router.post(
                                    `/admin/disputes/${d.id}/assign`,
                                    {},
                                    {
                                        preserveScroll: true,
                                        onSuccess: () =>
                                            toast.success('Assigned to you'),
                                    },
                                )
                            }
                        >
                            Assign to me
                        </Button>
                    )}
                </div>
            }
        >
            <div className="grid gap-6 border-t p-5 lg:grid-cols-2">
                <div className="space-y-4 text-sm">
                    <div>
                        <p className="text-muted-foreground">
                            Raised by {d.raised_by ?? 'buyer'} ·{' '}
                            {dateTime(d.opened_at)}
                            {d.assigned_to
                                ? ` · handled by ${d.assigned_to}`
                                : ''}
                        </p>
                        <p className="mt-2 rounded-lg bg-ks-surface p-3">
                            {d.details || 'No details given.'}
                        </p>
                    </div>

                    {o && (
                        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
                            <dt className="text-muted-foreground">Order</dt>
                            <dd>{o.number}</dd>
                            <dt className="text-muted-foreground">Crop</dt>
                            <dd>
                                {o.crop}
                                {o.grade ? ` · grade ${o.grade}` : ''}
                            </dd>
                            <dt className="text-muted-foreground">Buyer</dt>
                            <dd>{o.buyer}</dd>
                            <dt className="text-muted-foreground">Farmer</dt>
                            <dd>
                                {o.farmer}{' '}
                                {o.farmer_phone && (
                                    <span className="num text-muted-foreground">
                                        · {o.farmer_phone}
                                    </span>
                                )}
                            </dd>
                            <dt className="text-muted-foreground">Quantity</dt>
                            <dd className="num">
                                {fmt(o.total_kg)} kg agreed
                                {o.accepted_kg !== null
                                    ? ` · ${fmt(o.accepted_kg)} kg accepted`
                                    : ''}
                                {o.rejected_kg
                                    ? ` · ${fmt(o.rejected_kg)} kg rejected`
                                    : ''}
                            </dd>
                            <dt className="text-muted-foreground">Price</dt>
                            <dd className="num">
                                {rupees(o.unit_price, 2)}/kg ·{' '}
                                {rupees(o.gross_amount)} gross
                            </dd>
                        </dl>
                    )}

                    {d.payout && (
                        <div className="rounded-lg border p-4">
                            <div className="flex items-center justify-between">
                                <p className="font-medium">Farmer payout</p>
                                <StatusPill status={d.payout.status} />
                            </div>
                            <ul className="num mt-2 space-y-1">
                                <li className="flex justify-between">
                                    <span>Gross</span>
                                    <span>{rupees(d.payout.gross, 2)}</span>
                                </li>
                                {d.payout.deductions.map((x, i) => (
                                    <li
                                        key={i}
                                        className="flex justify-between text-muted-foreground"
                                    >
                                        <span>{x.label}</span>
                                        <span>
                                            − {rupees(Number(x.amount), 2)}
                                        </span>
                                    </li>
                                ))}
                                <li className="flex justify-between border-t pt-1 font-medium">
                                    <span>Net to farmer</span>
                                    <span>{rupees(d.payout.net, 2)}</span>
                                </li>
                            </ul>
                        </div>
                    )}
                </div>

                <div className="text-sm">
                    <p className="font-medium">Order timeline</p>
                    <ol className="mt-3 space-y-3 border-l pl-4">
                        {d.timeline.length === 0 && (
                            <li className="text-muted-foreground">
                                No status changes recorded.
                            </li>
                        )}
                        {d.timeline.map((t, i) => (
                            <li key={i}>
                                <p>{label(t.to)}</p>
                                <p className="text-muted-foreground">
                                    {dateTime(t.at)}
                                    {t.by ? ` · ${t.by}` : ''}
                                </p>
                                {t.note && (
                                    <p className="text-muted-foreground">
                                        {t.note}
                                    </p>
                                )}
                            </li>
                        ))}
                    </ol>
                </div>
            </div>

            {closed ? (
                <div className="border-t bg-ks-surface p-5 text-sm">
                    <p className="font-medium">
                        {d.status === 'rejected' ? 'Rejected' : 'Resolved'} by{' '}
                        {d.resolved_by ?? 'admin'} · {dateTime(d.resolved_at)}
                    </p>
                    <p className="mt-1">{d.resolution}</p>
                </div>
            ) : (
                <form
                    onSubmit={submit}
                    className="space-y-4 border-t bg-ks-surface p-5"
                >
                    <p className="font-medium">Decision</p>
                    <div className="grid gap-2 sm:grid-cols-3">
                        {(
                            [
                                [
                                    'released',
                                    'Pay the farmer in full',
                                    'The claim does not hold. The payout goes to the next batch.',
                                ],
                                [
                                    'adjusted',
                                    'Pay a reduced amount',
                                    'Part of the claim holds. The farmer sees the cut on their receipt.',
                                ],
                                [
                                    'rejected',
                                    'Reject the dispute',
                                    'Not a valid dispute. The payout is released unchanged.',
                                ],
                            ] as const
                        ).map(([value, title, help]) => (
                            <label
                                key={value}
                                className={cn(
                                    'cursor-pointer rounded-lg border bg-card p-3 text-sm',
                                    form.data.outcome === value &&
                                        'border-primary ring-1 ring-primary',
                                    value === 'adjusted' &&
                                        !d.payout &&
                                        'pointer-events-none opacity-50',
                                )}
                            >
                                <input
                                    type="radio"
                                    name="outcome"
                                    value={value}
                                    className="sr-only"
                                    checked={form.data.outcome === value}
                                    onChange={() =>
                                        form.setData('outcome', value)
                                    }
                                    disabled={value === 'adjusted' && !d.payout}
                                />
                                <span className="block font-medium">
                                    {title}
                                </span>
                                <span className="mt-1 block text-muted-foreground">
                                    {help}
                                </span>
                            </label>
                        ))}
                    </div>
                    {form.data.outcome === 'adjusted' && d.payout && (
                        <Field
                            label="Pay the farmer (₹)"
                            error={form.errors.farmer_amount}
                            hint={`Currently ${rupees(d.payout.net, 2)}`}
                        >
                            <input
                                type="number"
                                step="0.01"
                                min={0}
                                max={d.payout.net}
                                value={form.data.farmer_amount}
                                onChange={(e) =>
                                    form.setData(
                                        'farmer_amount',
                                        e.target.value,
                                    )
                                }
                                className={inputClass + ' max-w-xs'}
                            />
                        </Field>
                    )}
                    <Field
                        label="What was decided and why"
                        error={form.errors.resolution ?? form.errors.outcome}
                    >
                        <textarea
                            value={form.data.resolution}
                            onChange={(e) =>
                                form.setData('resolution', e.target.value)
                            }
                            rows={3}
                            className="rounded-md border bg-background px-3 py-2"
                            placeholder="e.g. Hub weighbridge slip shows 1,180 kg loaded; 20 kg loss in transit is within tolerance."
                        />
                    </Field>
                    <div className="flex justify-end">
                        <Button
                            type="submit"
                            className="rounded-full px-5"
                            disabled={form.processing}
                        >
                            Close dispute
                        </Button>
                    </div>
                </form>
            )}
        </Panel>
    );
}
