"use client";

// B2 · Matching & pooling
import { MapPin, RefreshCw, Truck } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Avatar, Badge, Button, Card, CardHeader, Empty, ErrorNote, Loading, Notice, PageHeader, PoolBar, Select, StatusBadge } from "@/components/ui";
import { useKs, useKsMutation } from "@/lib/api";
import { fmtDate, formatINR, formatKg } from "@/lib/format";
import type { Demand, DemandDetail, Match } from "@/lib/types";

function FarmerRow({ m, action }: { m: Match; action?: React.ReactNode }) {
  const status = m.order ? m.order.status : m.status;
  return (
    <div className="flex flex-wrap items-center gap-4 border-b border-border px-5 py-4 last:border-0">
      <Avatar initials={m.farmer.initials} />
      <div className="min-w-48 flex-1">
        <p className="text-body-sm">{m.farmer.name}{m.provisional ? <span className="ml-2"><Badge tone="info">Forecast</Badge></span> : null}</p>
        <p className="flex items-center gap-1 text-caption text-muted">
          <MapPin size={12} /> {m.farmer.village ?? "—"}{m.distance_km !== null ? ` · ${Math.round(m.distance_km)} km` : ""} · Grade {m.grade ?? "—"} · ready {fmtDate(m.ready)}
        </p>
      </div>
      <div className="text-right">
        <p className="num font-mono text-body-sm">{formatKg(m.counter?.quantity_kg ?? m.quantity_kg)}</p>
        <p className="num text-caption text-muted">{formatINR(m.counter?.price_per_kg ?? m.price_per_kg, 2)}/kg</p>
      </div>
      <div className="w-40 text-right">{m.counter ? <Badge tone="warning">Counter offer</Badge> : <StatusBadge value={status} />}</div>
      {action ? <div className="w-full sm:w-auto">{action}</div> : null}
    </div>
  );
}

