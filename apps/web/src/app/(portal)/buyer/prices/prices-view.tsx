"use client";

// B12 · Market prices
import { useState } from "react";
import { Badge, Card, CardHeader, Chip, Empty, ErrorNote, Loading, PageHeader, Table, Td, Tr } from "@/components/ui";
import { useKs } from "@/lib/api";
import { daysSince, fmtDate, formatINR } from "@/lib/format";
import type { Prices } from "@/lib/types";

export function PricesView() {
  const [crop, setCrop] = useState<string | null>(null);
  const q = useKs<Prices>(`buyer/prices${crop ? `?crop=${crop}` : ""}`, { placeholderData: (prev) => prev });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} />;
  const p = q.data;
  const l = p.landed;
  const mandiLanded = l?.mandi_modal != null ? l.mandi_modal + (l.mandi_handling ?? 0) : null;
  const saving = l?.pool_per_kg != null && mandiLanded != null ? mandiLanded - l.pool_per_kg : null;

  return (
    <div className="space-y-6">
      <PageHeader title="Market prices" subtitle="Mandi rates around your delivery point, with source and freshness, against what pooled supply lands at." />
      <div className="flex flex-wrap gap-2">
        {p.crops.map((c) => <Chip key={c.code} active={p.crop.code === c.code} onClick={() => setCrop(c.code)}>{c.name}</Chip>)}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden">
          <CardHeader title={`${p.crop.name} · mandi rates`} subtitle={`Prices older than ${p.stale_after_days} days are marked stale.`} />
          {p.mandis.length === 0 ? <Empty title="No recent mandi rates" body="We will show prices here as soon as the next AGMARKNET update arrives." /> : (
            <Table head={["Mandi", "Modal", "Min – max", "Observed", "Source", "Freshness"]}>
              {p.mandis.map((m) => {
                const age = daysSince(m.observed_at);
                const stale = age !== null && age > p.stale_after_days;
                return (
                  <Tr key={m.market_id}>
                    <Td><p>{m.name}</p><p className="text-caption text-muted">{m.km !== null ? `${Math.round(m.km)} km from your DC` : ""}</p></Td>
                    <Td className="num font-mono">{formatINR(m.modal, 2)}/kg</Td>
                    <Td className="num font-mono text-muted">{m.min !== null && m.max !== null ? `${formatINR(m.min, 2)} – ${formatINR(m.max, 2)}` : "—"}</Td>
                    <Td>{fmtDate(m.observed_at)}</Td>
                    <Td>{m.source ?? "—"}</Td>
                    <Td>{stale ? <Badge tone="warning">Stale · {age} days</Badge> : <Badge tone="success">Fresh</Badge>}</Td>
                  </Tr>
                );
              })}
            </Table>
          )}
        </Card>
        <Card className="h-fit space-y-4 p-5">
          <h2 className="font-heading text-h3">Landed cost vs mandi</h2>
          {l && l.pool_per_kg != null && mandiLanded != null ? (
            <>
              <dl className="space-y-3 text-body-sm">
                <div className="flex justify-between"><dt className="text-muted">Pooled from farms</dt><dd className="num font-mono">{formatINR(l.pool_per_kg, 2)}/kg</dd></div>
                <div className="flex justify-between"><dt className="text-muted">{l.mandi} modal + handling</dt><dd className="num font-mono">{formatINR(mandiLanded, 2)}/kg</dd></div>
              </dl>
              {saving !== null ? (
                <p className={`rounded-m p-3 text-body-sm ${saving >= 0 ? "bg-success-subtle text-on-success-subtle" : "bg-warning-subtle text-on-warning-subtle"}`}>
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
