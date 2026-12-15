"use client";

import { ClipboardList, Download, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, Card, CropThumb, Empty, ErrorNote, Loading, Notice, PageHeader, Progress, SearchInput, StatusBadge, Table, Td, Tr, UnderlineTabs } from "@/components/ui";
import { useKs, useKsMutation } from "@/lib/api";
import { fmtDate, formatINR, formatKg } from "@/lib/format";
import type { Demand } from "@/lib/types";

const FILTERS = [
  { key: "open", label: "Open", test: (d: Demand) => !["fulfilled", "cancelled", "expired", "draft"].includes(d.status) },
  { key: "draft", label: "Drafts", test: (d: Demand) => d.status === "draft" },
  { key: "closed", label: "Fulfilled & closed", test: (d: Demand) => ["fulfilled", "cancelled", "expired"].includes(d.status) },
  { key: "all", label: "All", test: () => true },
] as const;

function csvCell(value: string | number | null | undefined) {
  const s = String(value ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function exportCsv(rows: Demand[]) {
  const header = ["Reference", "Crop", "Variety", "Grade", "Location", "Quantity (kg)", "Target Price", "Needed by", "Pooled (%)", "Status"];
  const lines = [
    header.join(","),
    ...rows.map((d) =>
      [d.reference, d.crop.name, d.variety ?? "", d.grade ?? "", d.delivery_location ?? "", d.quantity_kg, d.maximum_price ?? "", d.deliver_by, d.pooled_percent, d.status]
        .map(csvCell)
        .join(","),
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "requirements.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export function RequirementsView() {
  const q = useKs<Demand[]>("buyer/demands");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const publish = useKsMutation<string>((ref) => ({ path: `buyer/demands/${ref}/publish` }), {
    invalidate: ["buyer"],
    onSuccess: (_d, msg) => setNotice(msg ?? "Requirement posted."),
  });

  const query = search.trim().toLowerCase();
  const searched = (q.data ?? []).filter((d) =>
    !query || `${d.crop.name} ${d.variety ?? ""} ${d.grade ?? ""} ${d.reference} ${d.delivery_location ?? ""}`.toLowerCase().includes(query),
  );
  const rows = searched.filter(FILTERS.find((f) => f.key === filter)!.test);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Requirements"
        subtitle="Everything you have asked farmers for, with how much is pooled so far."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <SearchInput value={search} onChange={setSearch} placeholder="Search requirements, crops..." />
            <Button variant="secondary" onClick={() => exportCsv(rows)} disabled={rows.length === 0}>
              <Download size={15} /> Export CSV
            </Button>
            <Link href="/buyer/requirements/new"><Button><Plus size={16} /> Post requirement</Button></Link>
          </div>
        }
      />
      {notice ? <Notice>{notice}</Notice> : null}
      <ErrorNote error={publish.error} />
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
          <h2 className="flex items-center gap-2 font-heading text-h3 font-semibold tracking-tight text-fg">
            <ClipboardList size={18} strokeWidth={1.75} className="text-primary" />
            All requirements
          </h2>
        </div>
        <UnderlineTabs
          value={filter}
          onChange={setFilter}
          items={FILTERS.map((f) => ({
            id: f.key,
            label: q.data ? `${f.label} (${searched.filter(f.test).length})` : f.label,
          }))}
        />
        {q.isPending ? <Loading /> : q.isError ? <ErrorNote error={q.error} className="m-5" /> : rows.length === 0 ? (
          <Empty title="Nothing here" body="Post a requirement to start matching farmers." action={<Link href="/buyer/requirements/new"><Button>Post requirement</Button></Link>} />
        ) : (
          <Table head={["Requirement", "Quantity", "Target price", "Needed by", "Pooled", "Status", "Action"]}>
            {rows.map((d) => (
              <Tr key={d.id} className="group/row transition-colors duration-150 hover:bg-primary-subtle/45">
                <Td>
                  <div className="flex items-center gap-3">
                    <CropThumb code={d.crop.code} name={d.crop.name} />
                    <div>
                      <p className="font-medium text-fg transition-colors duration-150 group-hover/row:text-primary">{d.crop.name}{d.variety ? ` · ${d.variety}` : ""}</p>
                      <p className="text-caption text-muted">{d.reference}{d.grade ? ` · Grade ${d.grade}` : ""}{d.delivery_location ? ` · ${d.delivery_location}` : ""}</p>
                    </div>
                  </div>
                </Td>
                <Td className="num font-mono font-medium text-fg">{formatKg(d.quantity_kg)}</Td>
                <Td className="num font-mono">{d.maximum_price ? `${formatINR(d.maximum_price, 2)}/kg` : "—"}</Td>
                <Td className="text-muted">{fmtDate(d.deliver_by)}</Td>
                <Td><Progress value={d.pooled_percent} /></Td>
                <Td><StatusBadge value={d.status} dot /></Td>
                <Td className="text-right">
                  {d.status === "draft" ? (
                    <Button variant="secondary" className="h-9" disabled={publish.isPending || !d.maximum_price} title={d.maximum_price ? undefined : "Set a target price first"} onClick={() => { setNotice(null); publish.mutate(d.reference); }}>
                      Post to farmers
                    </Button>
                  ) : (
                    <Link href={`/buyer/matches?ref=${d.reference}`} className="text-body-sm font-medium text-primary hover:underline">View matches</Link>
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
