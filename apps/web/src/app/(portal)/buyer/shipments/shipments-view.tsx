"use client";

// B5 · Shipment tracking
import { CalendarClock, Phone, Truck, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Badge, Button, Card, CropThumb, Empty, ErrorNote, Loading, PageHeader, StatusBadge, Table, Td, Tr } from "@/components/ui";
import { useKs } from "@/lib/api";
import { cn, fmtDate, fmtDateTime, formatINR, formatKg } from "@/lib/format";
import type { Shipment, ShipmentDetail } from "@/lib/types";

const STAGES = ["confirmed", "picked_up", "in_transit", "delivered"] as const;
const EVENT_LABEL: Record<string, string> = { assigned: "Truck assigned", weighed: "Weighed at hub", departed: "Left the hub", delivered: "Delivered", arrived: "Arrived" };

/** Route schematic: hub → DC with the truck placed by progress. */
function Route({ s }: { s: ShipmentDetail }) {
  const stage = Math.max(0, STAGES.indexOf(s.status as (typeof STAGES)[number]));
  const pct = s.status === "delivered" ? 100 : s.status === "in_transit" ? 55 : s.status === "picked_up" ? 12 : 0;
  return (
    <div className="relative overflow-hidden rounded-l bg-[linear-gradient(135deg,var(--ks-primary-subtle),var(--ks-surface))] p-6">
      <svg viewBox="0 0 600 140" className="h-40 w-full" aria-hidden>
        <path d="M40 100 C 160 20, 260 140, 360 70 S 520 40, 560 50" fill="none" stroke="var(--ks-border)" strokeWidth="6" strokeLinecap="round" />
        <path d="M40 100 C 160 20, 260 140, 360 70 S 520 40, 560 50" fill="none" stroke="var(--ks-primary)" strokeWidth="6" strokeLinecap="round" pathLength={100} strokeDasharray={`${pct} 100`} />
        <circle cx="40" cy="100" r="10" fill="var(--ks-primary)" />
        <circle cx="560" cy="50" r="10" fill={s.status === "delivered" ? "var(--ks-primary)" : "var(--ks-surface-raised)"} stroke="var(--ks-primary)" strokeWidth="4" />
      </svg>
      <div className="flex justify-between text-body-sm">
        <div><p>{s.from ?? "Collection hub"}</p><p className="text-caption text-muted">Pickup {fmtDateTime(s.pickup_at)}</p></div>
        <div className="text-right"><p>{s.to ?? "Your DC"}</p><p className="text-caption text-muted">{s.delivered_at ? `Delivered ${fmtDateTime(s.delivered_at)}` : `ETA ${fmtDateTime(s.expected_delivery)}`}</p></div>
      </div>
      <ol className="mt-5 grid grid-cols-4 gap-2 text-caption">
        {["Booked", "Picked up", "In transit", "Delivered"].map((l, i) => (
          <li key={l} className={cn("rounded-m px-2 py-1.5 text-center", i <= stage && STAGES.includes(s.status as never) ? "bg-primary text-on-primary" : "bg-surface-raised text-muted")}>{l}</li>
        ))}
      </ol>
    </div>
  );
}

