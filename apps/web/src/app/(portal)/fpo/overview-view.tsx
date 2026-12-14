"use client";

// P1 · FPO overview
import Link from "next/link";
import { Badge, Button, Card, CardHeader, Empty, ErrorNote, Loading, PageHeader, Progress, StatCard, StatusBadge, Table, Td, Tr } from "@/components/ui";
import { useKs } from "@/lib/api";
import { fmtDate, formatKg } from "@/lib/format";
import type { FpoOverview } from "@/lib/types";

export function FpoOverviewView() {
  const q = useKs<FpoOverview>("fpo/overview");
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} />;
  const { organization: org, stats, supply_vs_demand: svd, requirements, members_without_forecast: missing, window_days } = q.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={org.name}
        subtitle={`Next ${window_days} days of member harvests against buyer demand${org.district ? ` in ${org.district}` : ""}.`}
        actions={<Link href="/fpo/members"><Button>Log a forecast</Button></Link>}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Members" value={String(stats.members)} note={`${stats.active_members} with a forecast or lot`} />
        <StatCard label="Forecast supply" value={formatKg(stats.forecast_kg)} note={`${stats.forecasts} harvests registered`} />
        <StatCard label="Matched to buyers" value={formatKg(stats.matched_kg)} note={stats.forecast_kg ? `${Math.round((stats.matched_kg / stats.forecast_kg) * 100)}% of forecast` : "—"} trend={stats.matched_kg ? "up" : undefined} />
        <StatCard label="Needs action" value={String(stats.actions)} note={`${stats.pending_orders} orders · ${stats.pending_shipments} truck approvals`} />
      </div>
      {missing > 0 ? (
        <p className="rounded-m bg-warning-subtle px-4 py-3 text-body-sm text-on-warning-subtle">
          {missing} {missing === 1 ? "member has" : "members have"} no harvest forecast. <Link href="/fpo/members" className="underline">Log one for them</Link> so buyers can see the supply.
        </p>
      ) : null}
      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="overflow-hidden">
          <CardHeader title="Supply vs demand" subtitle="By crop, over the window" />
          {svd.length === 0 ? <Empty title="No forecasts or demand yet" /> : (
            <Table head={["Crop", "Forecast", "Buyer demand", "Matched", "Position"]}>
              {svd.map((r) => (
                <Tr key={r.crop}>
                  <Td>{r.crop}</Td>
                  <Td className="num font-mono">{formatKg(r.forecast_kg)}</Td>
                  <Td className="num font-mono">{formatKg(r.demand_kg)}</Td>
                  <Td className="num font-mono">{formatKg(r.matched_kg)}</Td>
                  <Td>
                    {r.position_kg < 0 ? <Badge tone="warning">Short {formatKg(-r.position_kg)}</Badge> : r.position_kg > 0 ? <Badge tone="info">Surplus {formatKg(r.position_kg)}</Badge> : <Badge tone="success">Balanced</Badge>}
                  </Td>
                </Tr>
              ))}
            </Table>
          )}
        </Card>
        <Card className="overflow-hidden">
          <CardHeader title="Buyer requirements to fill" subtitle="Open demand your members can supply" />
          {requirements.length === 0 ? <Empty title="No open requirements" /> : (
            <Table head={["Buyer", "Crop", "By", "Pooled", "Status"]}>
              {requirements.map((r) => (
                <Tr key={r.reference}>
                  <Td><p>{r.buyer}</p><p className="text-caption text-muted">{r.reference}{r.short_kg > 0 ? ` · short ${formatKg(r.short_kg)}` : ""}</p></Td>
                  <Td>{r.crop} · <span className="num font-mono">{formatKg(r.kg)}</span></Td>
                  <Td>{fmtDate(r.deliver_by)}</Td>
                  <Td><Progress value={r.pooled_percent} /></Td>
                  <Td><StatusBadge value={r.status} /></Td>
                </Tr>
              ))}
            </Table>
          )}
        </Card>
      </div>
    </div>
  );
}
