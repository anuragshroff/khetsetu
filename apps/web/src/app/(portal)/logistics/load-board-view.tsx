"use client";

// L1 · Load board & quote
import { useState } from "react";
import { Badge, Button, Card, CardHeader, Empty, ErrorNote, Field, Input, Loading, Notice, PageHeader, Select, Table, Td, Textarea, Tr } from "@/components/ui";
import { useKs, useKsMutation } from "@/lib/api";
import { cn, fmtDate, fmtDateTime, formatINR, formatKg, toLocalInput } from "@/lib/format";
import type { Load, Vehicle } from "@/lib/types";

/** datetime-local is IST wall time; send it with the offset so Laravel stores the right instant. */
const withIst = (v: string) => (v ? `${v}:00+05:30` : v);

function QuoteForm({ load, vehicles, onDone }: { load: Load; vehicles: Vehicle[]; onDone: (msg: string) => void }) {
  const fitting = vehicles.filter((v) => Number(v.capacity_kg) >= load.kg);
  const [vehicleId, setVehicleId] = useState(load.my_quote?.vehicle_id ?? fitting[0]?.id ?? "");
  const [amount, setAmount] = useState(load.my_quote ? String(load.my_quote.amount) : "");
  const [pickup, setPickup] = useState(toLocalInput(load.my_quote?.pickup_at ?? load.pickup_at));
  const [notes, setNotes] = useState("");
  const total = Number(amount) || 0;

  const send = useKsMutation(
    () => ({ path: `logistics/loads/${load.number}/quote`, body: { vehicle_id: vehicleId, amount: total, pickup_at: withIst(pickup), notes: notes || null } }),
    { invalidate: ["logistics"], onSuccess: (_d, m) => onDone(m ?? "Quote sent.") },
  );
  const e = send.error;

  return (
    <form className="space-y-4" onSubmit={(ev) => { ev.preventDefault(); send.mutate(undefined); }}>
      <Field label="Vehicle" error={e?.field("vehicle_id") ?? (fitting.length === 0 ? `None of your vehicles can carry ${formatKg(load.kg)}.` : null)}>
        <Select value={vehicleId} onChange={(ev) => setVehicleId(ev.target.value)}>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id} disabled={Number(v.capacity_kg) < load.kg}>
              {v.registration_number} · {v.type.toUpperCase()} · {formatKg(Number(v.capacity_kg))}{Number(v.capacity_kg) < load.kg ? " (too small)" : ""}
            </option>
          ))}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Your price (₹, whole trip)" error={e?.field("amount")} hint={total && load.kg ? `${formatINR(total / load.kg, 2)}/kg` : undefined}>
          <Input inputMode="decimal" value={amount} onChange={(ev) => setAmount(ev.target.value)} placeholder="2400" />
        </Field>
        <Field label="Pickup slot" error={e?.field("pickup_at")}>
          <Input type="datetime-local" value={pickup} onChange={(ev) => setPickup(ev.target.value)} />
        </Field>
      </div>
      <Field label="Notes for the buyer (optional)" error={e?.field("notes")}>
        <Textarea value={notes} onChange={(ev) => setNotes(ev.target.value)} placeholder="Covered body, tarpaulin included" className="min-h-16" />
      </Field>
      {total > 0 ? (
        <div className="rounded-m bg-surface p-4">
          <p className="text-caption text-muted">Split by weight across {load.members.length} farmers</p>
          <ul className="mt-2 space-y-1 text-body-sm">
            {load.members.map((m) => (
              <li key={m.name} className="flex justify-between"><span>{m.name} · {formatKg(m.kg)}</span><span className="num font-mono">{formatINR((total * m.kg) / load.kg)}</span></li>
            ))}
          </ul>
        </div>
      ) : null}
      <ErrorNote error={e && !e.errors ? e : null} />
      <Button type="submit" className="w-full" disabled={!vehicleId || !total || !pickup || send.isPending || fitting.length === 0}>
        {send.isPending ? "Sending…" : load.my_quote ? "Update quote" : "Send quote"}
      </Button>
    </form>
  );
}

export function LoadBoardView() {
  const q = useKs<{ loads: Load[]; vehicles: Vehicle[] }>("logistics/loads", { refetchInterval: 60_000 });
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} />;
  const { loads, vehicles } = q.data;
  const load = loads.find((l) => l.number === selected) ?? loads.find((l) => !l.my_quote) ?? loads[0] ?? null;

  return (
    <div className="space-y-6">
      <PageHeader title="Load board" subtitle="Pooled loads from collection hubs waiting for a truck. One quote covers every farm on the load." />
      {notice ? <Notice>{notice}</Notice> : null}
      <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
        <Card className="overflow-hidden">
          {loads.length === 0 ? <Empty title="No open loads" body="New pooled loads appear here as buyers confirm them." /> : (
            <Table head={["Load", "Route", "Weight", "Pickup", "Quotes", ""]}>
              {loads.map((l) => (
                <Tr key={l.number} onClick={() => setSelected(l.number)} className={cn("cursor-pointer hover:bg-surface", load?.number === l.number && "bg-primary-subtle/60")}>
                  <Td><p className="font-mono">{l.number}</p><p className="text-caption text-muted">{l.crop} · {l.farms} farms</p></Td>
                  <Td>{l.from_village ?? l.from} → {l.to}<span className="block text-caption text-muted">{l.distance_km ? `${Math.round(l.distance_km)} km` : ""}</span></Td>
                  <Td className="num font-mono">{formatKg(l.kg)}</Td>
                  <Td>{fmtDateTime(l.pickup_at)}</Td>
                  <Td className="num">{l.quotes}</Td>
                  <Td>{l.my_quote ? <Badge tone="info">You quoted {formatINR(l.my_quote.amount)}</Badge> : <Badge tone="warning">Open</Badge>}</Td>
                </Tr>
              ))}
            </Table>
          )}
        </Card>
        {load ? (
          <Card className="h-fit">
            <CardHeader title={load.my_quote ? "Update your quote" : "Quote this load"} subtitle={`${load.number} · ${load.crop} ${formatKg(load.kg)} · pickup ${fmtDate(load.pickup_at)}`} />
            <div className="px-5 pb-5"><QuoteForm key={load.number} load={load} vehicles={vehicles} onDone={setNotice} /></div>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
