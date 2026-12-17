"use client";

// B1 · Dashboard
import {
  CalendarClock, CheckCircle2, ClipboardList, Clock, Download, IndianRupee, Leaf,
  MoreVertical, Package, Plus, SlidersHorizontal, Sprout, Truck, User, Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, Card, CropThumb, Empty, ErrorNote, Loading, Progress, SearchInput, StatCard, StatusBadge, Table, Td, Tr, UnderlineTabs } from "@/components/ui";
import { useKs } from "@/lib/api";
import { cn, fmtDate, fmtDateTime, formatINR, formatKg } from "@/lib/format";
import type { BuyerDashboard, Delivery, Demand } from "@/lib/types";

type RequirementTab = "all" | "in_progress" | "secured";

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", hourCycle: "h23" }).format(new Date()));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function deliveryLine(d: Delivery) {
  if (d.status === "delivered") return { icon: CheckCircle2, tone: "bg-success-subtle text-on-success-subtle", meta: `Delivered ${fmtDateTime(d.delivered_at)}${d.to ? ` · ${d.to}` : ""}` };
  if (d.status === "in_transit" || d.status === "picked_up") return { icon: Truck, tone: "bg-neutral-subtle text-fg", meta: `${d.from ?? "Hub"} → ${d.to ?? "DC"} · ETA ${fmtDateTime(d.expected_delivery)}` };
  if (d.status === "quoting" || d.status === "proposed") return { icon: Clock, tone: "bg-warning-subtle text-on-warning-subtle", meta: `Waiting for transport quotes · pickup ${fmtDate(d.pickup_at)}${d.from ? ` · ${d.from}` : ""}` };
  return { icon: Package, tone: "bg-success-subtle text-on-success-subtle", meta: `Pickup ${fmtDateTime(d.pickup_at)}${d.from ? ` · ${d.from}` : ""}` };
}

