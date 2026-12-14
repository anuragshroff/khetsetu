"use client";

// P2 · Members & forecasts
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Avatar, Badge, Button, Card, CardHeader, Empty, ErrorNote, Field, Input, Loading, Notice, PageHeader, Select, Table, Td, Tr, initialsOf } from "@/components/ui";
import { useKs, useKsMutation } from "@/lib/api";
import { cn } from "@/lib/format";
import type { FpoMember } from "@/lib/types";

const today = () => new Date().toISOString().slice(0, 10);

function ForecastForm({ member, onDone }: { member: FpoMember; onDone: (msg: string) => void }) {
  const [farmId, setFarmId] = useState(member.farms[0]?.id ?? "");
  const farm = member.farms.find((f) => f.id === farmId);
  const [cropId, setCropId] = useState(farm?.crops[0]?.id ?? "");
  const [qty, setQty] = useState("");
  const [date, setDate] = useState("");
  const [grade, setGrade] = useState("A");
  const [variety, setVariety] = useState("");

  const save = useKsMutation(
    () => ({ path: `fpo/members/${member.id}/forecasts`, body: { farm_id: farmId, crop_id: cropId, expected_quantity: Number(qty), expected_harvest_date: date, estimated_quality: grade, variety: variety || null } }),
    { invalidate: ["fpo"], onSuccess: (_d, m) => { setQty(""); setDate(""); setVariety(""); onDone(m ?? "Forecast logged."); } },
  );
  const e = save.error;

  if (member.farms.length === 0) return <p className="text-body-sm text-muted">{member.name} has no farm registered yet. They can add one in the KhetSetu app.</p>;

  return (
    <form className="space-y-4" onSubmit={(ev) => { ev.preventDefault(); save.mutate(undefined); }}>
      <Field label="Farm" error={e?.field("farm_id")}>
        <Select value={farmId} onChange={(ev) => { setFarmId(ev.target.value); setCropId(member.farms.find((f) => f.id === ev.target.value)?.crops[0]?.id ?? ""); }}>
          {member.farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Crop" error={e?.field("crop_id")}>
          <Select value={cropId} onChange={(ev) => setCropId(ev.target.value)}>
            {(farm?.crops ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        <Field label="Variety (optional)" error={e?.field("variety")}><Input value={variety} onChange={(ev) => setVariety(ev.target.value)} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Expected quantity (kg)" error={e?.field("expected_quantity")}><Input inputMode="decimal" value={qty} onChange={(ev) => setQty(ev.target.value)} placeholder="500" /></Field>
        <Field label="Harvest date" error={e?.field("expected_harvest_date")}><Input type="date" min={today()} value={date} onChange={(ev) => setDate(ev.target.value)} /></Field>
      </div>
      <Field label="Expected grade" error={e?.field("estimated_quality")}>
        <Select value={grade} onChange={(ev) => setGrade(ev.target.value)}><option value="A">Grade A</option><option value="B">Grade B</option><option value="mixed">Mixed</option></Select>
      </Field>
      <ErrorNote error={e && !e.errors ? e : null} />
      <Button type="submit" className="w-full" disabled={!cropId || !qty || !date || save.isPending}>{save.isPending ? "Saving…" : `Log forecast for ${member.name.split(" ")[0]}`}</Button>
      <p className="text-caption text-muted">{member.name.split(" ")[0]} gets a notification and can edit it in the app.</p>
    </form>
  );
}

export function MembersView() {
  const q = useKs<FpoMember[]>("fpo/members");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(useSearchParams().get("member"));
  const [notice, setNotice] = useState<string | null>(null);
  const rows = useMemo(() => (q.data ?? []).filter((m) => `${m.name} ${m.village} ${m.code}`.toLowerCase().includes(search.toLowerCase())), [q.data, search]);

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} />;
  const member = q.data.find((m) => m.id === selected) ?? q.data.find((m) => m.forecast_crops.length === 0) ?? q.data[0] ?? null;

  return (
    <div className="space-y-6">
      <PageHeader title="Members & forecasts" subtitle="Log harvests for members who don't use the app, so they are matched to buyers." actions={<Input aria-label="Search members" placeholder="Search name, village or code" className="w-72" value={search} onChange={(e) => setSearch(e.target.value)} />} />
      {notice ? <Notice>{notice}</Notice> : null}
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card className="overflow-hidden">
          {rows.length === 0 ? <Empty title="No members found" /> : (
            <Table head={["Member", "Village", "Land", "Forecasts", "KYC", "Bank"]}>
              {rows.map((m) => (
                <Tr key={m.id} onClick={() => setSelected(m.id)} className={cn("cursor-pointer hover:bg-surface", member?.id === m.id && "bg-primary-subtle/60")}>
                  <Td><div className="flex items-center gap-3"><Avatar initials={initialsOf(m.name)} /><div><p>{m.name}</p><p className="text-caption text-muted">{m.code} · {m.phone}</p></div></div></Td>
                  <Td>{m.village ?? "—"}</Td>
                  <Td className="num">{m.acres !== null ? `${m.acres} acres` : "—"}</Td>
                  <Td>{m.forecast_crops.length ? m.forecast_crops.join(", ") : <Badge tone="warning">None</Badge>}</Td>
                  <Td>{m.verification_status === "approved" ? <Badge tone="success">Verified</Badge> : <Badge tone="warning">{m.verification_status}</Badge>}</Td>
                  <Td>{m.payout_verification_status === "verified" ? <Badge tone="success">Verified</Badge> : <Badge tone="neutral">{m.payout_verification_status ?? "Missing"}</Badge>}</Td>
                </Tr>
              ))}
            </Table>
          )}
        </Card>
        {member ? (
          <Card className="h-fit">
            <CardHeader title="Log a forecast" subtitle={`${member.name} · ${member.village ?? ""}`} />
            <div className="px-5 pb-5"><ForecastForm key={member.id} member={member} onDone={setNotice} /></div>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
