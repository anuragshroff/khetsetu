// AD2 · Verification review
import { Head, router, useForm } from '@inertiajs/react';
import { Check, FileText, X } from 'lucide-react';
import { toast } from 'sonner';
import {
    Filters,
    Page,
    PageHeader,
    Panel,
    StatusPill,
    clean,
    dateTime,
    label,
    timeAgo,
} from '@/components/admin/ui';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Kind = 'farmer' | 'buyer' | 'organization' | 'transport';
type Item = {
    kind: Kind;
    id: string;
    name: string;
    detail: string;
    status: string;
    submitted_at: string | null;
    documents: number;
};
type Selected = {
    kind: Kind;
    id: string;
    name: string;
    status: string;
    submitted_at: string | null;
    facts: { label: string; value: string }[];
    bank: {
        holder: string | null;
        account: string | null;
        ifsc: string | null;
        upi: string | null;
        status: string;
        name_matches: boolean | null;
    } | null;
    documents: {
        id: string;
        type: string;
        status: string;
        file: string;
        notes: string | null;
        reviewed_by: string | null;
        reviewed_at: string | null;
    }[];
    history: { action: string; notes: string | null; at: string | null }[];
};

const kindLabel: Record<Kind, string> = {
    farmer: 'Farmer',
    buyer: 'Buyer',
    organization: 'Organisation',
    transport: 'Transporter',
};