function csvCell(value: string | number | null | undefined) {
  const s = String(value ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function exportRequirementsCsv(rows: Demand[]) {
  const header = ["Reference", "Crop", "Variety", "Grade", "Quantity (kg)", "Pooled (%)", "Needed by", "Status"];
  const lines = [
    header.join(","),
    ...rows.map((r) =>
      [r.reference, r.crop.name, r.variety ?? "", r.grade ?? "", r.quantity_kg, r.pooled_percent, r.deliver_by, r.status]
        .map(csvCell)
        .join(","),
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "active-requirements.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export function DashboardView() {
  const q = useKs<BuyerDashboard>("buyer/dashboard");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<RequirementTab>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [filterOpen, setFilterOpen] = useState(false);

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} />;
  const { buyer, stats, requirements, deliveries } = q.data;

  const query = search.trim().toLowerCase();
  const searchedRequirements = query
    ? requirements.filter((r) =>
        `${r.crop.name} ${r.variety ?? ""} ${r.grade ?? ""} ${r.reference}`.toLowerCase().includes(query),
      )
    : requirements;

  const inProgressCount = searchedRequirements.filter((r) => r.status !== "fulfilled").length;
  const securedCount = searchedRequirements.filter((r) => r.status === "fulfilled").length;

  const visibleRequirements = searchedRequirements.filter((r) => {
    if (tab === "in_progress" && r.status === "fulfilled") return false;
    if (tab === "secured" && r.status !== "fulfilled") return false;
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    return true;
  });

  const visibleDeliveries = query
    ? deliveries.filter((d) => `${d.crop} ${d.number} ${d.from ?? ""} ${d.to ?? ""}`.toLowerCase().includes(query))
    : deliveries;

  const statuses = Array.from(new Set(requirements.map((r) => r.status)));
  const openRatio = requirements.length > 0 ? Math.min(100, Math.round((stats.open_requirements / requirements.length) * 100)) : 0;
  const primaryHub = deliveries.find((d) => d.from)?.from;
  const avatarCount = Math.min(stats.farmers_matched, 4);
  const avatarTones = [
    "bg-[#e3f6e8] text-[#166534]",
    "bg-[#fef3db] text-[#9a5b13]",
    "bg-[#e6f0fe] text-[#1d4ed8]",
    "bg-[#eaf0eb] text-[#142219]",
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 font-heading text-h1 font-semibold tracking-tight text-fg">
            <span>{greeting()}, {buyer.short}</span>
            <Leaf size={20} strokeWidth={2} className="text-primary" aria-hidden="true" />
          </h1>
          <p className="mt-1 text-body-sm text-muted">
            {stats.needed_kg > 0
              ? `${stats.secured_percent}% of your open supply is already secured from ${stats.farmers_matched} ${stats.farmers_matched === 1 ? "farmer" : "farmers"}${primaryHub ? ` · ${primaryHub}` : ""}.`
              : "Post a requirement and we will pool farmers for it."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput value={search} onChange={setSearch} placeholder="Search requirements, crops..." ariaLabel="Search requirements or crops" />
          <Button variant="secondary" onClick={() => exportRequirementsCsv(visibleRequirements)} disabled={visibleRequirements.length === 0}>
            <Download size={15} /> Export CSV
          </Button>
          <Link href="/buyer/requirements/new">
            <Button><Plus size={16} /> Post requirement</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Open requirements"
          value={String(stats.open_requirements)}
          note={`${stats.closing_this_week} closing this week`}
          notePill
          progress={openRatio}
          icon={<ClipboardList size={18} strokeWidth={1.75} />}
        />
        <StatCard
          label="Supply secured"
          value={formatKg(stats.secured_kg)}
          valueClassName="text-primary"
          note={`${stats.secured_percent}% of ${formatKg(stats.needed_kg)} needed`}
          trend={stats.secured_percent > 0 ? "up" : undefined}
          progress={stats.secured_percent}
          icon={<Sprout size={18} strokeWidth={1.75} />}
        />
        <StatCard
          label="Farmers matched"
          value={String(stats.farmers_matched)}
          note={`Across ${stats.villages} ${stats.villages === 1 ? "village" : "villages"}`}
          icon={<Users size={18} strokeWidth={1.75} />}
          footer={
            stats.farmers_matched > 0 ? (
              <div className="flex items-center -space-x-2">
                {Array.from({ length: avatarCount }).map((_, idx) => (
                  <span
                    key={idx}
                    className={cn(
                      "flex size-7 items-center justify-center rounded-full border-2 border-surface-raised shadow-2xs",
                      avatarTones[idx % avatarTones.length],
                    )}
                  >
                    <User size={13} strokeWidth={2} />
                  </span>
                ))}
                {stats.farmers_matched > 4 ? (
                  <span className="flex size-7 items-center justify-center rounded-full border-2 border-surface-raised bg-neutral-subtle text-[10px] font-semibold text-fg">
                    +{stats.farmers_matched - 4}
                  </span>
                ) : null}
              </div>
            ) : null
          }
        />
        <StatCard
          label="Avg landed cost"
          value={
            stats.avg_landed_per_kg ? (
              <>
                {formatINR(stats.avg_landed_per_kg, 2)}
                <span className="text-h3 font-normal text-muted"> / kg</span>
              </>
            ) : (
              "—"
            )
          }
          note={`${stats.orders} ${stats.orders === 1 ? "order" : "orders"}`}
          notePill
          footer={
            stats.vs_mandi ? (
              <p className={cn("text-caption", stats.vs_mandi.saved >= 0 ? "text-primary" : "text-muted")}>
                {stats.vs_mandi.saved >= 0
                  ? `${stats.vs_mandi.percent_below}% below mandi · ${formatINR(stats.vs_mandi.saved)} saved`
                  : `${-stats.vs_mandi.percent_below}% above mandi (${formatINR(stats.vs_mandi.mandi_per_kg, 2)}/kg)`}
              </p>
            ) : (
              <p className="text-caption text-muted">Produce + transport</p>
            )
          }
          icon={<IndianRupee size={18} strokeWidth={1.75} />}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden transition-shadow duration-200 hover:shadow-[0_6px_18px_rgba(15,38,24,0.06)]">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-3">
            <h2 className="flex items-center gap-2 font-heading text-h3 font-semibold tracking-tight text-fg">
              <ClipboardList size={18} strokeWidth={1.75} className="text-primary" />
              Active requirements
            </h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setFilterOpen((v) => !v)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-caption font-medium transition-colors",
                  filterOpen || statusFilter !== "all"
                    ? "border-primary/40 bg-primary-subtle text-primary"
                    : "border-border bg-surface-raised text-fg hover:bg-surface",
                )}
              >
                <SlidersHorizontal size={13} />
                Filter
              </button>
              <Link href="/buyer/requirements" className="text-body-sm font-medium text-primary hover:underline">
                View all
              </Link>
            </div>
          </div>

          <UnderlineTabs
            value={tab}
            onChange={setTab}
            items={[
              { id: "all", label: `All requirements (${searchedRequirements.length})` },
              { id: "in_progress", label: `In progress (${inProgressCount})` },
              { id: "secured", label: `Fully secured (${securedCount})` },
            ]}
          />

          {filterOpen ? (
            <div className="flex flex-wrap items-center gap-1.5 border-b border-border bg-surface/60 px-5 py-2.5">
              <span className="mr-1 text-caption font-medium text-muted">Status:</span>
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
                  statusFilter === "all" ? "bg-primary text-on-primary" : "bg-surface-raised text-muted hover:text-fg",
                )}
              >
                All
              </button>
              {statuses.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] font-medium capitalize transition-colors",
                    statusFilter === s ? "bg-primary text-on-primary" : "bg-surface-raised text-muted hover:text-fg",
                  )}
                >
                  {s.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          ) : null}

          {visibleRequirements.length === 0 ? (
            <Empty
              title={requirements.length === 0 ? "No requirements yet" : "No matching requirements"}
              body={
                requirements.length === 0
                  ? "Tell us the crop, quantity and date. Farmers nearby get an offer with their take-home price."
                  : "Try clearing your search or switching requirement tabs."
              }
            />
          ) : (
            <Table head={["Crop", "Quantity", "Needed by", "Pooled supply", "Status", "Action"]}>
              {visibleRequirements.map((r) => {
                const targetHref = r.status === "draft" ? "/buyer/requirements" : `/buyer/matches?ref=${r.reference}`;
                return (
                  <Tr key={r.id} className="group/row transition-colors duration-150 hover:bg-primary-subtle/45">
                    <Td>
                      <Link href={targetHref} className="flex items-center gap-3">
                        <CropThumb code={r.crop.code} name={r.crop.name} />
                        <div>
                          <p className="font-medium text-fg transition-colors duration-150 group-hover/row:text-primary">
                            {r.crop.name}{r.variety ? ` · ${r.variety}` : ""}
                          </p>
                          <p className="text-caption text-muted">{r.grade ? `Grade ${r.grade} · ` : ""}{r.reference}</p>
                        </div>
                      </Link>
                    </Td>
                    <Td className="num font-mono font-medium text-fg">{formatKg(r.quantity_kg)}</Td>
                    <Td className="text-muted">{fmtDate(r.deliver_by)}</Td>
                    <Td><Progress value={r.pooled_percent} /></Td>
                    <Td><StatusBadge value={r.status} dot /></Td>
                    <Td className="text-right">
                      <Link
                        href={targetHref}
                        aria-label={`Open ${r.reference}`}
                        className="inline-flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-raised hover:text-fg"
                      >
                        <MoreVertical size={16} />
                      </Link>
                    </Td>
                  </Tr>
                );
              })}
            </Table>
          )}
        </Card>

        <Card className="h-fit space-y-4 p-5 transition-shadow duration-200 hover:shadow-[0_6px_18px_rgba(15,38,24,0.06)]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-heading text-h3 font-semibold tracking-tight text-fg">
              <CalendarClock size={18} strokeWidth={1.75} className="text-primary" />
              Upcoming deliveries
            </h2>
            <Link href="/buyer/shipments" className="text-body-sm font-medium text-primary hover:underline">
              View schedule
            </Link>
          </div>
          {visibleDeliveries.length === 0 ? (
            <p className="text-body-sm text-muted">
              {deliveries.length === 0 ? "Shipments appear here once a pool is confirmed." : "No deliveries match your search."}
            </p>
          ) : null}
          <div className="space-y-2.5">
            {visibleDeliveries.map((d) => {
              const { icon: Icon, tone, meta } = deliveryLine(d);
              return (
                <Link
                  key={d.number}
                  href={d.status === "quoting" ? `/buyer/transport?shipment=${d.number}` : `/buyer/shipments?shipment=${d.number}`}
                  className="group flex items-start gap-3 rounded-xl border border-border/80 bg-surface-raised p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:bg-surface/60 hover:shadow-xs"
                >
                  <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-105 ${tone}`}>
                    <Icon size={17} strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-body-sm font-medium text-fg transition-colors duration-150 group-hover:text-primary">
                      {d.crop} · {formatKg(d.kg)} ({d.farmers} {d.farmers === 1 ? "farmer" : "farmers"})
                    </p>
                    <p className="mt-0.5 text-caption text-muted">{meta}</p>
                    <div className="mt-2">
                      <StatusBadge value={d.status} />
                    </div>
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
