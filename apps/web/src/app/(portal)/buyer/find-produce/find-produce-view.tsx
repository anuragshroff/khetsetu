"use client";

// B10 · Find produce
import { MapPin, Plus, Search, Sprout } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Avatar, Badge, Button, Card, Chip, CropThumb, Empty, ErrorNote, Field, Input, Loading, PageHeader, SearchInput, Select, Table, Td, Tr, initialsOf } from "@/components/ui";
import { useKs } from "@/lib/api";
import { fmtDate, formatINR, formatKg } from "@/lib/format";
import type { Supply } from "@/lib/types";

export function FindProduceView() {
  const [crop, setCrop] = useState("TOM");
  const [radius, setRadius] = useState(250);
  const [grade, setGrade] = useState<"any" | "A" | "B">("any");
  const [readyBy, setReadyBy] = useState("");
  const [forecasts, setForecasts] = useState(true);
  const [search, setSearch] = useState("");
  const qs = new URLSearchParams({ crop, radius: String(radius), grade, forecasts: forecasts ? "1" : "0", ...(readyBy ? { ready_by: readyBy } : {}) });
  const q = useKs<Supply>(`buyer/supply?${qs}`, { placeholderData: (prev) => prev });

  const query = search.trim().toLowerCase();
  const rows = (q.data?.rows ?? []).filter((r) =>
    !query || `${r.supplier} ${r.village ?? ""} ${r.fpo ?? ""} ${r.grade ?? ""}`.toLowerCase().includes(query),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Find produce"
        subtitle="Verified lots and harvest forecasts near your delivery point, with landed cost."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <SearchInput value={search} onChange={setSearch} placeholder="Search suppliers, villages..." />
            <Link href="/buyer/requirements/new"><Button><Plus size={16} /> Post requirement</Button></Link>
          </div>
        }
      />

      <Card className="space-y-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(q.data?.crops ?? [{ code: "TOM", name: "Tomato" }]).map((c) => (
            <Chip key={c.code} active={crop === c.code} onClick={() => setCrop(c.code)}>{c.name}</Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-4 border-t border-border/70 pt-3">
          <Field label="Within" className="w-40">
            <Select value={radius} onChange={(e) => setRadius(Number(e.target.value))}>{[50, 100, 150, 250, 400].map((r) => <option key={r} value={r}>{r} km</option>)}</Select>
          </Field>
          <Field label="Ready by" className="w-44"><Input type="date" value={readyBy} onChange={(e) => setReadyBy(e.target.value)} /></Field>
          <div className="flex gap-2 pb-1">
            {(["any", "A", "B"] as const).map((g) => <Chip key={g} active={grade === g} onClick={() => setGrade(g)}>{g === "any" ? "Any grade" : `Grade ${g}`}</Chip>)}
          </div>
          <label className="flex cursor-pointer items-center gap-2 pb-2.5 text-body-sm text-fg">
            <input type="checkbox" checked={forecasts} onChange={(e) => setForecasts(e.target.checked)} className="size-4 accent-[var(--ks-primary)]" />
            Include harvest forecasts
          </label>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
            <h2 className="flex items-center gap-2 font-heading text-h3 font-semibold tracking-tight text-fg">
              {q.data ? <CropThumb code={q.data.crop.code} name={q.data.crop.name} className="size-8" /> : <Sprout size={18} className="text-primary" />}
              <span>{q.data ? `${q.data.crop.name} supply` : "Available supply"}</span>
            </h2>
            {q.data ? <Badge tone="neutral">{rows.length} {rows.length === 1 ? "lot" : "lots"}</Badge> : null}
          </div>
          {q.isPending ? <Loading /> : q.isError ? <ErrorNote error={q.error} className="m-5" /> : rows.length === 0 ? (
            <Empty title={`No ${q.data.crop.name.toLowerCase()} within ${q.data.radius} km`} body="Widen the radius, clear your search, or post a requirement: farmers who register a harvest later are matched automatically." />
          ) : (
            <Table head={["Supplier", "Grade", "Quantity", "Ready", "Distance", "Landed / kg"]}>
              {rows.map((r) => (
                <Tr key={r.id} className="group/row transition-colors duration-150 hover:bg-primary-subtle/45">
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar initials={initialsOf(r.supplier)} className="transition-transform duration-150 group-hover/row:scale-105" />
                      <div>
                        <p className="font-medium text-fg transition-colors duration-150 group-hover/row:text-primary">{r.supplier}</p>
                        <p className="text-caption text-muted">{r.village ?? "—"}{r.fpo ? ` · ${r.fpo}` : ""}</p>
                      </div>
                    </div>
                  </Td>
                  <Td>{r.grade ? <Badge tone="neutral">Grade {r.grade}</Badge> : "—"}</Td>
                  <Td className="num font-mono font-medium text-fg">
                    <div className="flex flex-wrap items-center gap-2">
                      <span>{formatKg(r.kg)}</span>
                      {r.kind === "forecast" ? <Badge tone="info" dot>Forecast</Badge> : <Badge tone="success" dot>Ready lot</Badge>}
                    </div>
                  </Td>
                  <Td className="text-muted">{fmtDate(r.ready)}</Td>
                  <Td className="num text-muted">{r.distance_km !== null ? `${Math.round(r.distance_km)} km` : "—"}</Td>
                  <Td className="num font-mono font-medium text-fg">{r.landed_per_kg !== null ? formatINR(r.landed_per_kg, 2) : <span className="font-sans font-normal text-muted">On offer</span>}</Td>
                </Tr>
              ))}
            </Table>
          )}
        </Card>

        {q.data ? (
          <Card className="h-fit space-y-4 p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-primary">
                <Search size={16} strokeWidth={1.75} />
              </span>
              <h2 className="font-heading text-h3 font-semibold tracking-tight text-fg">Supply near you</h2>
            </div>
            <p className="flex items-center gap-1.5 text-caption text-muted"><MapPin size={13} /> {q.data.delivery_location} · {q.data.radius} km</p>
            <p className="num font-heading text-h1 font-semibold tracking-tight text-primary">{formatKg(q.data.summary.kg)}</p>
            <dl className="space-y-2.5 rounded-xl border border-border/70 bg-surface/60 p-3.5 text-body-sm">
              <div className="flex justify-between"><dt className="text-muted">Ready lots</dt><dd className="num font-mono font-medium text-fg">{formatKg(q.data.summary.ready_kg)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Forecast harvests</dt><dd className="num font-mono font-medium text-fg">{formatKg(q.data.summary.forecast_kg)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Suppliers</dt><dd className="num font-mono font-medium text-fg">{q.data.summary.suppliers}</dd></div>
            </dl>
            {q.data.open_demands.length > 0 ? (
              <div className="space-y-2">
                <p className="text-caption font-medium text-muted">Your open {q.data.crop.name.toLowerCase()} requirements</p>
                {q.data.open_demands.map((d) => (
                  <Link
                    key={d.reference}
                    href={`/buyer/matches?ref=${d.reference}`}
                    className="group flex items-center justify-between rounded-xl border border-border/80 bg-surface-raised p-3 text-body-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:bg-surface/60 hover:shadow-xs"
                  >
                    <span className="font-medium text-fg transition-colors group-hover:text-primary">{d.reference}</span>
                    <span className="num text-caption text-muted">{formatKg(d.kg)} by {fmtDate(d.deliver_by)}</span>
                  </Link>
                ))}
              </div>
            ) : null}
            <Link href="/buyer/requirements/new" className="block"><Button className="w-full">Request this supply</Button></Link>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
