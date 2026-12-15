"use client";

// B4 · Transport quotes & agreement
import { BadgeIndianRupee, CheckCircle2, Circle, FileCheck2, Star } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Avatar, Badge, Button, Card, Empty, ErrorNote, Loading, Notice, PageHeader, Select, initialsOf } from "@/components/ui";
import { useKs, useKsMutation } from "@/lib/api";
import { cn, fmtDate, fmtDateTime, formatINR, formatKg } from "@/lib/format";
import type { Quotes, Shipment } from "@/lib/types";

export function TransportView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const list = useKs<Shipment[]>("buyer/shipments");
  const open = (list.data ?? []).filter((s) => s.status === "quoting" || s.status === "proposed");
  const number = params.get("shipment") ?? open[0]?.number ?? null;
  const q = useKs<Quotes>(number ? `buyer/shipments/${number}/quotes` : null);
  const [picked, setPicked] = useState<string | null>(null);
  const [booked, setBooked] = useState<string | null>(null);
  const book = useKsMutation<string>((quote_id) => ({ path: `buyer/shipments/${number}/book`, body: { quote_id } }), { invalidate: ["buyer"], onSuccess: (_d, m) => setBooked(m ?? "Transport booked.") });

  if (list.isPending) return <Loading />;
  if (list.isError) return <ErrorNote error={list.error} />;
  if (!number) {
    return (
      <div className="space-y-6">
        <PageHeader title="Transport quotes" />
        <Card><Empty title="No loads waiting for transport" body="When you confirm a pool, transporters quote for one shared truck and the quotes appear here." action={<Link href="/buyer/matches"><Button variant="secondary">Go to matches</Button></Link>} /></Card>
      </div>
    );
  }

  const selector = open.length > 1 || !open.some((s) => s.number === number) ? (
    <Select aria-label="Shipment" className="w-64" value={number} onChange={(e) => { setPicked(null); router.replace(`${pathname}?shipment=${e.target.value}`); }}>
      {!open.some((s) => s.number === number) ? <option value={number}>{number}</option> : null}
      {open.map((s) => <option key={s.number} value={s.number}>{s.number} · {s.crop} · {formatKg(s.kg)}</option>)}
    </Select>
  ) : null;

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} />;
  const s = q.data;
  const choice = s.quotes.find((x) => x.id === picked) ?? s.quotes.find((x) => x.recommended && x.fits) ?? s.quotes.find((x) => x.fits) ?? null;
  const bookable = s.status === "quoting" || s.status === "proposed";

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Transport for ${s.crop} · ${formatKg(s.kg)}`}
        subtitle={`${s.number} · ${s.farmers} farmers · ${s.from ?? "Hub"} → ${s.to ?? "DC"}${s.distance_km ? ` · ${Math.round(s.distance_km)} km` : ""} · pickup ${fmtDateTime(s.pickup_at)}`}
        actions={selector}
      />
      {booked ? (
        <Notice>{booked} <Link href={`/buyer/shipments?shipment=${s.number}`} className="underline">Track the shipment</Link></Notice>
      ) : null}
      <ErrorNote error={book.error} />

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card className="overflow-hidden">
          <div className="px-5 pt-5 pb-3">
            <h2 className="flex items-center gap-2 font-heading text-h3 font-semibold tracking-tight text-fg">
              <BadgeIndianRupee size={18} strokeWidth={1.75} className="text-primary" />
              Quotes
            </h2>
            {s.quotes.length ? <p className="mt-1 text-caption text-muted">Pick one truck for the whole pool. The cost is split by weight.</p> : null}
          </div>
          {s.quotes.length === 0 ? (
            <Empty title="Waiting for quotes" body="Transporters near the hub have been notified. Quotes usually arrive within a few hours." />
          ) : (
            <div role="radiogroup" aria-label="Quotes" className="space-y-3 px-5 pb-5">
              {s.quotes.map((x) => {
                const on = choice?.id === x.id;
                return (
                  <button
                    key={x.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={!bookable || !x.fits}
                    onClick={() => setPicked(x.id)}
                    className={cn(
                      "group flex w-full items-center gap-4 rounded-xl border p-4 text-left transition-all duration-200 disabled:opacity-60",
                      on
                        ? "border-primary bg-primary-subtle/50 shadow-xs"
                        : "border-border/80 bg-surface-raised hover:-translate-y-0.5 hover:border-primary/35 hover:bg-surface/60 hover:shadow-xs",
                    )}
                  >
                    <Avatar initials={initialsOf(x.provider)} className="transition-transform duration-150 group-hover:scale-105" />
                    <div className="flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-body-sm font-medium text-fg transition-colors group-hover:text-primary">
                        {x.provider}
                        {x.recommended ? <Badge tone="success" dot>Recommended</Badge> : null}
                        {!x.fits ? <Badge tone="danger" dot>Too small</Badge> : null}
                      </p>
                      <p className="text-caption text-muted">
                        {x.vehicle ? `${x.vehicle.registration} · ${x.vehicle.type.toUpperCase()} · ${formatKg(x.vehicle.capacity_kg)}` : "Vehicle TBC"}
                        {x.rating !== null ? <> · <Star size={11} className="inline" /> {x.rating}% on time</> : null}
                      </p>
                      <p className="text-caption text-muted">Pickup {fmtDateTime(x.pickup_at)}{x.valid_until ? ` · valid until ${fmtDate(x.valid_until)}` : ""}{x.notes ? ` · ${x.notes}` : ""}</p>
                    </div>
                    <div className="text-right">
                      <p className="num font-heading text-h3 font-semibold text-fg">{formatINR(x.amount)}</p>
                      {x.per_kg ? <p className="num text-caption text-muted">{formatINR(x.per_kg, 2)}/kg</p> : null}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="h-fit space-y-5 p-5">
          <div>
            <h2 className="flex items-center gap-2 font-heading text-h3 font-semibold tracking-tight text-fg">
              <FileCheck2 size={18} strokeWidth={1.75} className="text-primary" />
              Agreement
            </h2>
            {s.agreement ? <p className="mt-1 text-caption text-muted">{s.agreement.reference} · {formatINR(s.agreement.unit_price, 2)}/kg · {s.agreement.terms.payment ?? ""}</p> : null}
          </div>
          {s.agreement ? (
            <ul className="space-y-2.5">
              {s.agreement.parties.map((p) => (
                <li key={`${p.role}-${p.name}`} className="flex items-center gap-3 rounded-xl border border-border/70 bg-surface/50 p-2.5 text-body-sm transition-colors hover:border-primary/30 hover:bg-surface">
                  {p.signed_at ? <CheckCircle2 size={18} className="shrink-0 text-success" /> : <Circle size={18} className="shrink-0 text-muted" />}
                  <span className="flex-1 font-medium text-fg">{p.name}{p.me ? " (you)" : ""}<span className="block text-caption font-normal text-muted">{p.role === "buyer" ? "Buyer" : "Farmer"} · {formatKg(p.kg)}</span></span>
                  <span className="text-caption text-muted">{p.signed_at ? `Signed ${fmtDate(p.signed_at)}` : "Not signed"}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-body-sm text-muted">The agreement is created when the pool is confirmed.</p>}
          {choice ? (
            <div className="rounded-xl border border-border/70 bg-surface/60 p-4 text-body-sm">
              <p className="flex justify-between"><span className="text-muted">Truck ({choice.provider})</span><span className="num font-mono font-medium">{formatINR(choice.amount)}</span></p>
              <p className="mt-1 text-caption text-muted">Split across {s.farmers} farmers by weight, deducted from their payout.</p>
            </div>
          ) : null}
          {s.agreement ? <Link href={`/buyer/agreements?ref=${s.agreement.reference}`} className="block text-body-sm font-medium text-primary hover:underline">Preview agreement</Link> : null}
          <Button className="w-full" disabled={!bookable || !choice || book.isPending || !!booked} onClick={() => choice && book.mutate(choice.id)}>
            {!bookable ? "Transport booked" : book.isPending ? "Booking…" : choice ? `Sign & book ${choice.provider}` : "Choose a quote"}
          </Button>
        </Card>
      </div>
    </div>
  );
}
