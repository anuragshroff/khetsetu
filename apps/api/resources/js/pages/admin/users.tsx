// AD3 · Users
import { Head, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
    Filters,
    Page,
    PageHeader,
    Panel,
    Pagination,
    Stat,
    StatusPill,
    Table,
    clean,
    date,
    fmt,
    inputClass,
    timeAgo,
} from '@/components/admin/ui';
import type { Paginated } from '@/components/admin/ui';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type User = {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    roles: string[];
    status: string;
    organisation: string | null;
    verification: string | null;
    last_active: string | null;
    joined_at: string | null;
    is_self: boolean;
};
type Filter = { q: string; role: string | null; status: string | null };

const roleLabel: Record<string, string> = {
    farmer: 'Farmer',
    buyer: 'Buyer',
    fpo_admin: 'FPO admin',
    logistics: 'Logistics',
    operations: 'Operations',
    admin: 'Admin',
};

const phone = (p: string | null) =>
    p ? p.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2') : null;

export default function Users({
    filters,
    users,
    totals,
}: {
    filters: Filter;
    users: Paginated<User>;
    totals: { all: number; suspended: number; roles: Record<string, number> };
}) {
    const [q, setQ] = useState(filters.q);
    const [suspending, setSuspending] = useState<User | null>(null);
    const [reason, setReason] = useState('');
    const [error, setError] = useState<string | null>(null);

    const search = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/users', clean({ ...filters, q }), {
            preserveState: true,
            replace: true,
        });
    };

    const post = (
        url: string,
        data: Record<string, unknown>,
        done: string,
        after?: () => void,
    ) =>
        router.post(url, data as never, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(done);
                after?.();
            },
            onError: (errs) => {
                const msg = Object.values(errs)[0];
                setError(msg ?? null);
                if (msg) toast.error(msg);
            },
        });

    return (
        <>
            <Head title="Users" />
            <Page>
                <PageHeader
                    title="Users"
                    description={`${fmt(totals.all)} accounts across farmers, buyers, FPOs, logistics and operations.`}
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Stat
                        label="Farmers"
                        value={fmt(totals.roles.farmer ?? 0)}
                    />
                    <Stat label="Buyers" value={fmt(totals.roles.buyer ?? 0)} />
                    <Stat
                        label="FPO, logistics & operations"
                        value={fmt(
                            (totals.roles.fpo_admin ?? 0) +
                                (totals.roles.logistics ?? 0) +
                                (totals.roles.operations ?? 0),
                        )}
                        note={`${fmt(totals.roles.admin ?? 0)} admins`}
                    />
                    <Stat
                        label="Suspended"
                        value={fmt(totals.suspended)}
                        note="Cannot sign in"
                    />
                </div>

                <Panel
                    actions={
                        <div className="flex w-full flex-wrap items-center justify-between gap-3">
                            <Filters
                                param="role"
                                value={filters.role}
                                extra={{ q: filters.q, status: filters.status }}
                                options={[
                                    { value: null, label: 'All roles' },
                                    ...Object.keys(roleLabel).map((r) => ({
                                        value: r,
                                        label: roleLabel[r],
                                        count: totals.roles[r],
                                    })),
                                ]}
                            />
                            <div className="flex flex-wrap items-center gap-3">
                                <Filters
                                    param="status"
                                    value={filters.status}
                                    extra={{ q: filters.q, role: filters.role }}
                                    options={[
                                        { value: null, label: 'Any status' },
                                        { value: 'active', label: 'Active' },
                                        {
                                            value: 'suspended',
                                            label: 'Suspended',
                                        },
                                    ]}
                                />
                                <form onSubmit={search} className="relative">
                                    <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                    <input
                                        value={q}
                                        onChange={(e) => setQ(e.target.value)}
                                        placeholder="Name, email or phone"
                                        className={inputClass + ' w-64 pl-9'}
                                        aria-label="Search users"
                                    />
                                </form>
                            </div>
                        </div>
                    }
                >
                    <Table
                        head={[
                            'Name',
                            'Contact',
                            'Roles',
                            'Organisation / village',
                            'Status',
                            'Joined',
                            '',
                        ]}
                        empty={
                            users.data.length === 0
                                ? 'No users match these filters.'
                                : undefined
                        }
                    >
                        {users.data.map((u) => (
                            <tr key={u.id} className="border-b last:border-0">
                                <td className="px-5 py-4">
                                    {u.name}
                                    {u.is_self && (
                                        <span className="ml-2 text-xs text-muted-foreground">
                                            (you)
                                        </span>
                                    )}
                                </td>
                                <td className="px-5 text-muted-foreground">
                                    <p>{u.email ?? '—'}</p>
                                    <p className="num">{phone(u.phone)}</p>
                                </td>
                                <td className="px-5">
                                    <div className="flex flex-wrap gap-1">
                                        {u.roles.length === 0 && (
                                            <span className="text-muted-foreground">
                                                —
                                            </span>
                                        )}
                                        {u.roles.map((r) => (
                                            <StatusPill
                                                key={r}
                                                tone={
                                                    r === 'admin'
                                                        ? 'info'
                                                        : 'neutral'
                                                }
                                            >
                                                {roleLabel[r] ?? r}
                                            </StatusPill>
                                        ))}
                                    </div>
                                </td>
                                <td className="px-5">
                                    <p>{u.organisation ?? '—'}</p>
                                    {u.verification && (
                                        <p className="text-xs text-muted-foreground">
                                            Verification: {u.verification}
                                        </p>
                                    )}
                                </td>
                                <td className="px-5">
                                    <StatusPill status={u.status} />
                                </td>
                                <td
                                    className="px-5 whitespace-nowrap text-muted-foreground"
                                    title={`Last active ${timeAgo(u.last_active)}`}
                                >
                                    {date(u.joined_at)}
                                </td>
                                <td className="px-5 text-right">
                                    {!u.is_self && (
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                >
                                                    Manage
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                {u.status === 'suspended' ? (
                                                    <DropdownMenuItem
                                                        onSelect={() =>
                                                            post(
                                                                `/admin/users/${u.id}/status`,
                                                                {
                                                                    status: 'active',
                                                                },
                                                                `${u.name} reactivated`,
                                                            )
                                                        }
                                                    >
                                                        Reactivate account
                                                    </DropdownMenuItem>
                                                ) : (
                                                    <DropdownMenuItem
                                                        className="text-destructive"
                                                        onSelect={() => {
                                                            setReason('');
                                                            setError(null);
                                                            setSuspending(u);
                                                        }}
                                                    >
                                                        Suspend account…
                                                    </DropdownMenuItem>
                                                )}
                                                {u.roles.includes('admin') ? (
                                                    <DropdownMenuItem
                                                        onSelect={() =>
                                                            post(
                                                                `/admin/users/${u.id}/admin`,
                                                                {
                                                                    admin: false,
                                                                },
                                                                `Admin access removed from ${u.name}`,
                                                            )
                                                        }
                                                    >
                                                        Remove admin access
                                                    </DropdownMenuItem>
                                                ) : (
                                                    <DropdownMenuItem
                                                        onSelect={() =>
                                                            post(
                                                                `/admin/users/${u.id}/admin`,
                                                                { admin: true },
                                                                `${u.name} is now an admin`,
                                                            )
                                                        }
                                                    >
                                                        Make admin
                                                    </DropdownMenuItem>
                                                )}
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </Table>
                    <Pagination page={users} />
                </Panel>
            </Page>

            <Dialog
                open={suspending !== null}
                onOpenChange={(o) => !o && setSuspending(null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Suspend {suspending?.name}?</DialogTitle>
                        <DialogDescription>
                            They will be signed out of the farmer app and web
                            portals and cannot sign in until reactivated. Open
                            orders are not cancelled.
                        </DialogDescription>
                    </DialogHeader>
                    <label className="grid gap-1.5 text-sm">
                        <span>Reason (kept in the audit log)</span>
                        <textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            rows={3}
                            className="rounded-md border bg-background px-3 py-2"
                        />
                        {error && (
                            <span className="text-xs text-destructive">
                                {error}
                            </span>
                        )}
                    </label>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setSuspending(null)}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() =>
                                suspending &&
                                post(
                                    `/admin/users/${suspending.id}/status`,
                                    { status: 'suspended', reason },
                                    `${suspending.name} suspended`,
                                    () => setSuspending(null),
                                )
                            }
                        >
                            Suspend
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