export default function Verification({
    filters,
    counts,
    items,
    selected,
}: {
    filters: { status: string; type: Kind | null };
    counts: Record<Kind, number>;
    items: Item[];
    selected: Selected | null;
}) {
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const open = (i: Item) =>
        router.get(
            '/admin/verification',
            clean({ ...filters, kind: i.kind, id: i.id }),
            { preserveScroll: true, preserveState: true, replace: true },
        );

    return (
        <>
            <Head title="Verification review" />
            <Page>
                <PageHeader
                    title="Verification review"
                    description={`${total} account${total === 1 ? '' : 's'} waiting. Check identity, bank and documents before approving.`}
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Filters
                        param="type"
                        value={filters.type}
                        extra={{ status: filters.status }}
                        options={[
                            { value: null, label: 'All', count: total },
                            ...(Object.keys(kindLabel) as Kind[]).map((k) => ({
                                value: k,
                                label: kindLabel[k] + 's',
                                count: counts[k],
                            })),
                        ]}
                    />
                    <Filters
                        param="status"
                        value={filters.status}
                        extra={{ type: filters.type }}
                        options={[
                            { value: 'pending', label: 'Waiting' },
                            { value: 'approved', label: 'Approved' },
                            { value: 'rejected', label: 'Rejected' },
                        ]}
                    />
                </div>

                <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
                    <Panel className="h-fit">
                        <ul className="divide-y">
                            {items.length === 0 && (
                                <li className="p-10 text-center text-sm text-muted-foreground">
                                    {filters.status === 'pending'
                                        ? 'Nothing waiting. New sign-ups appear here.'
                                        : 'No accounts match this filter.'}
                                </li>
                            )}
                            {items.map((i) => {
                                const active =
                                    selected?.id === i.id &&
                                    selected?.kind === i.kind;
                                return (
                                    <li key={`${i.kind}-${i.id}`}>
                                        <button
                                            type="button"
                                            onClick={() => open(i)}
                                            className={cn(
                                                'flex w-full items-start justify-between gap-3 px-5 py-4 text-left text-sm hover:bg-ks-surface',
                                                active &&
                                                    'bg-ks-primary-subtle',
                                            )}
                                        >
                                            <span>
                                                <span className="block">
                                                    {i.name}
                                                </span>
                                                <span className="block text-muted-foreground">
                                                    {kindLabel[i.kind]}
                                                    {i.detail
                                                        ? ` · ${i.detail}`
                                                        : ''}
                                                </span>
                                            </span>
                                            <span className="shrink-0 text-right text-xs text-muted-foreground">
                                                {timeAgo(i.submitted_at)}
                                                <span className="mt-1 block">
                                                    {i.documents} doc
                                                    {i.documents === 1
                                                        ? ''
                                                        : 's'}
                                                </span>
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </Panel>

                    {selected ? (
                        <Review
                            key={`${selected.kind}-${selected.id}`}
                            s={selected}
                        />
                    ) : (
                        <Panel>
                            <p className="p-10 text-center text-sm text-muted-foreground">
                                Pick an account on the left to review it.
                            </p>
                        </Panel>
                    )}
                </div>
            </Page>
        </>
    );
}

function Review({ s }: { s: Selected }) {
    const form = useForm<{
        decision: 'approved' | 'rejected' | '';
        notes: string;
    }>({ decision: '', notes: '' });

    const decide = (decision: 'approved' | 'rejected') => {
        form.transform((d) => ({ ...d, decision }));
        form.post(`/admin/verification/${s.kind}/${s.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(
                    decision === 'approved'
                        ? `${s.name} approved`
                        : `${s.name} rejected`,
                );
                form.reset();
            },
        });
    };

    return (
        <Panel
            title={s.name}
            actions={
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    {kindLabel[s.kind]} · submitted {dateTime(s.submitted_at)}
                    <StatusPill status={s.status} />
                </div>
            }
        >
            <div className="grid gap-6 border-t p-5 lg:grid-cols-2">
                <dl className="grid h-fit grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
                    {s.facts.map((f) => (
                        <div key={f.label} className="contents">
                            <dt className="text-muted-foreground">{f.label}</dt>
                            <dd>{f.value}</dd>
                        </div>
                    ))}
                </dl>

                <div className="space-y-4">
                    {s.bank && (
                        <div className="rounded-lg border p-4 text-sm">
                            <div className="flex items-center justify-between">
                                <p className="font-medium">Payout account</p>
                                <StatusPill status={s.bank.status} />
                            </div>
                            <p className="mt-2">
                                {s.bank.holder ?? 'No account holder'} ·{' '}
                                {s.bank.account ?? 'no account'} ·{' '}
                                {s.bank.ifsc ?? 'no IFSC'}
                            </p>
                            {s.bank.upi && (
                                <p className="text-muted-foreground">
                                    UPI {s.bank.upi}
                                </p>
                            )}
                            {s.bank.name_matches !== null && (
                                <p
                                    className={cn(
                                        'mt-2',
                                        s.bank.name_matches
                                            ? 'text-ks-on-success-subtle'
                                            : 'text-ks-on-warning-subtle',
                                    )}
                                >
                                    {s.bank.name_matches
                                        ? '✓ Account holder matches the profile name'
                                        : '⚠ Account holder differs from the profile name'}
                                </p>
                            )}
                        </div>
                    )}

                    <div className="rounded-lg border p-4 text-sm">
                        <p className="font-medium">Documents</p>
                        {s.documents.length === 0 && (
                            <p className="mt-2 text-muted-foreground">
                                No documents uploaded.
                            </p>
                        )}
                        <ul className="mt-2 space-y-2">
                            {s.documents.map((d) => (
                                <li
                                    key={d.id}
                                    className="flex items-center justify-between gap-3"
                                >
                                    <span className="flex items-center gap-2">
                                        <FileText
                                            className="size-4 text-muted-foreground"
                                            strokeWidth={1.5}
                                        />
                                        {d.type.length <= 5
                                            ? d.type.toUpperCase()
                                            : label(d.type)}
                                        <span className="text-muted-foreground">
                                            {d.file}
                                        </span>
                                    </span>
                                    <StatusPill status={d.status} />
                                </li>
                            ))}
                        </ul>
                    </div>

                    {s.history.length > 0 && (
                        <div className="text-sm">
                            <p className="font-medium">Decisions</p>
                            <ul className="mt-2 space-y-1 text-muted-foreground">
                                {s.history.map((h, i) => (
                                    <li key={i}>
                                        {label(
                                            h.action.replace(
                                                'verification.',
                                                '',
                                            ),
                                        )}{' '}
                                        · {dateTime(h.at)}
                                        {h.notes ? ` · “${h.notes}”` : ''}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </div>

            <div className="space-y-3 border-t bg-ks-surface p-5">
                {s.status !== 'pending' && (
                    <p className="text-sm text-muted-foreground">
                        This account is {s.status}. You can change the decision
                        below.
                    </p>
                )}
                <label className="grid gap-1.5 text-sm">
                    <span>Note to the applicant (required to reject)</span>
                    <textarea
                        value={form.data.notes}
                        onChange={(e) => form.setData('notes', e.target.value)}
                        rows={2}
                        className="rounded-md border bg-background px-3 py-2"
                        placeholder="e.g. Bank proof is unreadable, please upload a clear photo of the passbook."
                    />
                    {form.errors.notes && (
                        <span className="text-xs text-destructive">
                            {form.errors.notes}
                        </span>
                    )}
                </label>
                <div className="flex justify-end gap-3">
                    {s.status !== 'rejected' && (
                        <Button
                            variant="outline"
                            className="bg-card"
                            disabled={form.processing}
                            onClick={() => decide('rejected')}
                        >
                            <X className="size-4" /> Reject
                        </Button>
                    )}
                    {s.status !== 'approved' && (
                        <Button
                            className="rounded-full px-5"
                            disabled={form.processing}
                            onClick={() => decide('approved')}
                        >
                            <Check className="size-4" /> Approve
                        </Button>
                    )}
                </div>
            </div>
        </Panel>
    );
}
