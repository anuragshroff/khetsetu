"use client";

// B10 · Find produce
import { MapPin, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Card, Chip, Empty, ErrorNote, Field, Input, Loading, PageHeader, Select, Table, Td, Tr } from "@/components/ui";
import { useKs } from "@/lib/api";
import { fmtDate, formatINR, formatKg } from "@/lib/format";
import type { Supply } from "@/lib/types";

export function FindProduceView() {
  const [crop, setCrop] = useState("TOM");
  const [radius, setRadius] = useState(250);
  const [grade, setGrade] = useState<"any" | "A" | "B">("any");
  const [readyBy, setReadyBy] = useState("");
  const [forecasts, setForecasts] = useState(true);
  const qs = new URLSearchParams({ crop, radius: String(radius), grade, forecasts: forecasts ? "1" : "0", ...(readyBy ? { ready_by: readyBy } : {}) });
  const q = useKs<Supply>(`buyer/supply?${qs}`, { placeholderData: (prev) => prev });

  return (
    <div className="space-y-6">
      <PageHeader title="Find produce" subtitle="Verified lots and harvest forecasts near your delivery point, with landed cost." actions={<Link href="/buyer/requirements/new"><Button><Plus size={16} /> Post requirement</Button></Link>} />

      <div className="flex flex-wrap gap-2">
        {(q.data?.crops ?? [{ code: "TOM", name: "Tomato" }]).map((c) => (
          <Chip key={c.code} active={crop === c.code} onClick={() => setCrop(c.code)}>{c.name}</Chip>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <Field label="Within" className="w-40">
          <Select value={radius} onChange={(e) => setRadius(Number(e.target.value))}>{[50, 100, 150, 250, 400].map((r) => <option key={r} value={r}>{r} km</option>)}</Select>
        </Field>
        <Field label="Ready by" className="w-44"><Input type="date" value={readyBy} onChange={(e) => setReadyBy(e.target.value)} /></Field>
        <div className="flex gap-2 pb-1">
          {(["any", "A", "B"] as const).map((g) => <Chip key={g} active={grade === g} onClick={() => setGrade(g)}>{g === "any" ? "Any grade" : `Grade ${g}`}</Chip>)}
        </div>
        <label className="flex items-center gap-2 pb-3 text-body-sm"><input type="checkbox" checked={forecasts} onChange={(e) => setForecasts(e.target.checked)} className="size-4 accent-[var(--ks-primary)]" /> Include harvest forecasts</label>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Card className="overflow-hidden">
          {q.isPending ? <Loading /> : q.isError ? <ErrorNote error={q.error} className="m-5" /> : q.data.rows.length === 0 ? (
            <Empty title={`No ${q.data.crop.name.toLowerCase()} within ${q.data.radius} km`} body="Widen the radius, or post a requirement: farmers who register a harvest later are matched automatically." />
          ) : (
            <Table head={["Supplier", "Grade", "Quantity", "Ready", "Distance", "Landed / kg"]}>
              {q.data.rows.map((r) => (
                <Tr key={r.id}>
                  <Td><p>{r.supplier}</p><p className="text-caption text-muted">{r.village}{r.fpo ? ` · ${r.fpo}` : ""}</p></Td>
                  <Td>{r.grade ?? "—"}</Td>
                  <Td className="num font-mono">{formatKg(r.kg)} {r.kind === "forecast" ? <Badge tone="info">Forecast</Badge> : <Badge tone="success">Ready lot</Badge>}</Td>
                  <Td>{fmtDate(r.ready)}</Td>
                  <Td className="num">{r.distance_km !== null ? `${Math.round(r.distance_km)} km` : "—"}</Td>
                  <Td className="num font-mono">{r.landed_per_kg !== null ? formatINR(r.landed_per_kg, 2) : <span className="text-muted">On offer</span>}</Td>
                </Tr>
              ))}
            </Table>
          )}
        </Card>

        {q.data ? (
          <Card className="h-fit space-y-4 p-5">
            <h2 className="font-heading text-h3">Supply near you</h2>
            <p className="flex items-center gap-1 text-caption text-muted"><MapPin size={12} /> {q.data.delivery_location} · {q.data.radius} km</p>
            <p className="num font-heading text-h2">{formatKg(q.data.summary.kg)}</p>
            <dl className="space-y-2 text-body-sm">
              <div className="flex justify-between"><dt className="text-muted">Ready lots</dt><dd className="num font-mono">{formatKg(q.data.summary.ready_kg)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Forecast harvests</dt><dd className="num font-mono">{formatKg(q.data.summary.forecast_kg)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Suppliers</dt><dd className="num font-mono">{q.data.summary.suppliers}</dd></div>
            </dl>
            {q.data.open_demands.length > 0 ? (
              <div className="rounded-m bg-surface p-3 text-body-sm">
                <p className="text-caption text-muted">Your open {q.data.crop.name.toLowerCase()} requirements</p>
                {q.data.open_demands.map((d) => (
                  <Link key={d.reference} href={`/buyer/matches?ref=${d.reference}`} className="mt-1 flex justify-between hover:text-primary"><span>{d.reference}</span><span className="num">{formatKg(d.kg)} by {fmtDate(d.deliver_by)}</span></Link>
                ))}
              </div>
            ) : null}
            <Link href="/buyer/requirements/new"><Button className="w-full">Request this supply</Button></Link>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
