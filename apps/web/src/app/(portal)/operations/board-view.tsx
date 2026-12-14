"use client";

// O1 · Consolidation board
import { Sparkles, Truck } from "lucide-react";
import { useState } from "react";
import { Badge, Button, Card, ErrorNote, Loading, Notice, PageHeader, StatusBadge } from "@/components/ui";
import { useKs, useKsMutation } from "@/lib/api";
import { fmtDate, fmtDateTime, formatINR, formatKg } from "@/lib/format";
import type { Board, BoardCard } from "@/lib/types";

const ACCENT: Record<string, string> = { open: "bg-neutral-subtle", matching: "bg-warning-subtle", pooled: "bg-info-subtle", scheduled: "bg-success-subtle" };

function CardBody({ c }: { c: BoardCard }) {
  return (
    <Card className="space-y-2 p-4 shadow-s">
      <div className="flex items-start justify-between gap-2">
        <p className="text-body-sm">{c.title}</p>
        <span className="font-mono text-caption text-muted">{c.reference ?? c.number}</span>
      </div>
      <p className="text-caption text-muted">{c.buyer}{c.route ? ` · ${c.route}` : ""}</p>
      {c.kg !== undefined && c.pooled_kg !== undefined ? (
        <div>
          <div className="h-1.5 overflow-hidden rounded-full bg-neutral-subtle"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (c.pooled_kg / Math.max(1, c.kg)) * 100)}%` }} /></div>
          <p className="num mt-1 text-caption text-muted">{formatKg(c.pooled_kg)} pooled · {c.matches ?? 0} offers out{c.price ? ` · ${formatINR(c.price, 2)}/kg` : ""}</p>
        </div>
      ) : null}
      {c.members?.length ? <p className="text-caption">{c.members.map((m) => `${m.name} ${formatKg(m.kg)}`).join(" · ")}</p> : null}
      <div className="flex flex-wrap items-center gap-2 text-caption text-muted">
        {c.deliver_by ? <span>By {fmtDate(c.deliver_by)}</span> : null}
        {c.pickup_at ? <span>Pickup {fmtDateTime(c.pickup_at)}</span> : null}
        {c.status ? <StatusBadge value={c.status} /> : null}
      </div>
      {c.number && c.quotes !== undefined && !c.vehicle ? (
        <p className="text-caption">{c.quotes} {c.quotes === 1 ? "quote" : "quotes"}{c.best_quote ? ` · best ${formatINR(c.best_quote.amount)} (${c.best_quote.provider})` : ""}</p>
      ) : null}
      {c.vehicle ? <p className="flex items-center gap-1 text-caption"><Truck size={12} /> {c.vehicle}{c.expected_delivery ? ` · ETA ${fmtDateTime(c.expected_delivery)}` : ""}</p> : null}
    </Card>
  );
}

export function BoardView() {
  const q = useKs<Board>("ops/board", { refetchInterval: 60_000 });
  const [notice, setNotice] = useState<string | null>(null);
  const auto = useKsMutation(() => ({ path: "ops/auto-pool" }), { invalidate: ["ops"], onSuccess: (_d, m) => setNotice(m ?? "Auto-pool finished.") });

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} />;
  const { columns, totals } = q.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Consolidation board"
        subtitle={`${totals.requirements} live requirements · ${totals.lots} pooled lots · ${totals.trucks} trucks on the road`}
        actions={<Button onClick={() => { setNotice(null); auto.mutate(undefined); }} disabled={auto.isPending}><Sparkles size={16} /> {auto.isPending ? "Matching…" : "Auto-pool open demand"}</Button>}
      />
      {notice ? <Notice>{notice}</Notice> : null}
      <ErrorNote error={auto.error} />
      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-4">
        {columns.map((col) => (
          <section key={col.key} className="rounded-l bg-surface-raised p-3">
            <header className={`mb-3 flex items-center justify-between rounded-m px-3 py-2 ${ACCENT[col.key] ?? "bg-neutral-subtle"}`}>
              <h2 className="text-body-sm">{col.title}</h2>
              <Badge tone="neutral">{col.cards.length}</Badge>
            </header>
            <div className="space-y-3">
              {col.cards.length === 0 ? <p className="px-2 py-6 text-center text-caption text-muted">Nothing here</p> : col.cards.map((c) => <CardBody key={c.reference ?? c.number} c={c} />)}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
