// AD7 · Market price sources
import { Head, router, useForm } from "@inertiajs/react";
import { AlertTriangle, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
    Field,
    Filters,
    Page,
    PageHeader,
    Panel,
    StatusPill,
    Table,
    date,
    dateTime,
    fmt,
    inputClass,
    label,
    rupees,
    timeAgo,
} from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

type Source = {
    id: string;
    name: string;
    source_type: string;
    source_url: string | null;
    update_frequency: string | null;
    active: boolean;
    last_synced_at: string | null;
    last_error: string | null;
    records: number;
    latest_observed_at: string | null;
};
type Import = {
    id: string;
    source: string | null;
    status: string;
    rows_total: number;
    rows_imported: number;
    rows_failed: number;
    started_at: string | null;
    finished_at: string | null;
};
type Price = {
    id: string;
    crop: string | null;
    market: string | null;
    district: string | null;
    source: string | null;
    min: number | null;
    max: number | null;
    modal: number | null;
    unit: string;
    quality_status: string;
    observed_at: string | null;
};
type Option = { id: string; name: string };

const typeLabel: Record<string, string> = {
    agmarknet: "AGMARKNET",
    enam: "eNAM",
    official_publication: "Official publication",
    operator: "Operator",
    manual: "Manual entry",
};

/** A daily source with nothing observed for 2+ days is stale. */
const stale = (s: Source) =>
    s.active &&
    s.update_frequency === "daily" &&
    (!s.latest_observed_at ||
        Date.now() - new Date(s.latest_observed_at).getTime() > 2 * 86400000);

