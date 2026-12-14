"use client";

// B11 · Orders
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, Card, Chip, Empty, ErrorNote, Field, Input, Loading, Notice, PageHeader, Select, StatusBadge, Table, Td, Textarea, Tr } from "@/components/ui";
import { useKs, useKsMutation } from "@/lib/api";
import { cn, fmtDate, fmtDateTime, formatINR, formatKg } from "@/lib/format";
import type { Order } from "@/lib/types";

const needsAction = (o: Order) => o.status === "pending_confirmation" || o.status === "delivered";
const TABS = [
  { key: "all", label: "All", test: () => true },
  { key: "action", label: "Needs action", test: needsAction },
  { key: "done", label: "Completed", test: (o: Order) => o.status === "completed" },
] as const;

const DISPUTE_REASONS = [
  ["quality", "Quality below grade"], ["weight", "Weight mismatch"], ["late_delivery", "Late delivery"], ["other", "Something else"],
] as const;

function ReceivePanel({ order, onDone }: { order: Order; onDone: (msg: string) => void }) {
  const weighed = order.weighed_kg ?? order.quantity_kg;
  const [accepted, setAccepted] = useState(String(weighed));
  const [reason, setReason] = useState("");
  const [disputing, setDisputing] = useState(false);
  const [dReason, setDReason] = useState<string>("quality");
  const [details, setDetails] = useState("");
  const kg = Number(accepted);
  const valid = Number.isFinite(kg) && kg > 0 && kg <= weighed;
  const rejected = valid ? Math.round((weighed - kg) * 100) / 100 : 0;

  const receive = useKsMutation(() => ({ path: `buyer/orders/${order.number}/receive`, body: { accepted_kg: kg, reason: rejected > 0 ? reason : null } }), { invalidate: ["buyer"], onSuccess: (_d, m) => onDone(m ?? "Delivery confirmed.") });
  const dispute = useKsMutation(() => ({ path: `buyer/orders/${order.number}/dispute`, body: { reason: dReason, details } }), { invalidate: ["buyer"], onSuccess: (_d, m) => onDone(m ?? "Dispute opened.") });

  if (disputing) {
    return (
      <div className="space-y-4">
        <Field label="What went wrong?">
          <Select value={dReason} onChange={(e) => setDReason(e.target.value)}>{DISPUTE_REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
        </Field>
        <Field label="Details" error={dispute.error?.field("details")}>
          <Textarea value={details} onChange={(e) => setDetails(e.target.value)} placeholder="What you saw at the DC, with crate counts if you can." />
        </Field>
        <p className="text-caption text-muted">The farmer&apos;s payment is held until operations resolves it.</p>
        <ErrorNote error={dispute.error && !dispute.error.errors ? dispute.error : null} />
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => setDisputing(false)}>Back</Button>
          <Button className="flex-1 !bg-danger" disabled={!details.trim() || dispute.isPending} onClick={() => dispute.mutate(undefined)}>Open dispute</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Field label="Accepted quantity (kg)" hint={`Weighed at pickup: ${formatKg(weighed)}`} error={!valid ? `Enter up to ${formatKg(weighed)}` : receive.error?.field("accepted_kg")}>
        <Input inputMode="decimal" value={accepted} onChange={(e) => setAccepted(e.target.value)} />
      </Field>
      {rejected > 0 ? (
        <Field label={`Why were ${formatKg(rejected)} rejected?`} hint="The farmer sees this reason.">
          <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. 12 kg over-ripe" />
        </Field>
      ) : null}
      <div className="rounded-m bg-surface p-4">
        <p className="text-caption text-muted">Payable for produce</p>
        <p className="num font-heading text-h3">{formatINR(valid ? kg * order.price_per_kg : 0, 2)}</p>
        <p className="num text-caption text-muted">{valid ? formatKg(kg) : "—"} × {formatINR(order.price_per_kg, 2)}</p>
      </div>
      <ErrorNote error={receive.error && !receive.error.errors ? receive.error : null} />
      <div className="flex gap-3">
        <Button variant="secondary" onClick={() => setDisputing(true)}>Raise dispute</Button>
        <Button className="flex-1" disabled={!valid || (rejected > 0 && !reason.trim()) || receive.isPending} onClick={() => receive.mutate(undefined)}>
          {receive.isPending ? "Confirming…" : "Confirm receipt"}
        </Button>
      </div>
    </div>
  );
}

export function OrdersView() {
  const q = useKs<Order[]>("buyer/orders");
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("all");
  const [selected, setSelected] = useState<string | null>(useSearchParams().get("order"));
  const [notice, setNotice] = useState<string | null>(null);
  const confirm = useKsMutation<string>((n) => ({ path: `buyer/orders/${n}/confirm` }), { invalidate: ["buyer"], onSuccess: (_d, m) => setNotice(m ?? "Order confirmed.") });

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} />;

  const rows = q.data.filter(TABS.find((t) => t.key === tab)!.test);
  const order = q.data.find((o) => o.number === selected) ?? rows.find(needsAction) ?? rows[0] ?? null;

  return (
    <div className="space-y-6">
      <PageHeader title="Orders" subtitle="One order per farmer. Confirm receipt after weighing to release their payment." />
      <div className="flex gap-2">
        {TABS.map((t) => (
          <Chip key={t.key} active={tab === t.key} onClick={() => setTab(t.key)}>{t.label} <span className="num text-muted">{q.data.filter(t.test).length}</span></Chip>
        ))}
      </div>
      {notice ? <Notice>{notice}</Notice> : null}
      <ErrorNote error={confirm.error} />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card className="overflow-hidden">
          {rows.length === 0 ? <Empty title="No orders here" body="Orders appear when farmers accept your offers." /> : (
            <Table head={["Order", "Farmer", "Quantity", "Amount", "Delivered", "Status"]}>
              {rows.map((o) => (
                <Tr key={o.id} onClick={() => setSelected(o.number)} className={cn("cursor-pointer hover:bg-surface", order?.number === o.number && "bg-primary-subtle/60")}>
                  <Td><p className="font-mono">{o.number}</p><p className="text-caption text-muted">{o.crop}{o.grade ? ` · ${o.grade}` : ""} · {o.demand}</p></Td>
                  <Td><p>{o.farmer.name}</p><p className="text-caption text-muted">{o.farmer.village}</p></Td>
                  <Td className="num font-mono">{formatKg(o.weighed_kg ?? o.quantity_kg)}</Td>
                  <Td className="num font-mono">{formatINR(o.amount)}</Td>
                  <Td>{fmtDate(o.delivered_at)}</Td>
                  <Td><StatusBadge value={o.status} /></Td>
                </Tr>
              ))}
            </Table>
          )}
        </Card>

        {order ? (
          <Card className="h-fit space-y-5 p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-body-sm">{order.number}</p>
                <h2 className="font-heading text-h3">{order.farmer.name}</h2>
                <p className="text-caption text-muted">{order.crop} · {order.farmer.village}</p>
              </div>
              <StatusBadge value={order.status} />
            </div>
            <dl className="grid grid-cols-2 gap-3 text-body-sm">
              <div><dt className="text-caption text-muted">Booked</dt><dd className="num font-mono">{formatKg(order.quantity_kg)}</dd></div>
              <div><dt className="text-caption text-muted">Weighed</dt><dd className="num font-mono">{order.weighed_kg !== null ? formatKg(order.weighed_kg) : "—"}</dd></div>
              <div><dt className="text-caption text-muted">Price</dt><dd className="num font-mono">{formatINR(order.price_per_kg, 2)}/kg</dd></div>
              <div><dt className="text-caption text-muted">Picked up</dt><dd>{fmtDateTime(order.picked_up_at)}</dd></div>
              {order.rejected_kg ? <div><dt className="text-caption text-muted">Rejected</dt><dd className="num font-mono">{formatKg(order.rejected_kg)}</dd></div> : null}
              {order.payout_status ? <div><dt className="text-caption text-muted">Farmer payment</dt><dd><StatusBadge value={order.payout_status} /></dd></div> : null}
            </dl>
            {order.status === "delivered" ? (
              <ReceivePanel key={order.number} order={order} onDone={(m) => setNotice(m)} />
            ) : order.status === "pending_confirmation" ? (
              <Button className="w-full" disabled={confirm.isPending} onClick={() => { setNotice(null); confirm.mutate(order.number); }}>Confirm order</Button>
            ) : order.shipment ? (
              <Link href={`/buyer/shipments?shipment=${order.shipment}`} className="block text-body-sm text-primary">Track {order.shipment}</Link>
            ) : null}
          </Card>
        ) : null}
      </div>
    </div>
  );
}
