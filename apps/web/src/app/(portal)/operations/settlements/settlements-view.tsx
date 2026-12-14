"use client";

// O2 · Farmer settlements
import { useState } from "react";
import { Badge, Button, Card, CardHeader, Empty, ErrorNote, Loading, Notice, PageHeader, StatCard, StatusBadge, Table, Td, Tr } from "@/components/ui";
import { useKs, useKsMutation } from "@/lib/api";
import { fmtDate, fmtDateTime, formatINR, formatKg } from "@/lib/format";
import type { Settlements } from "@/lib/types";

export function SettlementsView() {
  const q = useKs<Settlements>("ops/settlements");
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const pay = useKsMutation<string[], { reference: string; count: number }>((ids) => ({ path: "ops/payout-batches", body: { payout_ids: ids } }), {
    invalidate: ["ops"],
    onSuccess: (d, m) => { setPicked(null); setNotice(m ?? `Batch ${d.reference}: ${d.count} farmers paid.`); },
  });

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} />;
  const { stats, payouts, escrow, driver } = q.data;
  const ready = payouts.filter((p) => p.status === "pending");
  const selected = picked ?? new Set(ready.map((p) => p.id));
  const chosen = ready.filter((p) => selected.has(p.id));
  const amount = chosen.reduce((s, p) => s + p.net, 0);
  const toggle = (id: string) => { const n = new Set(selected); if (n.has(id)) n.delete(id); else n.add(id); setPicked(n); };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Farmer settlements"
        subtitle="Pay farmers after the buyer confirms receipt. Amounts are net of their transport share, crates and handling."
        actions={
          <Button disabled={chosen.length === 0 || pay.isPending} onClick={() => { setNotice(null); pay.mutate(chosen.map((p) => p.id)); }}>
            {pay.isPending ? "Paying…" : chosen.length ? `Pay ${chosen.length} ${chosen.length === 1 ? "farmer" : "farmers"} · ${formatINR(amount)}` : "Nothing to pay"}
          </Button>
        }
      />
      {driver === "simulated" ? <Notice tone="info">Payouts run on the simulated rail in this environment: UTRs start with SIM and no money moves.</Notice> : null}
      {notice ? <Notice>{notice}</Notice> : null}
      <ErrorNote error={pay.error} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Due to farmers" value={formatINR(stats.due_amount)} note={`${stats.due_count} payouts · ${stats.due_farmers} farmers`} />
        <StatCard label="Paid within 24 h" value={`${stats.paid_on_time_percent}%`} note="Of payouts in the last 30 days" />
        <StatCard label="On hold" value={String(stats.on_hold)} note={stats.on_hold ? `${formatINR(stats.on_hold_amount)} in disputes` : "No disputes"} />
        <StatCard label="Avg farmer net" value={stats.avg_net_per_kg ? `${formatINR(stats.avg_net_per_kg, 2)}/kg` : "—"} note="After all deductions" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Card className="overflow-hidden">
          <CardHeader title="Payouts" />
          {payouts.length === 0 ? <Empty title="No payouts yet" /> : (
            <Table head={["", "Farmer", "Order", "Weighed", "Net", "Delivered", "Status"]}>
              {payouts.map((p) => (
                <Tr key={p.id}>
                  <Td className="w-10">
                    {p.status === "pending" ? <input type="checkbox" aria-label={`Pay ${p.farmer}`} checked={selected.has(p.id)} onChange={() => toggle(p.id)} className="size-4 accent-[var(--ks-primary)]" /> : null}
                  </Td>
                  <Td><p>{p.farmer}</p><p className="text-caption text-muted">{p.village}</p></Td>
                  <Td><p className="font-mono">{p.order}</p><p className="text-caption text-muted">{p.crop}</p></Td>
                  <Td className="num font-mono">{formatKg(p.kg)}{p.weighed_percent !== null && p.weighed_percent !== 100 ? <span className="ml-1 text-caption text-muted">({p.weighed_percent}%)</span> : null}</Td>
                  <Td className="num font-mono">{formatINR(p.net)}</Td>
                  <Td>{fmtDate(p.delivered_at)}</Td>
                  <Td>
                    <StatusBadge value={p.status} />
                    {p.utr ? <p className="mt-1 font-mono text-caption text-muted">UTR {p.utr}</p> : null}
                    {p.paid_at ? <p className="text-caption text-muted">{fmtDateTime(p.paid_at)}</p> : null}
                  </Td>
                </Tr>
              ))}
            </Table>
          )}
        </Card>
        <Card className="h-fit space-y-4 p-5">
          <h2 className="font-heading text-h3">Buyer escrow</h2>
          {escrow.length === 0 ? <p className="text-body-sm text-muted">No funds held.</p> : escrow.map((e) => (
            <div key={e.buyer} className="flex items-center justify-between text-body-sm">
              <div><p>{e.buyer}</p><p className="text-caption text-muted">Last received {fmtDate(e.last_received_at)}</p></div>
              <span className="num font-mono">{formatINR(e.amount)}</span>
            </div>
          ))}
          <p className="text-caption text-muted">Farmer payouts are released from escrow after the buyer confirms receipt.</p>
          {ready.length ? <Badge tone="warning">{ready.length} ready to pay</Badge> : <Badge tone="success">All caught up</Badge>}
        </Card>
      </div>
    </div>
  );
}
