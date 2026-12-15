"use client";

// B1 · Dashboard
import { CheckCircle2, CircleDollarSign, ClipboardList, Clock, Package, Plus, Sprout, Truck, Users } from "lucide-react";
import Link from "next/link";
import { Button, Card, CardHeader, Empty, ErrorNote, Loading, PageHeader, Progress, StatCard, StatusBadge, Table, Td, Tr } from "@/components/ui";
import { useKs } from "@/lib/api";
import { fmtDate, fmtDateTime, formatINR, formatKg } from "@/lib/format";
import type { BuyerDashboard, Delivery } from "@/lib/types";

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", hourCycle: "h23" }).format(new Date()));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function deliveryLine(d: Delivery) {
  if (d.status === "delivered") return { icon: CheckCircle2, tone: "bg-success-subtle text-on-success-subtle", meta: `Delivered ${fmtDateTime(d.delivered_at)} · ${d.to ?? ""}` };
  if (d.status === "in_transit" || d.status === "picked_up") return { icon: Truck, tone: "bg-neutral-subtle text-fg", meta: `${d.from ?? "Hub"} → ${d.to ?? "DC"} · ETA ${fmtDateTime(d.expected_delivery)}` };
  if (d.status === "quoting" || d.status === "proposed") return { icon: Clock, tone: "bg-warning-subtle text-on-warning-subtle", meta: `Waiting for transport quotes · pickup ${fmtDate(d.pickup_at)}` };
  return { icon: Package, tone: "bg-success-subtle text-on-success-subtle", meta: `Pickup ${fmtDateTime(d.pickup_at)} · ${d.from ?? ""}` };
}

export function DashboardView() {
  const q = useKs<BuyerDashboard>("buyer/dashboard");
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} />;
  const { buyer, stats, requirements, deliveries } = q.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting()}, ${buyer.short}`}
        subtitle={stats.needed_kg > 0 ? `${stats.secured_percent}% of your open supply is already secured from ${stats.farmers_matched} farmers.` : "Post a requirement and we will pool farmers for it."}
        actions={<Link href="/buyer/requirements/new"><Button><Plus size={16} /> Post requirement</Button></Link>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Open requirements" value={String(stats.open_requirements)} note={`${stats.closing_this_week} closing this week`} icon={<ClipboardList size={18} strokeWidth={1.75} />} />
        <StatCard label="Supply secured" value={formatKg(stats.secured_kg)} note={`${stats.secured_percent}% of ${formatKg(stats.needed_kg)} needed`} trend={stats.secured_percent > 0 ? "up" : undefined} icon={<Sprout size={18} strokeWidth={1.75} />} />
        <StatCard label="Farmers matched" value={String(stats.farmers_matched)} note={`Across ${stats.villages} ${stats.villages === 1 ? "village" : "villages"}`} icon={<Users size={18} strokeWidth={1.75} />} />
        <StatCard label="Avg landed cost" value={stats.avg_landed_per_kg ? `${formatINR(stats.avg_landed_per_kg, 2)} / kg` : "—"} note={`Produce + transport, ${stats.orders} orders`} icon={<CircleDollarSign size={18} strokeWidth={1.75} />} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden">
          <CardHeader title="Active requirements" action={<Link href="/buyer/requirements" className="text-body-sm font-medium text-primary hover:underline">View all</Link>} />
          {requirements.length === 0 ? (
            <Empty title="No requirements yet" body="Tell us the crop, quantity and date. Farmers nearby get an offer with their take-home price." />
          ) : (
            <Table head={["Crop", "Quantity", "Needed by", "Pooled supply", "Status"]}>
              {requirements.map((r) => (
                <Tr key={r.id} className="hover:bg-surface/70">
                  <Td>
                    <Link href={r.status === "draft" ? "/buyer/requirements" : `/buyer/matches?ref=${r.reference}`} className="group block">
                      <p className="font-medium text-fg group-hover:text-primary">{r.crop.name}{r.variety ? ` · ${r.variety}` : ""}</p>
                      <p className="text-caption text-muted">{r.grade ? `Grade ${r.grade} · ` : ""}{r.reference}</p>
                    </Link>
                  </Td>
                  <Td className="num font-mono font-medium text-fg">{formatKg(r.quantity_kg)}</Td>
                  <Td className="text-muted">{fmtDate(r.deliver_by)}</Td>
                  <Td><Progress value={r.pooled_percent} /></Td>
                  <Td><StatusBadge value={r.status} /></Td>
                </Tr>
              ))}
            </Table>
          )}
        </Card>

        <Card className="h-fit space-y-4 p-5">
          <h2 className="font-heading text-h3 font-semibold tracking-tight text-fg">Upcoming deliveries</h2>
          {deliveries.length === 0 ? <p className="text-body-sm text-muted">Shipments appear here once a pool is confirmed.</p> : null}
          <div className="space-y-2">
            {deliveries.map((d) => {
              const { icon: Icon, tone, meta } = deliveryLine(d);
              return (
                <Link key={d.number} href={d.status === "quoting" ? `/buyer/transport?shipment=${d.number}` : `/buyer/shipments?shipment=${d.number}`} className="-mx-2 flex items-start gap-3 rounded-lg p-2 transition-colors hover:bg-surface">
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${tone}`}><Icon size={18} strokeWidth={1.75} /></span>
                  <div className="min-w-0">
                    <p className="text-body-sm font-medium text-fg">{d.crop} · {formatKg(d.kg)} ({d.farmers} {d.farmers === 1 ? "farmer" : "farmers"})</p>
                    <p className="mt-0.5 text-caption text-muted">{meta}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
