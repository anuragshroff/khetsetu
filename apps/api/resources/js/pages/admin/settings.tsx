// AD5 · Settings
import { Head, useForm } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import {
    Field,
    Page,
    PageHeader,
    Panel,
    StatusPill,
    inputClass,
} from '@/components/admin/ui';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Weights = { q: number; d: number; t: number; p: number; r: number };
type Settings = {
    weights: Weights;
    default_radius_km: number;
    recommendation_ttl_hours: number;
    auto_approve_farmers: boolean;
    default_allocation_method: string;
    payout_target_hours: number;
};

const weightLabels: [keyof Weights, string, string][] = [
    ['q', 'Quantity fit', 'How much of the requirement the farmer can supply'],
    ['d', 'Distance', 'Closer to the delivery point scores higher'],
    ['t', 'Timing', 'Ready close to the delivery date'],
    ['p', 'Price', 'Asking price within the buyer’s maximum'],
    ['r', 'Reliability', 'Past fulfilment record'],
];

export default function AdminSettings({
    settings,
    in_use,
    environment,
}: {
    settings: Settings;
    in_use: string[];
    environment: {
        otp_log_only: boolean;
        otp_ttl_seconds: number;
        payouts_driver: string;
    };
}) {
    const toPct = (w: Weights) =>
        Object.fromEntries(
            Object.entries(w).map(([k, v]) => [k, Math.round(Number(v) * 100)]),
        ) as Record<keyof Weights, number>;
    const form = useForm({ ...settings, weights: toPct(settings.weights) });
    const sum = Object.values(form.data.weights).reduce(
        (a, b) => a + (Number(b) || 0),
        0,
    );

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((d) => ({
            ...d,
            weights: Object.fromEntries(
                Object.entries(d.weights).map(([k, v]) => [
                    k,
                    (Number(v) || 0) / 100,
                ]),
            ),
        }));
        form.put('/admin/settings', {
            preserveScroll: true,
            onSuccess: () => toast.success('Settings saved'),
        });
    };

    const notUsed = (key: string) =>
        in_use.includes(key) ? null : (
            <StatusPill tone="neutral">
                Saved, not used by the app yet
            </StatusPill>
        );

    return (
        <>
            <Head title="Settings" />
            <Page>
                <form onSubmit={submit} className="space-y-6">
                    <PageHeader
                        title="Settings"
                        description="Platform rules for matching, verification, logistics and payouts. Every change is written to the audit log."
                        actions={
                            <Button
                                type="submit"
                                size="lg"
                                className="h-11 rounded-full px-5"
                                disabled={form.processing || !form.isDirty}
                            >
                                Save changes
                            </Button>
                        }
                    />

                    <Section
                        title="Match scoring"
                        description="How offers are ranked for a buyer requirement (PRD §14.4). Each factor is scored 0–100, then weighted."
                        badge={notUsed('matching.weights')}
                    >
                        <div className="space-y-4">
                            {weightLabels.map(([k, name, help]) => (
                                <div
                                    key={k}
                                    className="grid items-center gap-3 sm:grid-cols-[200px_1fr_90px]"
                                >
                                    <div className="text-sm">
                                        <p>{name}</p>
                                        <p className="text-muted-foreground">
                                            {help}
                                        </p>
                                    </div>
                                    <input
                                        type="range"
                                        min={0}
                                        max={100}
                                        step={5}
                                        value={form.data.weights[k]}
                                        onChange={(e) =>
                                            form.setData('weights', {
                                                ...form.data.weights,
                                                [k]: Number(e.target.value),
                                            })
                                        }
                                        className="accent-primary"
                                        aria-label={`${name} weight`}
                                    />
                                    <div className="relative">
                                        <input
                                            type="number"
                                            min={0}
                                            max={100}
                                            value={form.data.weights[k]}
                                            onChange={(e) =>
                                                form.setData('weights', {
                                                    ...form.data.weights,
                                                    [k]: Number(e.target.value),
                                                })
                                            }
                                            className={
                                                inputClass +
                                                ' num pr-7 text-right'
                                            }
                                            aria-label={`${name} weight percent`}
                                        />
                                        <span className="absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">
                                            %
                                        </span>
                                    </div>
                                </div>
                            ))}
                            <p
                                className={cn(
                                    'text-sm',
                                    sum === 100
                                        ? 'text-muted-foreground'
                                        : 'text-destructive',
                                )}
                            >
                                Total {sum}%
                                {sum !== 100 &&
                                    ' — the weights must add up to 100%.'}
                            </p>
                            {form.errors.weights && (
                                <p className="text-sm text-destructive">
                                    {form.errors.weights}
                                </p>
                            )}
                        </div>
                    </Section>

                    <Section
                        title="Matching"
                        description="Defaults for new buyer requirements and the offers sent to farmers."
                    >
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Field
                                    label="Offer stays open for (hours)"
                                    error={form.errors.recommendation_ttl_hours}
                                    hint="After this a farmer can no longer accept."
                                >
                                    <input
                                        type="number"
                                        min={1}
                                        max={168}
                                        value={
                                            form.data.recommendation_ttl_hours
                                        }
                                        onChange={(e) =>
                                            form.setData(
                                                'recommendation_ttl_hours',
                                                Number(e.target.value),
                                            )
                                        }
                                        className={inputClass}
                                    />
                                </Field>
                                {notUsed('matching.recommendation_ttl_hours')}
                            </div>
                            <div className="space-y-2">
                                <Field
                                    label="Default search radius (km)"
                                    error={form.errors.default_radius_km}
                                >
                                    <input
                                        type="number"
                                        min={5}
                                        max={500}
                                        value={form.data.default_radius_km}
                                        onChange={(e) =>
                                            form.setData(
                                                'default_radius_km',
                                                Number(e.target.value),
                                            )
                                        }
                                        className={inputClass}
                                    />
                                </Field>
                                {notUsed('matching.default_radius_km')}
                            </div>
                        </div>
                    </Section>

                    <Section title="Verification">
                        <label className="flex items-start gap-3 text-sm">
                            <input
                                type="checkbox"
                                checked={form.data.auto_approve_farmers}
                                onChange={(e) =>
                                    form.setData(
                                        'auto_approve_farmers',
                                        e.target.checked,
                                    )
                                }
                                className="mt-1 size-4 accent-primary"
                            />
                            <span>
                                <span className="block">
                                    Auto-approve farmers
                                </span>
                                <span className="block text-muted-foreground">
                                    Approve a farmer without manual review when
                                    the bank account holder matches their
                                    profile name.
                                </span>
                                <span className="mt-2 block">
                                    {notUsed(
                                        'verification.auto_approve_farmers',
                                    )}
                                </span>
                            </span>
                        </label>
                    </Section>

                    <Section title="Logistics and payouts">
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Field
                                    label="Shared truck cost split"
                                    error={
                                        form.errors.default_allocation_method
                                    }
                                >
                                    <select
                                        value={
                                            form.data.default_allocation_method
                                        }
                                        onChange={(e) =>
                                            form.setData(
                                                'default_allocation_method',
                                                e.target.value,
                                            )
                                        }
                                        className={inputClass}
                                    >
                                        <option value="weight">
                                            By weight loaded
                                        </option>
                                        <option value="volume">
                                            By volume
                                        </option>
                                        <option value="fixed">
                                            Fixed share
                                        </option>
                                        <option value="negotiated">
                                            Negotiated
                                        </option>
                                    </select>
                                </Field>
                                {notUsed('logistics.default_allocation_method')}
                            </div>
                            <div className="space-y-2">
                                <Field
                                    label="Pay farmers within (hours of delivery)"
                                    error={form.errors.payout_target_hours}
                                    hint="Shown to farmers and buyers, and used for the on-time payout rate."
                                >
                                    <input
                                        type="number"
                                        min={1}
                                        max={168}
                                        value={form.data.payout_target_hours}
                                        onChange={(e) =>
                                            form.setData(
                                                'payout_target_hours',
                                                Number(e.target.value),
                                            )
                                        }
                                        className={inputClass}
                                    />
                                </Field>
                                {notUsed('payouts.target_hours_after_delivery')}
                            </div>
                        </div>
                    </Section>
                </form>

                <Panel title="Environment">
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 border-t p-5 text-sm">
                        <dt className="text-muted-foreground">OTP delivery</dt>
                        <dd>
                            {environment.otp_log_only
                                ? 'Written to the server log (no SMS provider yet)'
                                : 'SMS'}
                        </dd>
                        <dt className="text-muted-foreground">OTP valid for</dt>
                        <dd>
                            {Math.round(environment.otp_ttl_seconds / 60)}{' '}
                            minutes
                        </dd>
                        <dt className="text-muted-foreground">Payout rail</dt>
                        <dd>
                            {environment.payouts_driver === 'simulated' ? (
                                <StatusPill tone="warning">
                                    Simulated — no real money moves
                                </StatusPill>
                            ) : (
                                environment.payouts_driver
                            )}
                        </dd>
                    </dl>
                    <p className="border-t px-5 py-3 text-xs text-muted-foreground">
                        Set in the server’s .env file, not here.
                    </p>
                </Panel>
            </Page>
        </>
    );
}

function Section({
    title,
    description,
    badge,
    children,
}: {
    title: string;
    description?: string;
    badge?: ReactNode;
    children: ReactNode;
}) {
    return (
        <Panel title={title} actions={badge}>
            <div className="space-y-4 border-t p-5">
                {description && (
                    <p className="text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
                {children}
            </div>
        </Panel>
    );
}