export function MatchesView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const demands = useKs<Demand[]>("buyer/demands");
  const live = (demands.data ?? []).filter((d) => d.status !== "draft");
  const ref = params.get("ref") ?? live.find((d) => !["fulfilled", "cancelled", "expired"].includes(d.status))?.reference ?? live[0]?.reference ?? null;
  const detail = useKs<DemandDetail>(ref ? `buyer/demands/${ref}` : null);
  const posted = params.get("posted");
  const [notice, setNotice] = useState<string | null>(null);

  const done = (_: unknown, msg?: string) => setNotice(msg ?? "Done.");
  const rematch = useKsMutation(() => ({ path: `buyer/demands/${ref}/match` }), { invalidate: ["buyer"], onSuccess: done });
  const pool = useKsMutation(() => ({ path: `buyer/demands/${ref}/pool` }), { invalidate: ["buyer"], onSuccess: done });
  const counter = useKsMutation<string>((id) => ({ path: `buyer/demands/${ref}/matches/${id}/accept-counter` }), { invalidate: ["buyer"], onSuccess: done });
  const error = rematch.error ?? pool.error ?? counter.error;

  if (demands.isPending) return <Loading />;
  if (demands.isError) return <ErrorNote error={demands.error} />;
  if (!ref) {
    return (
      <div className="space-y-6">
        <PageHeader title="Matches & pooling" />
        <Card><Empty title="No posted requirements" body="Post a requirement and the farmers we match will appear here." action={<Link href="/buyer/requirements/new"><Button>Post requirement</Button></Link>} /></Card>
      </div>
    );
  }

  const selector = (
    <Select aria-label="Requirement" className="w-72" value={ref} onChange={(e) => { setNotice(null); router.replace(`${pathname}?ref=${e.target.value}`); }}>
      {live.map((d) => <option key={d.id} value={d.reference}>{d.reference} · {d.crop.name} · {formatKg(d.quantity_kg)}</option>)}
    </Select>
  );

  if (detail.isPending) return <div className="space-y-6"><PageHeader title="Matches & pooling" actions={selector} /><Loading /></div>;
  if (detail.isError) return <div className="space-y-6"><PageHeader title="Matches & pooling" actions={selector} /><ErrorNote error={detail.error} /></div>;

  const { demand: d, matches, pool: p, shipment, declined } = detail.data;
  const pooled = matches.filter((m) => m.order && !["cancelled", "rejected"].includes(m.order.status));
  const waiting = matches.filter((m) => !m.order);
  const toConfirm = pooled.filter((m) => m.order?.status === "pending_confirmation").length;
  const closed = ["fulfilled", "cancelled", "expired"].includes(d.status);
  const takeHome = p.estimate.produce - p.estimate.transport - p.estimate.packaging - p.estimate.handling;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${d.crop.name}${d.variety ? ` · ${d.variety}` : ""} · ${formatKg(d.quantity_kg)}`}
        subtitle={`${d.reference} · Grade ${d.grade ?? "any"} · deliver by ${fmtDate(d.deliver_by, { day: "numeric", month: "short", year: "numeric" })} to ${d.delivery_location ?? "your DC"}`}
        actions={selector}
      />
      {posted !== null && !notice ? <Notice>Requirement posted. {posted} {posted === "1" ? "farmer was" : "farmers were"} sent an offer.</Notice> : null}
      {notice ? <Notice>{notice}</Notice> : null}
      <ErrorNote error={error} />

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-body-sm text-muted">Pooled so far</p>
                <p className="num font-heading text-h2">{formatKg(p.kg)} <span className="text-body text-muted">of {formatKg(d.quantity_kg)}</span></p>
              </div>
              <StatusBadge value={d.status} />
            </div>
            <div className="mt-4"><PoolBar value={p.kg} total={d.quantity_kg} /></div>
            {p.farmers.length > 0 ? (
              <div className="mt-4 flex h-3 overflow-hidden rounded-full" aria-label="Share by farmer">
                {p.farmers.map((f, i) => (
                  <div key={f.name} title={`${f.name}: ${formatKg(f.kg)}`} className={i % 2 ? "bg-primary-hover" : "bg-primary"} style={{ width: `${(f.kg / d.quantity_kg) * 100}%` }} />
                ))}
              </div>
            ) : null}
          </Card>

          <Card className="overflow-hidden">
            <CardHeader title="Pooled farmers" subtitle={`${pooled.length} accepted${declined ? ` · ${declined} declined` : ""}`} />
            {pooled.length === 0 ? <p className="px-5 pb-5 text-body-sm text-muted">No farmer has accepted yet. Offers stay open for 48 hours.</p> : pooled.map((m) => <FarmerRow key={m.id} m={m} />)}
          </Card>

          <Card className="overflow-hidden">
            <CardHeader
              title="Waiting for farmers"
              subtitle="Offers sent, not yet accepted. Backups fill the gap if someone declines."
              action={!closed ? <Button variant="secondary" className="h-9" onClick={() => { setNotice(null); rematch.mutate(undefined); }} disabled={rematch.isPending}><RefreshCw size={14} /> Find more farmers</Button> : null}
            />
            {waiting.length === 0 ? <p className="px-5 pb-5 text-body-sm text-muted">No open offers.</p> : waiting.map((m) => (
              <FarmerRow
                key={m.id}
                m={m}
                action={m.counter ? (
                  <Button className="h-9" disabled={counter.isPending} onClick={() => { setNotice(null); counter.mutate(m.id); }}>
                    Accept {formatINR(m.counter.price_per_kg, 2)} × {formatKg(m.counter.quantity_kg)}
                  </Button>
                ) : undefined}
              />
            ))}
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="font-heading text-h3">Order cost estimate</h2>
            <dl className="mt-4 space-y-3 text-body-sm">
              <div className="flex justify-between"><dt>You pay · produce ({formatKg(p.kg)})</dt><dd className="num font-mono">{formatINR(p.estimate.produce)}</dd></div>
              <p className="pt-2 text-caption text-muted">Deducted from farmers by weight</p>
              <div className="flex justify-between"><dt className="text-muted">Shared transport{shipment?.transport_cost == null ? " (est.)" : ""}</dt><dd className="num font-mono">− {formatINR(p.estimate.transport)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Crates</dt><dd className="num font-mono">− {formatINR(p.estimate.packaging)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Handling & loading</dt><dd className="num font-mono">− {formatINR(p.estimate.handling)}</dd></div>
              <div className="flex justify-between border-t border-border pt-3"><dt>Farmers take home</dt><dd className="num font-mono">{formatINR(takeHome)}</dd></div>
            </dl>
            <p className="mt-3 text-caption text-muted">
              You pay {p.buyer_pays_per_kg ? `${formatINR(p.buyer_pays_per_kg, 2)}/kg` : "the agreed price"} into escrow; farmers are paid after weighing.
            </p>
          </Card>

          <Card className="space-y-3 p-5">
            {shipment ? (
              <>
                <p className="flex items-center gap-2 text-body-sm"><Truck size={18} strokeWidth={1.5} /> {shipment.number} · <StatusBadge value={shipment.status} /></p>
                <p className="text-caption text-muted">{shipment.quotes} transport {shipment.quotes === 1 ? "quote" : "quotes"}{shipment.distance_km ? ` · ${Math.round(shipment.distance_km)} km` : ""}</p>
                <Link href={shipment.status === "quoting" ? `/buyer/transport?shipment=${shipment.number}` : `/buyer/shipments?shipment=${shipment.number}`}>
                  <Button className="w-full">{shipment.status === "quoting" ? "Compare quotes & book" : "Track shipment"}</Button>
                </Link>
                {toConfirm > 0 ? <Button variant="secondary" className="w-full" disabled={pool.isPending} onClick={() => { setNotice(null); pool.mutate(undefined); }}>Add {toConfirm} new {toConfirm === 1 ? "farmer" : "farmers"} to the pool</Button> : null}
              </>
            ) : (
              <>
                <p className="text-body-sm">Ready to pool?</p>
                <p className="text-caption text-muted">Confirming locks the accepted farmers, sends the agreement and opens the load to transporters for quotes.</p>
                <Button className="w-full" disabled={toConfirm === 0 || pool.isPending} onClick={() => { setNotice(null); pool.mutate(undefined); }}>
                  {pool.isPending ? "Confirming…" : toConfirm ? `Confirm pool of ${pooled.length} & get transport quotes` : "Waiting for acceptances"}
                </Button>
              </>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
