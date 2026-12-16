// Shared building blocks for the admin console (AD1–AD8).
import { Link, router } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export const fmt = (n: number) => n.toLocaleString('en-IN');

export const rupees = (n: number | null | undefined, digits = 0) =>
    n === null || n === undefined
        ? '—'
        : '₹' +
          n.toLocaleString('en-IN', {
              minimumFractionDigits: digits,
              maximumFractionDigits: digits || 2,
          });

export const label = (s: string | null | undefined) =>
    s ? s.replace(/[_.]/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : '—';

export function timeAgo(iso: string | null | undefined) {
    if (!iso) return '—';
    const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins} min ago`;
    const h = Math.round(mins / 60);
    return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
}

export function dateTime(iso: string | null | undefined) {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'Asia/Kolkata',
    });
}

export function date(iso: string | null | undefined) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
    });
}

const tones = {
    warning: 'bg-ks-warning-subtle text-ks-on-warning-subtle',
    success: 'bg-ks-success-subtle text-ks-on-success-subtle',
    danger: 'bg-ks-danger-subtle text-ks-on-danger-subtle',
    info: 'bg-ks-info-subtle text-ks-on-info-subtle',
    neutral: 'bg-ks-neutral-subtle text-foreground',
} as const;
export type Tone = keyof typeof tones;

const statusTones: Record<string, Tone> = {
    pending: 'warning',
    pending_confirmation: 'warning',
    open: 'warning',
    on_hold: 'warning',
    unverified: 'warning',
    running: 'info',
    investigating: 'info',
    confirmed: 'info',
    preparing: 'info',
    ready_for_pickup: 'info',
    picked_up: 'info',
    in_transit: 'info',
    processing: 'info',
    delivered: 'info',
    partially_delivered: 'info',
    approved: 'success',
    verified: 'success',
    active: 'success',
    resolved: 'success',
    completed: 'success',
    paid: 'success',
    rejected: 'danger',
    suspended: 'danger',
    disputed: 'danger',
    failed: 'danger',
    cancelled: 'neutral',
    inactive: 'neutral',
};

export function StatusPill({
    status,
    tone,
    children,
}: {
    status?: string | null;
    tone?: Tone;
    children?: ReactNode;
}) {
    const t = tone ?? statusTones[status ?? ''] ?? 'neutral';
    return (
        <span
            className={cn(
                'inline-flex rounded-full px-2.5 py-1 text-xs whitespace-nowrap',
                tones[t],
            )}
        >
            {children ?? label(status)}
        </span>
    );
}

export function PageHeader({
    title,
    description,
    actions,
}: {
    title: string;
    description?: ReactNode;
    actions?: ReactNode;
}) {
    return (
        <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
                <h1 className="font-heading text-5xl">{title}</h1>
                {description && (
                    <p className="mt-1 text-muted-foreground">{description}</p>
                )}
            </div>
            {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
        </div>
    );
}

export function Page({ children }: { children: ReactNode }) {
    return (
        <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8">
            {children}
        </div>
    );
}

export function Stat({
    label,
    value,
    note,
}: {
    label: string;
    value: string;
    note?: string;
}) {
    return (
        <div className="rounded-xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="num mt-2 font-heading text-4xl">{value}</p>
            {note && (
                <p className="mt-2 text-sm text-muted-foreground">{note}</p>
            )}
        </div>
    );
}

export function Panel({
    title,
    actions,
    children,
    className,
}: {
    title?: ReactNode;
    actions?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section
            className={cn(
                'overflow-hidden rounded-xl border bg-card',
                className,
            )}
        >
            {(title || actions) && (
                <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                    {title && (
                        <h2 className="font-heading text-2xl">{title}</h2>
                    )}
                    {actions}
                </div>
            )}
            {children}
        </section>
    );
}

export function Table({
    head,
    children,
    empty,
    colSpan,
}: {
    head: string[];
    children: ReactNode;
    empty?: ReactNode;
    colSpan?: number;
}) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead className="border-y bg-ks-surface text-muted-foreground">
                    <tr>
                        {head.map((h) => (
                            <th
                                key={h}
                                className="px-5 py-3 font-normal whitespace-nowrap"
                            >
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {children}
                    {empty && (
                        <tr>
                            <td
                                colSpan={colSpan ?? head.length}
                                className="px-5 py-10 text-center text-muted-foreground"
                            >
                                {empty}
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

/** Segmented filter: each option is a link that keeps the other query params. */
export function Filters<T extends string>({
    value,
    options,
    param,
    extra = {},
}: {
    value: T | null;
    options: { value: T | null; label: string; count?: number }[];
    param: string;
    extra?: Record<string, string | null | undefined>;
}) {
    return (
        <div className="flex flex-wrap gap-2">
            {options.map((o) => (
                <button
                    key={o.label}
                    type="button"
                    onClick={() =>
                        router.get(
                            window.location.pathname,
                            clean({ ...extra, [param]: o.value }),
                            {
                                preserveScroll: true,
                                preserveState: true,
                                replace: true,
                            },
                        )
                    }
                    className={cn(
                        'rounded-full border px-3.5 py-1.5 text-sm',
                        value === o.value
                            ? 'border-primary bg-ks-primary-subtle text-primary'
                            : 'bg-card text-muted-foreground hover:text-foreground',
                    )}
                >
                    {o.label}
                    {o.count !== undefined && (
                        <span className="num ml-1.5 opacity-70">
                            {fmt(o.count)}
                        </span>
                    )}
                </button>
            ))}
        </div>
    );
}

export function clean(
    params: Record<string, string | number | null | undefined>,
) {
    return Object.fromEntries(
        Object.entries(params).filter(
            ([, v]) => v !== null && v !== undefined && v !== '',
        ),
    ) as Record<string, string>;
}

export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
};

export function Pagination({ page }: { page: Paginated<unknown> }) {
    if (page.last_page <= 1) return null;
    return (
        <div className="flex items-center justify-between border-t px-5 py-3 text-sm text-muted-foreground">
            <span>
                {fmt(page.from ?? 0)}–{fmt(page.to ?? 0)} of {fmt(page.total)}
            </span>
            <div className="flex gap-2">
                {page.prev_page_url ? (
                    <Link
                        href={page.prev_page_url}
                        preserveScroll
                        className="rounded-md border px-3 py-1 hover:text-foreground"
                    >
                        Previous
                    </Link>
                ) : null}
                {page.next_page_url ? (
                    <Link
                        href={page.next_page_url}
                        preserveScroll
                        className="rounded-md border px-3 py-1 hover:text-foreground"
                    >
                        Next
                    </Link>
                ) : null}
            </div>
        </div>
    );
}

export function Field({
    label: text,
    error,
    children,
    hint,
}: {
    label: string;
    error?: string;
    children: ReactNode;
    hint?: string;
}) {
    return (
        <label className="grid gap-1.5 text-sm">
            <span>{text}</span>
            {children}
            {hint && !error && (
                <span className="text-xs text-muted-foreground">{hint}</span>
            )}
            {error && <span className="text-xs text-destructive">{error}</span>}
        </label>
    );
}

export const inputClass =
    'h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-50';

export function Empty({ children }: { children: ReactNode }) {
    return (
        <div className="p-10 text-center text-sm text-muted-foreground">
            {children}
        </div>
    );
}
