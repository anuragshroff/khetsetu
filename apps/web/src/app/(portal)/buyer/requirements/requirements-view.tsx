"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, Card, Chip, Empty, ErrorNote, Loading, Notice, PageHeader, Progress, StatusBadge, Table, Td, Tr } from "@/components/ui";
import { useKs, useKsMutation } from "@/lib/api";
import { fmtDate, formatINR, formatKg } from "@/lib/format";
import type { Demand } from "@/lib/types";

const FILTERS = [
  { key: "open", label: "Open", test: (d: Demand) => !["fulfilled", "cancelled", "expired", "draft"].includes(d.status) },
  { key: "draft", label: "Drafts", test: (d: Demand) => d.status === "draft" },
  { key: "closed", label: "Fulfilled & closed", test: (d: Demand) => ["fulfilled", "cancelled", "expired"].includes(d.status) },
  { key: "all", label: "All", test: () => true },
] as const;

export function RequirementsView() {
  const q = useKs<Demand[]>("buyer/demands");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [notice, setNotice] = useState<string | null>(null);
  const publish = useKsMutation<string>((ref) => ({ path: `buyer/demands/${ref}/publish` }), {
    invalidate: ["buyer"],
    onSuccess: (_d, msg) => setNotice(msg ?? "Requirement posted."),
  });

  const rows = (q.data ?? []).filter(FILTERS.find((f) => f.key === filter)!.test);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Requirements"
        subtitle="Everything you have asked farmers for, with how much is pooled so far."
        actions={<Link href="/buyer/requirements/new"><Button><Plus size={16} /> Post requirement</Button></Link>}
      />
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Chip key={f.key} active={filter === f.key} onClick={() => setFilter(f.key)}>
            {f.label} {q.data ? <span className="num text-muted">{q.data.filter(f.test).length}</span> : null}
          </Chip>
        ))}
      </div>
      {notice ? <Notice>{notice}</Notice> : null}
      <ErrorNote error={publish.error} />
      <Card className="overflow-hidden">
        {q.isPending ? <Loading /> : q.isError ? <ErrorNote error={q.error} className="m-5" /> : rows.length === 0 ? (
          <Empty title="Nothing here" body="Post a requirement to start matching farmers." action={<Link href="/buyer/requirements/new"><Button>Post requirement</Button></Link>} />
        ) : (
          <Table head={["Requirement", "Quantity", "Target price", "Needed by", "Pooled", "Status", ""]}>
            {rows.map((d) => (
              <Tr key={d.id}>
                <Td>
                  <p>{d.crop.name}{d.variety ? ` · ${d.variety}` : ""}</p>
                  <p className="text-caption text-muted">{d.reference}{d.grade ? ` · Grade ${d.grade}` : ""} · {d.delivery_location}</p>
                </Td>
                <Td className="num font-mono">{formatKg(d.quantity_kg)}</Td>
                <Td className="num font-mono">{d.maximum_price ? `${formatINR(d.maximum_price, 2)}/kg` : "—"}</Td>
                <Td>{fmtDate(d.deliver_by)}</Td>
                <Td><Progress value={d.pooled_percent} /></Td>
                <Td><StatusBadge value={d.status} /></Td>
                <Td className="text-right">
                  {d.status === "draft" ? (
                    <Button variant="secondary" className="h-9" disabled={publish.isPending || !d.maximum_price} title={d.maximum_price ? undefined : "Set a target price first"} onClick={() => { setNotice(null); publish.mutate(d.reference); }}>
                      Post to farmers
                    </Button>
                  ) : (
                    <Link href={`/buyer/matches?ref=${d.reference}`} className="text-body-sm text-primary">View matches</Link>
                  )}
                </Td>
              </Tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  );
}