export default function PriceSources({
    sources,
    imports,
    prices,
    crops,
    markets,
    types,
    filters,
}: {
    sources: Source[];
    imports: Import[];
    prices: Price[];
    crops: Option[];
    markets: Option[];
    types: string[];
    filters: { quality: string | null };
}) {
    const [editing, setEditing] = useState<Source | "new" | null>(null);
    const [entering, setEntering] = useState(false);
    const [syncing, setSyncing] = useState<string | null>(null);
    const staleCount = sources.filter(stale).length;

    return (
        <>
            <Head title="Market price sources" />
            <Page>
                <PageHeader
                    title="Market price sources"
                    description="Mandi prices behind every “more than selling at …” comparison farmers see. Rejected prices are left out of those estimates."
                    actions={
                        <>
                            <Button
                                variant="outline"
                                size="lg"
                                className="h-11 bg-card"
                                onClick={() => setEntering(true)}
                            >
                                Enter a price
                            </Button>
                            <Button
                                size="lg"
                                className="h-11 rounded-full px-5"
                                onClick={() => setEditing("new")}
                            >
                                <Plus className="size-4" /> Add source
                            </Button>
                        </>
                    }
                />

                {staleCount > 0 && (
                    <div className="flex items-start gap-3 rounded-xl bg-ks-warning-subtle p-4 text-sm text-ks-on-warning-subtle">
                        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                        <p>
                            {staleCount} daily source
                            {staleCount === 1 ? " has" : "s have"} no prices
                            from the last 2 days. Farmers may be shown old mandi
                            rates. There is no automatic AGMARKNET fetch yet, so
                            enter today’s rates by hand or run an import.
                        </p>
                    </div>
                )}

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {sources.map((s) => (
                        <div
                            key={s.id}
                            className="flex flex-col rounded-xl border bg-card p-5"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="font-heading text-2xl">
                                        {s.name}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        {typeLabel[s.source_type] ??
                                            label(s.source_type)}{" "}
                                        ·{" "}
                                        {s.update_frequency
                                            ? label(s.update_frequency)
                                            : "No schedule"}
                                    </p>
                                </div>
                                {stale(s) ? (
                                    <StatusPill tone="warning">
                                        Stale
                                    </StatusPill>
                                ) : (
                                    <StatusPill
                                        status={
                                            s.active ? "active" : "inactive"
                                        }
                                    />
                                )}
                            </div>
                            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                                <div>
                                    <dt className="text-muted-foreground">
                                        Prices stored
                                    </dt>
                                    <dd className="num">{fmt(s.records)}</dd>
                                </div>
                                <div>
                                    <dt className="text-muted-foreground">
                                        Latest price
                                    </dt>
                                    <dd>
                                        {s.latest_observed_at
                                            ? date(s.latest_observed_at)
                                            : "—"}
                                    </dd>
                                </div>
                                <div className="col-span-2">
                                    <dt className="text-muted-foreground">
                                        Last synced
                                    </dt>
                                    <dd>
                                        {s.last_synced_at
                                            ? `${dateTime(s.last_synced_at)} (${timeAgo(s.last_synced_at)})`
                                            : "Never"}
                                    </dd>
                                </div>
                            </dl>
                            {s.last_error && (
                                <p className="mt-3 rounded-md bg-ks-danger-subtle p-2 text-xs text-ks-on-danger-subtle">
                                    {s.last_error}
                                </p>
                            )}
                            <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                                {s.source_url ? (
                                    <a
                                        href={s.source_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="truncate text-sm text-primary"
                                    >
                                        {s.source_url.replace(
                                            /^https?:\/\//,
                                            "",
                                        )}
                                    </a>
                                ) : (
                                    <span />
                                )}
                                <div className="flex shrink-0 gap-1">
                                    {s.source_type === "agmarknet" && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            disabled={syncing === s.id}
                                            onClick={() => {
                                                setSyncing(s.id);
                                                router.post(
                                                    `/admin/price-sources/${s.id}/sync`,
                                                    {},
                                                    {
                                                        preserveScroll: true,
                                                        onSuccess: () =>
                                                            toast.success(
                                                                `${s.name} synced`,
                                                            ),
                                                        onError: (e) =>
                                                            toast.error(
                                                                e.sync ??
                                                                    "Sync failed",
                                                            ),
                                                        onFinish: () =>
                                                            setSyncing(null),
                                                    },
                                                );
                                            }}
                                        >
                                            {syncing === s.id
                                                ? "Syncing…"
                                                : "Sync now"}
                                        </Button>
                                    )}
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                            router.patch(
                                                `/admin/price-sources/${s.id}`,
                                                { active: !s.active },
                                                {
                                                    preserveScroll: true,
                                                    onSuccess: () =>
                                                        toast.success(
                                                            `${s.name} ${s.active ? "paused" : "turned on"}`,
                                                        ),
                                                },
                                            )
                                        }
                                    >
                                        {s.active ? "Pause" : "Turn on"}
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setEditing(s)}
                                    >
                                        Edit
                                    </Button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <Panel
                    title="Recent prices"
                    actions={
                        <Filters
                            param="quality"
                            value={filters.quality}
                            options={[
                                { value: null, label: "All" },
                                { value: "unverified", label: "To check" },
                                { value: "verified", label: "Verified" },
                                { value: "rejected", label: "Rejected" },
                            ]}
                        />
                    }
                >
                    <Table
                        head={[
                            "Date",
                            "Crop",
                            "Mandi",
                            "Source",
                            "Min – max (₹/q)",
                            "Modal (₹/q)",
                            "Check",
                            "",
                        ]}
                        empty={
                            prices.length === 0
                                ? "No prices match this filter."
                                : undefined
                        }
                    >
                        {prices.map((p) => (
                            <tr key={p.id} className="border-b last:border-0">
                                <td className="px-5 py-3 whitespace-nowrap">
                                    {date(p.observed_at)}
                                </td>
                                <td className="px-5">{p.crop}</td>
                                <td className="px-5">
                                    {p.market}
                                    {p.district && (
                                        <span className="text-muted-foreground">
                                            {" "}
                                            · {p.district}
                                        </span>
                                    )}
                                </td>
                                <td className="px-5 text-muted-foreground">
                                    {p.source}
                                </td>
                                <td className="num px-5 text-muted-foreground">
                                    {p.min !== null || p.max !== null
                                        ? `${rupees(p.min)} – ${rupees(p.max)}`
                                        : "—"}
                                </td>
                                <td className="num px-5 font-medium">
                                    {rupees(p.modal)}
                                    {p.unit !== "quintal" && (
                                        <span className="text-muted-foreground">
                                            /{p.unit}
                                        </span>
                                    )}
                                </td>
                                <td className="px-5">
                                    <StatusPill status={p.quality_status} />
                                </td>
                                <td className="px-5 text-right whitespace-nowrap">
                                    {p.quality_status !== "verified" && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                review(p, "verified")
                                            }
                                        >
                                            Verify
                                        </Button>
                                    )}
                                    {p.quality_status !== "rejected" && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-destructive"
                                            onClick={() =>
                                                review(p, "rejected")
                                            }
                                        >
                                            Reject
                                        </Button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </Table>
                </Panel>

                <Panel title="Imports">
                    <Table
                        head={[
                            "Started",
                            "Source",
                            "Status",
                            "Rows",
                            "Imported",
                            "Failed",
                            "Finished",
                        ]}
                        empty={
                            imports.length === 0
                                ? "No imports have run yet."
                                : undefined
                        }
                    >
                        {imports.map((i) => (
                            <tr key={i.id} className="border-b last:border-0">
                                <td className="px-5 py-3">
                                    {dateTime(i.started_at)}
                                </td>
                                <td className="px-5">{i.source}</td>
                                <td className="px-5">
                                    <StatusPill status={i.status} />
                                </td>
                                <td className="num px-5">
                                    {fmt(i.rows_total)}
                                </td>
                                <td className="num px-5">
                                    {fmt(i.rows_imported)}
                                </td>
                                <td className="num px-5">
                                    {fmt(i.rows_failed)}
                                </td>
                                <td className="px-5">
                                    {dateTime(i.finished_at)}
                                </td>
                            </tr>
                        ))}
                    </Table>
                </Panel>
            </Page>

            <Dialog
                open={editing !== null}
                onOpenChange={(o) => !o && setEditing(null)}
            >
                <DialogContent>
                    {editing !== null && (
                        <SourceForm
                            key={editing === "new" ? "new" : editing.id}
                            source={editing === "new" ? null : editing}
                            types={types}
                            onDone={() => setEditing(null)}
                        />
                    )}
                </DialogContent>
            </Dialog>

            <Dialog open={entering} onOpenChange={setEntering}>
                <DialogContent>
                    {entering && (
                        <PriceForm
                            sources={sources.filter((s) => s.active)}
                            crops={crops}
                            markets={markets}
                            onDone={() => setEntering(false)}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

function review(p: Price, quality_status: "verified" | "rejected") {
    router.patch(
        `/admin/price-sources/prices/${p.id}`,
        { quality_status },
        {
            preserveScroll: true,
            onSuccess: () =>
                toast.success(`${p.crop} at ${p.market} ${quality_status}`),
        },
    );
}

function SourceForm({
    source,
    types,
    onDone,
}: {
    source: Source | null;
    types: string[];
    onDone: () => void;
}) {
    const form = useForm({
        name: source?.name ?? "",
        source_type: source?.source_type ?? "manual",
        source_url: source?.source_url ?? "",
        update_frequency: source?.update_frequency ?? "manual",
        active: source?.active ?? true,
    });
    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const opts = {
            preserveScroll: true,
            onSuccess: () => (
                toast.success(`${form.data.name} saved`),
                onDone()
            ),
        };
        if (source) form.patch(`/admin/price-sources/${source.id}`, opts);
        else form.post("/admin/price-sources", opts);
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <DialogHeader>
                <DialogTitle>
                    {source ? `Edit ${source.name}` : "Add price source"}
                </DialogTitle>
            </DialogHeader>
            <Field label="Name" error={form.errors.name}>
                <input
                    value={form.data.name}
                    onChange={(e) => form.setData("name", e.target.value)}
                    className={inputClass}
                    required
                />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Type" error={form.errors.source_type}>
                    <select
                        value={form.data.source_type}
                        onChange={(e) =>
                            form.setData("source_type", e.target.value)
                        }
                        className={inputClass}
                    >
                        {types.map((t) => (
                            <option key={t} value={t}>
                                {typeLabel[t] ?? label(t)}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Updated" error={form.errors.update_frequency}>
                    <select
                        value={form.data.update_frequency}
                        onChange={(e) =>
                            form.setData("update_frequency", e.target.value)
                        }
                        className={inputClass}
                    >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="manual">Manually</option>
                    </select>
                </Field>
            </div>
            <Field label="Website (optional)" error={form.errors.source_url}>
                <input
                    type="url"
                    value={form.data.source_url}
                    onChange={(e) => form.setData("source_url", e.target.value)}
                    className={inputClass}
                    placeholder="https://"
                />
            </Field>
            <label className="flex items-center gap-2 text-sm">
                <input
                    type="checkbox"
                    checked={form.data.active}
                    onChange={(e) => form.setData("active", e.target.checked)}
                    className="size-4 accent-primary"
                />
                Active
            </label>
            <DialogFooter>
                <Button type="button" variant="outline" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={form.processing}>
                    Save
                </Button>
            </DialogFooter>
        </form>
    );
}

function PriceForm({
    sources,
    crops,
    markets,
    onDone,
}: {
    sources: Source[];
    crops: Option[];
    markets: Option[];
    onDone: () => void;
}) {
    const form = useForm({
        source_id:
            sources.find((s) => s.source_type === "manual")?.id ??
            sources[0]?.id ??
            "",
        crop_id: crops[0]?.id ?? "",
        market_id: markets[0]?.id ?? "",
        minimum_price: "",
        maximum_price: "",
        modal_price: "",
        observed_on: new Date().toLocaleDateString("en-CA", {
            timeZone: "Asia/Kolkata",
        }),
    });
    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post("/admin/price-sources/prices", {
            preserveScroll: true,
            onSuccess: () => (toast.success("Price saved"), onDone()),
        });
    };
    const select = (
        key: "source_id" | "crop_id" | "market_id",
        opts: Option[],
        text: string,
    ) => (
        <Field label={text} error={form.errors[key]}>
            <select
                value={form.data[key]}
                onChange={(e) => form.setData(key, e.target.value)}
                className={inputClass}
            >
                {opts.map((o) => (
                    <option key={o.id} value={o.id}>
                        {o.name}
                    </option>
                ))}
            </select>
        </Field>
    );

    return (
        <form onSubmit={submit} className="space-y-4">
            <DialogHeader>
                <DialogTitle>Enter a mandi price</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
                Prices are in ₹ per quintal (100 kg), as APMCs publish them.
                Entering the same crop, mandi, source and date again replaces
                it.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
                {select("crop_id", crops, "Crop")}
                {select("market_id", markets, "Mandi")}
                {select("source_id", sources, "Source")}
                <Field label="Date" error={form.errors.observed_on}>
                    <input
                        type="date"
                        value={form.data.observed_on}
                        onChange={(e) =>
                            form.setData("observed_on", e.target.value)
                        }
                        className={inputClass}
                    />
                </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Minimum" error={form.errors.minimum_price}>
                    <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={form.data.minimum_price}
                        onChange={(e) =>
                            form.setData("minimum_price", e.target.value)
                        }
                        className={inputClass}
                    />
                </Field>
                <Field label="Maximum" error={form.errors.maximum_price}>
                    <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={form.data.maximum_price}
                        onChange={(e) =>
                            form.setData("maximum_price", e.target.value)
                        }
                        className={inputClass}
                    />
                </Field>
                <Field label="Modal" error={form.errors.modal_price}>
                    <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={form.data.modal_price}
                        onChange={(e) =>
                            form.setData("modal_price", e.target.value)
                        }
                        className={inputClass}
                        required
                    />
                </Field>
            </div>
            <DialogFooter>
                <Button type="button" variant="outline" onClick={onDone}>
                    Cancel
                </Button>
                <Button
                    type="submit"
                    disabled={form.processing || sources.length === 0}
                >
                    Save price
                </Button>
            </DialogFooter>
        </form>
    );
}
