"use client";

// B9 · Agreement preview
import { ChevronRight, FileCheck2 } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Card, CropThumb, Empty, ErrorNote, Loading, Modal, PageHeader, SearchInput, StatusBadge, Table, Td, Tr } from "@/components/ui";
import { useKs } from "@/lib/api";
import { fmtDate, fmtDateTime, formatINR, formatKg } from "@/lib/format";
import type { AgreementDoc, AgreementRow } from "@/lib/types";

const TERM_LABELS: Record<string, string> = { grade: "Quality", payment: "Payment", allocation: "Transport split", rejection: "Rejections" };

function Document({ reference }: { reference: string }) {
  const q = useKs<AgreementDoc>(`buyer/agreements/${reference}`);
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} />;
  const a = q.data;
  return (
    <article className="space-y-6 text-body-sm">
      <header className="flex items-start justify-between border-b border-border pb-4">
        <div>
          <p className="font-heading text-h3">Pooled supply agreement</p>
          <p className="text-caption text-muted">{a.reference} · issued {fmtDate(a.issued_at, { day: "numeric", month: "short", year: "numeric" })} · for {a.demand}</p>
        </div>
        <StatusBadge value={a.status} />
      </header>
      <section className="grid gap-6 sm:grid-cols-2">
        <div>
          <p className="text-caption text-muted">Buyer</p>
          <p>{a.buyer.name}</p>
          <p className="text-caption text-muted">{a.buyer.address}{a.buyer.gstin ? ` · GSTIN ${a.buyer.gstin}` : ""}</p>
        </div>
        <div>
          <p className="text-caption text-muted">Transporter</p>
          <p>{a.transporter ? a.transporter.name : "To be booked"}</p>
          {a.transporter ? <p className="text-caption text-muted">{a.transporter.vehicle} · {a.transporter.amount !== null ? formatINR(a.transporter.amount) : ""}</p> : null}
        </div>
      </section>
      <section>
        <p className="text-caption text-muted">Goods</p>
        <p>{a.goods.crop}{a.goods.variety ? ` · ${a.goods.variety}` : ""} · {formatKg(a.goods.kg)} at {formatINR(a.goods.unit_price, 2)}/kg · collected at {a.goods.hub ?? "the farm"}</p>
        <p className="text-caption text-muted">Deliver to {a.delivery.location} by {fmtDate(a.delivery.by, { day: "numeric", month: "short", year: "numeric" })}</p>
      </section>
      <section>
        <p className="mb-2 text-caption text-muted">Farmers</p>
        <Table head={["Farmer", "Quantity", "Signed"]}>
          {a.farmers.map((f) => (
            <Tr key={f.name}><Td>{f.name}<span className="block text-caption text-muted">{f.village}</span></Td><Td className="num font-mono">{formatKg(f.kg)}</Td><Td>{f.signed_at ? `OTP · ${fmtDateTime(f.signed_at)}` : "Pending"}</Td></Tr>
          ))}
        </Table>
      </section>
      <section className="space-y-2">
        <p className="text-caption text-muted">Terms</p>
        {Object.entries(a.terms ?? {}).map(([k, v]) => (
          <p key={k}><span className="text-muted">{TERM_LABELS[k] ?? k}: </span>{k === "allocation" && v === "weight" ? "Shared transport is split by each farmer's weighed quantity" : v}</p>
        ))}
        <p><span className="text-muted">Escrow: </span>{formatINR(a.escrow_amount)} held by KhetSetu; farmers are paid within {a.payout_hours} hours of your receipt confirmation.</p>
      </section>
      <footer className="rounded-m bg-surface p-4 text-caption text-muted">
        {a.signed_at ? `Signed by all parties on ${fmtDateTime(a.signed_at)}.` : "You sign when you book transport for this pool."}
      </footer>
    </article>
  );
}

export function AgreementsView() {
  const q = useKs<AgreementRow[]>("buyer/agreements");
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState("");
  const open = params.get("ref");
  const query = search.trim().toLowerCase();
  const rows = (q.data ?? []).filter((a) => !query || `${a.reference} ${a.crop} ${a.demand ?? ""}`.toLowerCase().includes(query));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agreements"
        subtitle="One agreement per pool, signed by you and every farmer in it."
        actions={<SearchInput value={search} onChange={setSearch} placeholder="Search agreements, crops..." />}
      />
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
          <h2 className="flex items-center gap-2 font-heading text-h3 font-semibold tracking-tight text-fg">
            <FileCheck2 size={18} strokeWidth={1.75} className="text-primary" />
            Supply agreements
          </h2>
        </div>
        {q.isPending ? <Loading /> : q.isError ? <ErrorNote error={q.error} className="m-5" /> : rows.length === 0 ? (
          <Empty title={q.data.length === 0 ? "No agreements yet" : "No matching agreements"} body={q.data.length === 0 ? "An agreement is created when you confirm a pool." : "Try clearing your search."} />
        ) : (
          <Table head={["Agreement", "Goods", "Price", "Signatures", "Status", ""]}>
            {rows.map((a) => (
              <Tr
                key={a.reference}
                className="group/row cursor-pointer transition-colors duration-150 hover:bg-primary-subtle/45"
                onClick={() => router.replace(`${pathname}?ref=${a.reference}`)}
              >
                <Td>
                  <p className="font-mono font-medium text-fg transition-colors duration-150 group-hover/row:text-primary">{a.reference}</p>
                  <p className="text-caption text-muted">{a.demand}</p>
                </Td>
                <Td>
                  <div className="flex items-center gap-3">
                    <CropThumb name={a.crop} />
                    <div>
                      <p className="font-medium text-fg">{a.crop} · {formatKg(a.kg)}</p>
                      <span className="block text-caption text-muted">{a.farmers} farmers</span>
                    </div>
                  </div>
                </Td>
                <Td className="num font-mono font-medium text-fg">{formatINR(a.unit_price, 2)}/kg</Td>
                <Td className="num text-muted">{a.signatures.signed} of {a.signatures.total}</Td>
                <Td><StatusBadge value={a.status} dot /></Td>
                <Td className="text-right text-muted">
                  <ChevronRight size={16} className="inline transition-transform duration-150 group-hover/row:translate-x-0.5 group-hover/row:text-primary" />
                </Td>
              </Tr>
            ))}
          </Table>
        )}
      </Card>
      <Modal open={!!open} onClose={() => router.replace(pathname)} title={open ?? ""} wide>
        {open ? <Document reference={open} /> : null}
      </Modal>
    </div>
  );
}