function Detail({ number }: { number: string }) {
  const q = useKs<ShipmentDetail>(`buyer/shipments/${number}`, { refetchInterval: 30_000 });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} />;
  const s = q.data;
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        {s.status === "quoting" || s.status === "proposed" ? (
          <Card className="p-5">
            <p className="text-body-sm">This load is waiting for a transport booking.</p>
            <Link href={`/buyer/transport?shipment=${s.number}`}><Button className="mt-3">Compare quotes</Button></Link>
          </Card>
        ) : <Route s={s} />}
        <Card className="overflow-hidden">
          <div className="px-5 pt-5 pb-3">
            <h2 className="flex items-center gap-2 font-heading text-h3 font-semibold tracking-tight text-fg">
              <Users size={18} strokeWidth={1.75} className="text-primary" />
              Farmers on this truck
            </h2>
            <p className="mt-1 text-caption text-muted">{s.crates} crates · cost split by weight</p>
          </div>
          <Table head={["Farmer", "Booked", "Weighed", "Picked up", "Transport share"]}>
            {s.members.map((m) => (
              <Tr key={m.farmer} className="group/row transition-colors duration-150 hover:bg-primary-subtle/40">
                <Td><span className="font-medium text-fg transition-colors group-hover/row:text-primary">{m.farmer}</span><span className="block text-caption text-muted">{m.village}</span></Td>
                <Td className="num font-mono font-medium">{formatKg(m.booked_kg)}</Td>
                <Td className="num font-mono">{m.weighed_kg !== null ? formatKg(m.weighed_kg) : "—"}</Td>
                <Td className="text-muted">{fmtTime(m.picked_up_at)}</Td>
                <Td className="num font-mono font-medium">{m.transport_share !== null ? formatINR(m.transport_share) : "—"}</Td>
              </Tr>
            ))}
          </Table>
        </Card>
      </div>
      <div className="space-y-4">
        <Card className="space-y-3 p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-heading text-h3 font-semibold tracking-tight text-fg">
              <Truck size={18} strokeWidth={1.75} className="text-primary" />
              {s.number}
            </h2>
            <StatusBadge value={s.status} dot />
          </div>
          <p className="text-body-sm text-fg">{s.crop} · {formatKg(s.kg)} · {s.farmers} farmers</p>
          {s.vehicle ? (
            <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-surface/60 p-3">
              <Truck size={20} strokeWidth={1.5} className="text-primary" />
              <div className="flex-1 text-body-sm">
                <p className="font-mono font-medium">{s.vehicle.registration}</p>
                <p className="text-caption text-muted">{s.provider} · {s.vehicle.type.toUpperCase()} · {formatKg(s.vehicle.capacity_kg)}</p>
              </div>
              {s.provider_phone ? <a href={`tel:${s.provider_phone}`} className="rounded-lg p-2 text-primary transition-colors hover:bg-primary-subtle" aria-label="Call transporter"><Phone size={18} /></a> : null}
            </div>
          ) : null}
          {s.transport_cost !== null ? <p className="flex justify-between text-body-sm"><span className="text-muted">Truck cost</span><span className="num font-mono font-medium">{formatINR(s.transport_cost)}</span></p> : null}
          {s.distance_km ? <p className="flex justify-between text-body-sm"><span className="text-muted">Distance</span><span className="num font-mono font-medium">{Math.round(s.distance_km)} km</span></p> : null}
        </Card>
        <Card className="p-5">
          <h2 className="flex items-center gap-2 font-heading text-h3 font-semibold tracking-tight text-fg">
            <CalendarClock size={18} strokeWidth={1.75} className="text-primary" />
            Journey
          </h2>
          {s.events.length === 0 ? <p className="mt-3 text-body-sm text-muted">Nothing yet.</p> : (
            <ol className="mt-4 space-y-4 border-l-2 border-border pl-5">
              {s.events.map((e, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[27px] top-1 size-3 rounded-full bg-primary" />
                  <p className="text-body-sm font-medium text-fg">{EVENT_LABEL[e.type] ?? e.type}</p>
                  <p className="text-caption text-muted">{fmtDateTime(e.at)}{e.note ? ` · ${e.note}` : ""}</p>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}

function fmtTime(v: string | null) {
  return v ? fmtDateTime(v) : "—";
}

export function ShipmentsView() {
  const list = useKs<Shipment[]>("buyer/shipments");
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  if (list.isPending) return <Loading />;
  if (list.isError) return <ErrorNote error={list.error} />;
  const active = params.get("shipment") ?? list.data.find((s) => ["in_transit", "picked_up", "confirmed"].includes(s.status))?.number ?? list.data[0]?.number;

  return (
    <div className="space-y-6">
      <PageHeader title="Shipments" subtitle="One shared truck per pool, tracked from the hub to your DC." />
      {list.data.length === 0 ? <Card><Empty title="No shipments yet" body="A shipment is created when you confirm a pool." /></Card> : (
        <>
          <div className="flex flex-wrap gap-2.5">
            {list.data.map((s) => (
              <button
                key={s.number}
                type="button"
                onClick={() => router.replace(`${pathname}?shipment=${s.number}`)}
                className={cn(
                  "group flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all duration-200",
                  s.number === active
                    ? "border-primary bg-primary-subtle/50 shadow-xs"
                    : "border-border bg-surface-raised hover:-translate-y-0.5 hover:border-primary/35 hover:bg-surface/70 hover:shadow-xs",
                )}
              >
                <CropThumb name={s.crop} className="transition-transform duration-150 group-hover:scale-105" />
                <div>
                  <p className="flex items-center gap-2 font-mono text-body-sm font-medium text-fg">
                    {s.number}
                    {s.status === "delivered" ? <Badge tone="success" dot>Delivered</Badge> : <StatusBadge value={s.status} dot />}
                  </p>
                  <p className="mt-0.5 text-caption text-muted">{s.crop} · {formatKg(s.kg)} · {fmtDate(s.pickup_at)}</p>
                </div>
              </button>
            ))}
          </div>
          {active ? <Detail key={active} number={active} /> : null}
        </>
      )}
    </div>
  );
}
