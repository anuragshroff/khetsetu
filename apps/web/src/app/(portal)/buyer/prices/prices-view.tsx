"use client";

// B12 · Market prices
import { BadgeIndianRupee, TrendingUp } from "lucide-react";
import { useState } from "react";
import { Badge, Card, Chip, CropThumb, Empty, ErrorNote, Loading, PageHeader, SearchInput, Table, Td, Tr } from "@/components/ui";
import { useKs } from "@/lib/api";
import { daysSince, fmtDate, formatINR } from "@/lib/format";
import type { Prices } from "@/lib/types";

export function PricesView() {
  const [crop, setCrop] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const q = useKs<Prices>(`buyer/prices${crop ? `?crop=${crop}` : ""}`, { placeholderData: (prev) => prev });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} />;
  const p = q.data;
  const l = p.landed;
  const mandiLanded = l?.mandi_modal != null ? l.mandi_modal + (l.mandi_handling ?? 0) : null;
  const saving = l?.pool_per_kg != null && mandiLanded != null ? mandiLanded - l.pool_per_kg : null;
  const query = search.trim().toLowerCase();
  const mandis = query
    ? p.mandis.filter((m) => `${m.name} ${m.source ?? ""}`.toLowerCase().includes(query))
    : p.mandis;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Market prices"
        subtitle="Mandi rates around your delivery point, with source and freshness, against what pooled supply lands at."
        actions={<SearchInput value={search} onChange={setSearch} placeholder="Search mandis, sources..." />}
      />
      <div className="flex flex-wrap gap-2">
        {p.crops.map((c) => <Chip key={c.code} active={p.crop.code === c.code} onClick={() => setCrop(c.code)}>{c.name}</Chip>)}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
            <div className="flex items-center gap-3">
              <CropThumb code={p.crop.code} name={p.crop.name} />
              <div>
                <h2 className="flex items-center gap-2 font-heading text-h3 font-semibold tracking-tight text-fg">
                  <TrendingUp size={18} strokeWidth={1.75} className="text-primary" />
                  {p.crop.name} · mandi rates
                </h2>
                <p className="mt-0.5 text-caption text-muted">Prices older than {p.stale_after_days} days are marked stale.</p>
              </div>
            </div>
          </div>
          {mandis.length === 0 ? <Empty title="No recent mandi rates" body={p.mandis.length === 0 ? "We will show prices here as soon as the next AGMARKNET update arrives." : "No mandis match your search."} /> : (
            <Table head={["Mandi", "Modal", "Min – max", "Observed", "Source", "Freshness"]}>
              {mandis.map((m) => {
                const age = daysSince(m.observed_at);
                const stale = age !== null && age > p.stale_after_days;
                return (
                  <Tr key={m.market_id} className="group/row transition-colors duration-150 hover:bg-primary-subtle/45">
                    <Td>
                      <p className="font-medium text-fg transition-colors duration-150 group-hover/row:text-primary">{m.name}</p>
                      <p className="text-caption text-muted">{m.km !== null ? `${Math.round(m.km)} km from your DC` : ""}</p>
                    </Td>
                    <Td className="num font-mono font-medium text-fg">{formatINR(m.modal, 2)}/kg</Td>
                    <Td className="num font-mono text-muted">{m.min !== null && m.max !== null ? `${formatINR(m.min, 2)} – ${formatINR(m.max, 2)}` : "—"}</Td>
                    <Td className="text-muted">{fmtDate(m.observed_at)}</Td>
                    <Td className="text-muted">{m.source ?? "—"}</Td>
                    <Td>{stale ? <Badge tone="warning" dot>Stale · {age} days</Badge> : <Badge tone="success" dot>Fresh</Badge>}</Td>
                  </Tr>
                );
              })}
            </Table>
          )}
        </Card>
        <Card className="h-fit space-y-4 p-5">
          <h2 className="flex items-center gap-2 font-heading text-h3 font-semibold tracking-tight text-fg">
            <BadgeIndianRupee size={18} strokeWidth={1.75} className="text-primary" />
            Landed cost vs mandi
          </h2>
          {l && l.pool_per_kg != null && mandiLanded != null ? (
            <>
              <dl className="space-y-2.5 rounded-xl border border-border/70 bg-surface/60 p-3.5 text-body-sm">
                <div className="flex justify-between"><dt className="text-muted">Pooled from farms</dt><dd className="num font-mono font-medium text-primary">{formatINR(l.pool_per_kg, 2)}/kg</dd></div>
                <div className="flex justify-between"><dt className="text-muted">{l.mandi} modal + handling</dt><dd className="num font-mono font-medium text-fg">{formatINR(mandiLanded, 2)}/kg</dd></div>
              </dl>
              {saving !== null ? (
                <p className={`rounded-xl p-3 text-body-sm font-medium ${saving >= 0 ? "bg-success-subtle text-on-success-subtle" : "bg-warning-subtle text-on-warning-subtle"}`}>
                  {saving >= 0 ? `${formatINR(saving, 2)}/kg below buying at ${l.mandi}` : `${formatINR(-saving, 2)}/kg above ${l.mandi} today`}
                </p>
              ) : null}
              <p className="text-caption text-muted">Pooled cost is your recent price plus the shared truck per kg. Mandi side adds commission, hamali and local cartage.</p>
            </>
          ) : <p className="text-body-sm text-muted">We need a mandi rate and a recent pooled order of this crop to compare.</p>}
          {p.mandis[0] ? <p className="text-caption text-muted">Last fetched {fmtDate(p.mandis[0].fetched_at)}</p> : null}
        </Card>
      </div>
    </div>
  );
}
