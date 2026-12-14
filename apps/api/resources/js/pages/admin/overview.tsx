// AD1 · Admin overview
import { Head, Link } from '@inertiajs/react';
import { FileText, Scale, IndianRupee } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Stats = {
    farmers: number;
    villages: number;
    new_this_week: number;
    new_farmers: number;
    new_buyers: number;
    awaiting_verification: number;
    open_disputes: number;
};
type QueueItem = {
    id: string;
    name: string;
    detail: string;
    type: string;
    submitted_at: string | null;
    status: string;
};
type Activity = {
    id: string;
    action: string;
    entity_type: string;
    created_at: string;
};

const statusTone: Record<string, string> = {
    pending: 'bg-ks-warning-subtle text-ks-on-warning-subtle',
    approved: 'bg-ks-success-subtle text-ks-on-success-subtle',
    rejected: 'bg-ks-danger-subtle text-ks-on-danger-subtle',
    ready: 'bg-ks-info-subtle text-ks-on-info-subtle',
};

const fmt = (n: number) => n.toLocaleString('en-IN');

function timeAgo(iso: string | null) {
    if (!iso) return '—';
    const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (mins < 60) return `${mins} min ago`;
    const h = Math.round(mins / 60);
    return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
}

function Stat({ label, value, note, up }: { label: string; value: string; note: string; up?: boolean }) {
    return (
        <div className="rounded-xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="num mt-2 font-heading text-4xl">{value}</p>
            <p className={cn('mt-2 text-sm', up ? 'text-primary' : 'text-muted-foreground')}>
                {up ? '▲ ' : ''}
                {note}
            </p>
        </div>
    );
}

const activityIcon = (action: string) =>
    action.includes('payout') ? IndianRupee : action.includes('dispute') ? Scale : FileText;

export default function AdminOverview({
    stats,
    queue,
    activity,
}: {
    stats: Stats;
    queue: QueueItem[];
    activity: Activity[];
}) {
    return (
        <>
            <Head title="Admin overview" />
            <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="font-heading text-5xl">Admin overview</h1>
                        <p className="mt-1 text-muted-foreground">
                            {fmt(stats.farmers)} farmers registered.{' '}
                            {fmt(stats.awaiting_verification)} accounts are waiting for verification.
                        </p>
                    </div>
                    <div className="flex gap-3">
                        <Button variant="outline" size="lg" className="h-11 bg-card">
                            Invite admin
                        </Button>
                        <Button size="lg" className="h-11 rounded-full px-5" asChild>
                            <Link href="/admin/verification">Review next in queue</Link>
                        </Button>
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Stat label="Farmers" value={fmt(stats.farmers)} note={`Across ${fmt(stats.villages)} villages`} />
                    <Stat
                        label="New this week"
                        value={fmt(stats.new_this_week)}
                        note={`${fmt(stats.new_farmers)} farmers · ${fmt(stats.new_buyers)} buyers`}
                        up
                    />
                    <Stat label="Waiting for verification" value={fmt(stats.awaiting_verification)} note="Farmers and buyers" />
                    <Stat label="Open disputes" value={fmt(stats.open_disputes)} note="Needs an admin decision" />
                </div>

                <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
                    <div className="overflow-hidden rounded-xl border bg-card">
                        <div className="flex items-center justify-between p-5">
                            <h2 className="font-heading text-2xl">Verification queue</h2>
                            <Link href="/admin/verification" className="text-sm text-primary">
                                View all
                            </Link>
                        </div>
                        <table className="w-full text-left text-sm">
                            <thead className="border-y bg-ks-surface text-muted-foreground">
                                <tr>
                                    {['Account', 'Type', 'Submitted', 'Status'].map((h) => (
                                        <th key={h} className="px-5 py-3 font-normal">
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {queue.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="px-5 py-10 text-center text-muted-foreground">
                                            Nothing waiting. New sign-ups appear here.
                                        </td>
                                    </tr>
                                )}
                                {queue.map((q) => (
                                    <tr key={q.id} className="border-b last:border-0">
                                        <td className="px-5 py-4">
                                            <p>{q.name}</p>
                                            <p className="text-muted-foreground">{q.detail}</p>
                                        </td>
                                        <td className="px-5">{q.type}</td>
                                        <td className="px-5">{timeAgo(q.submitted_at)}</td>
                                        <td className="px-5">
                                            <span
                                                className={cn(
                                                    'rounded-full px-2.5 py-1 text-xs capitalize',
                                                    statusTone[q.status] ?? 'bg-ks-neutral-subtle',
                                                )}
                                            >
                                                {q.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="h-fit space-y-5 rounded-xl border bg-card p-5">
                        <h2 className="font-heading text-2xl">Recent activity</h2>
                        {activity.length === 0 && (
                            <p className="text-sm text-muted-foreground">
                                Audited actions (agreements, payouts, disputes) appear here.
                            </p>
                        )}
                        {activity.map((a) => {
                            const Icon = activityIcon(a.action);
                            return (
                                <div key={a.id} className="flex gap-3">
                                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-ks-info-subtle text-ks-on-info-subtle">
                                        <Icon className="size-5" strokeWidth={1.5} />
                                    </span>
                                    <div className="text-sm">
                                        <p>{a.action}</p>
                                        <p className="text-muted-foreground">
                                            {a.entity_type} · {timeAgo(a.created_at)}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                        <div className="rounded-lg bg-ks-success-subtle p-4 text-sm">
                            <p className="text-ks-on-success-subtle">Auto-approval for farmers</p>
                            <p className="mt-1">
                                Farmers whose bank name matches their profile can be approved
                                automatically. Configure in Settings.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
