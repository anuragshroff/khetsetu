"use client";

// L2 · Trip & delivery
import { CheckCircle2, Phone } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, Card, CardHeader, Empty, ErrorNote, Field, Input, Loading, Notice, PageHeader, StatusBadge, Table, Td, Tr } from "@/components/ui";
import { useKs, useKsMutation } from "@/lib/api";
import { cn, fmtDate, fmtDateTime, formatINR, formatKg } from "@/lib/format";
import type { Trip, TripDetail } from "@/lib/types";

const EVENT_LABEL: Record<string, string> = { assigned: "Booked", weighed: "Weighed", departed: "Departed", delivered: "Delivered" };

function WeighCell({ number, stop, onDone }: { number: string; stop: TripDetail["stops"][number]; onDone: (m: string) => void }) {
  const [kg, setKg] = useState(String(stop.booked_kg));
  const weigh = useKsMutation(() => ({ path: `logistics/trips/${number}/stops/${stop.id}/weigh`, body: { kg: Number(kg) } }), { invalidate: ["logistics"], onSuccess: (_d, m) => onDone(m ?? "Weight recorded.") });
  return (
    <div>
      <div className="flex items-center gap-2">
        <Input aria-label={`Weighed kg for ${stop.farmer}`} inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} className="h-9 w-24" />
        <Button className="h-9 px-3" disabled={!(Number(kg) > 0) || weigh.isPending} onClick={() => weigh.mutate(undefined)}>Record</Button>
      </div>
      {weigh.error ? <p className="mt-1 text-caption text-danger">{weigh.error.field("kg") ?? weigh.error.message}</p> : null}
    </div>
  );
}

function Detail({ number }: { number: string }) {
  const q = useKs<TripDetail>(`logistics/trips/${number}`);
  const [notice, setNotice] = useState<string | null>(null);
  const [receiver, setReceiver] = useState("");
  const depart = useKsMutation(() => ({ path: `logistics/trips/${number}/depart` }), { invalidate: ["logistics"], onSuccess: (_d, m) => setNotice(m ?? "Marked in transit.") });
  const deliver = useKsMutation(() => ({ path: `logistics/trips/${number}/deliver`, body: { receiver } }), { invalidate: ["logistics"], onSuccess: (_d, m) => setNotice(m ?? "Delivered.") });

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} />;
  const t = q.data;
  const allWeighed = t.stops.every((s) => s.weighed_kg !== null);

  return (
    <div className="space-y-4">
      {notice ? <Notice>{notice}</Notice> : null}
      <ErrorNote error={depart.error ?? (deliver.error && !deliver.error.errors ? deliver.error : null)} />
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden">
          <CardHeader title="Pickup stops" subtitle={`${t.from ?? "Hub"} · weigh each farmer's crates before loading`} />
          <Table head={["Farmer", "Booked", "Weighed", ""]}>
            {t.stops.map((s) => (
              <Tr key={s.id}>
                <Td>
                  <p>{s.farmer}</p>
                  <p className="flex items-center gap-1 text-caption text-muted">{s.village}{s.phone ? <> · <a href={`tel:${s.phone}`} className="inline-flex items-center gap-1 text-primary"><Phone size={11} />{s.phone}</a></> : null}</p>
                </Td>
                <Td className="num font-mono">{formatKg(s.booked_kg)}</Td>
                <Td className="num font-mono">
                  {s.weighed_kg !== null ? <span className="inline-flex items-center gap-1"><CheckCircle2 size={14} className="text-success" />{formatKg(s.weighed_kg)}</span> : t.status === "confirmed" || t.status === "assigned" ? <WeighCell number={t.number} stop={s} onDone={setNotice} /> : "—"}
                </Td>
                <Td className="text-caption text-muted">{s.picked_up_at ? fmtDateTime(s.picked_up_at) : ""}</Td>
              </Tr>
            ))}
          </Table>
          <div className="flex justify-between border-t border-border px-5 py-3 text-body-sm">
            <span className="text-muted">Total</span>
            <span className="num font-mono">{formatKg(t.weighed_kg)} weighed of {formatKg(t.booked_kg)}</span>
          </div>
        </Card>
        <div className="space-y-4">
          <Card className="space-y-3 p-5">
            <div className="flex items-center justify-between"><h2 className="font-heading text-h3">{t.number}</h2><StatusBadge value={t.status} /></div>
            <p className="text-body-sm">{t.from} → {t.to}</p>
            <p className="text-caption text-muted">{t.vehicle} · pickup {fmtDateTime(t.pickup_at)}{t.amount !== null ? ` · ${formatINR(t.amount)}` : ""}</p>
            {t.status === "picked_up" ? (
              <Button className="w-full" disabled={depart.isPending} onClick={() => depart.mutate(undefined)}>Leave hub · start trip</Button>
            ) : t.status === "confirmed" || t.status === "assigned" ? (
              <p className="rounded-m bg-surface p-3 text-caption text-muted">{allWeighed ? "All stops weighed." : "Weigh every stop to start the trip."}</p>
            ) : null}
            {t.status === "in_transit" ? (
              <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); deliver.mutate(undefined); }}>
                <Field label="Received by (name at the DC)" error={deliver.error?.field("receiver")}>
                  <Input value={receiver} onChange={(e) => setReceiver(e.target.value)} placeholder="e.g. Priya N, DC supervisor" />
                </Field>
                <Button type="submit" className="w-full" disabled={!receiver.trim() || deliver.isPending}>Mark delivered</Button>
              </form>
            ) : null}
            {t.delivered_at ? <p className="text-body-sm text-success">Delivered {fmtDateTime(t.delivered_at)}</p> : null}
          </Card>
          <Card className="p-5">
            <h2 className="font-heading text-h3">Trip log</h2>
            <ol className="mt-4 space-y-4 border-l-2 border-border pl-5">
              {t.events.map((e, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[27px] top-1 size-3 rounded-full bg-primary" />
                  <p className="text-body-sm">{EVENT_LABEL[e.type] ?? e.type}</p>
                  <p className="text-caption text-muted">{fmtDateTime(e.at)}{e.note ? ` · ${e.note}` : ""}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function TripsView() {
  const list = useKs<Trip[]>("logistics/trips");
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  if (list.isPending) return <Loading />;
  if (list.isError) return <ErrorNote error={list.error} />;
  const active = params.get("trip") ?? list.data.find((t) => t.status !== "delivered")?.number ?? list.data[0]?.number;

  return (
    <div className="space-y-6">
      <PageHeader title="Trips & delivery" subtitle="Weigh at the hub, start the trip, and record who received the load." />
      {list.data.length === 0 ? <Card><Empty title="No trips booked yet" body="When a buyer books your quote, the trip appears here." /></Card> : (
        <>
          <div className="flex flex-wrap gap-2">
            {list.data.map((t) => (
              <button key={t.number} type="button" onClick={() => router.replace(`${pathname}?trip=${t.number}`)}
                className={cn("rounded-l border px-4 py-2.5 text-left", t.number === active ? "border-primary bg-primary-subtle/50" : "border-border bg-surface-raised hover:bg-surface")}>
                <p className="flex items-center gap-2 font-mono text-body-sm">{t.number} <StatusBadge value={t.status} /></p>
                <p className="text-caption text-muted">{t.crop} · {formatKg(t.kg)} · {t.stops} stops · {fmtDate(t.pickup_at)}</p>
              </button>
            ))}
          </div>
          {active ? <Detail key={active} number={active} /> : null}
        </>
      )}
    </div>
  );
}
