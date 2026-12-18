"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Layers, MapPin, ShieldCheck, Sprout, Truck } from "lucide-react";
import { Badge, Card, CropThumb, PoolBar } from "@/components/ui";
import { cn, formatINR, formatKg } from "@/lib/format";

type PreviewTab = "pool" | "net" | "truck";

const PREVIEW_TABS: readonly { id: PreviewTab; label: string }[] = [
  { id: "pool", label: "Buyer pool" },
  { id: "net", label: "Farmer net return" },
  { id: "truck", label: "Shared truck" },
];

/**
 * Interactive hero product preview echoing the Buyer Dashboard, Farmer Net Return,
 * and Shared Truck views from the KhetSetu design system.
 */
export function HeroProductPreview() {
  const [tab, setTab] = useState<PreviewTab>("pool");

  return (
    <Card className="overflow-hidden border-[#20452f]/15 bg-surface-raised shadow-[0_18px_48px_rgba(15,38,24,0.12)]">
      {/* Deep forest-green header matching Buyer sidebar chrome */}
      <div className="bg-gradient-to-br from-[#0f291a] to-[#0a1d12] px-6 py-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-[#1c4b2e] text-[#6ee799]">
              <Sprout size={17} strokeWidth={1.6} />
            </span>
            <div>
              <p className="font-mono text-caption text-[#8da897]">REQ-2048 · LIVE COORDINATION</p>
              <p className="font-heading text-body font-semibold text-white">Nasik Red Onion · Grade A</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2a6241] bg-[#1b462d] px-2.5 py-1 text-[11px] font-medium text-[#6ee799]">
            <span className="size-1.5 rounded-full bg-[#4ade80]" />
            Pre-harvest matched
          </span>
        </div>

        {/* Switcher tabs */}
        <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Platform preview views">
          {PREVIEW_TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-caption font-medium transition-colors outline-focus focus-visible:outline-2",
                  active
                    ? "border-[#3b8459] bg-[#1f5134] text-white"
                    : "border-white/10 bg-white/5 text-[#bdd0c3] hover:bg-white/10 hover:text-white",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-4 p-6">
        {tab === "pool" ? (
          <>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <CropThumb code="ONN" name="Red Onion" />
                <div>
                  <p className="text-body-sm font-semibold text-fg">12,000 kg target · Pune DC</p>
                  <p className="text-caption text-muted">10,080 kg committed across 14 verified farms</p>
                </div>
              </div>
              <Badge tone="success" dot>Pooled</Badge>
            </div>

            <PoolBar value={10080} total={12000} />

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-lg border border-border bg-surface p-3.5">
                <p className="text-caption text-muted">Landed cost (pooled)</p>
                <p className="num mt-1 font-heading text-h3 font-semibold text-fg">₹26.10/kg</p>
                <p className="mt-1 text-caption font-medium text-primary">8.2% below mandi</p>
              </div>
              <div className="rounded-lg border border-border bg-surface p-3.5">
                <p className="text-caption text-muted">Collection hub</p>
                <p className="mt-1 font-heading text-h3 font-semibold text-fg">Sinnar Hub</p>
                <p className="mt-1 text-caption text-muted">Pickup in 36 hrs</p>
              </div>
            </div>

            <div className="space-y-2 border-t border-border pt-3">
              {[
                { name: "Ramesh Jadhav · Niphad", qty: "3,400 kg", score: "Match 96" },
                { name: "Sunita Pawar · Sinnar", qty: "2,880 kg", score: "Match 93" },
              ].map((lot) => (
                <div key={lot.name} className="flex items-center justify-between rounded-lg bg-surface px-3 py-2 text-body-sm">
                  <span className="font-medium text-fg">{lot.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="num text-muted">{lot.qty}</span>
                    <span className="rounded-full bg-primary-subtle px-2 py-0.5 text-[11px] font-medium text-primary">{lot.score}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : null}

        {tab === "net" ? (
          <>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-caption font-medium text-muted">Farmer take-home comparison</p>
                <p className="font-heading text-h3 font-semibold text-fg">Know net ₹/kg before harvest</p>
              </div>
              <Badge tone="success">+₹3.15/kg net</Badge>
            </div>

            <div className="space-y-2.5 rounded-lg border border-border bg-surface p-4 text-body-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted">Agreed buyer offer</span>
                <span className="num font-medium text-fg">₹26.10 / kg</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Pooled shared-truck transport</span>
                <span className="num text-muted">−₹1.20 / kg</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Handling & crate allocation</span>
                <span className="num text-muted">−₹0.40 / kg</span>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2.5">
                <span className="font-semibold text-fg">Farmer net take-home</span>
                <span className="num font-heading text-h3 font-semibold text-primary">₹24.50 / kg</span>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/80 bg-warning-subtle/60 px-4 py-3 text-body-sm">
              <div>
                <p className="font-medium text-fg">Lasalgaon Mandi modal</p>
                <p className="text-caption text-muted">After ₹1.00/kg hamali & solo pickup</p>
              </div>
              <span className="num font-heading text-body-lg font-semibold text-secondary">₹21.35 / kg</span>
            </div>
          </>
        ) : null}

        {tab === "truck" ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-lg bg-primary-subtle text-primary">
                  <Truck size={18} strokeWidth={1.6} />
                </span>
                <div>
                  <p className="font-mono text-caption text-muted">SHP-0142 · SAHYADRI TRANSPORT</p>
                  <p className="text-body-sm font-semibold text-fg">Sinnar Hub → Pune DC (12t Eicher)</p>
                </div>
              </div>
              <Badge tone="info" dot>In transit</Badge>
            </div>

            <div className="space-y-2.5 border-l-2 border-primary/30 pl-4 text-body-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-medium text-fg">
                  <CheckCircle2 size={15} className="text-primary" />
                  Stop 1 · Sinnar Hub weighed
                </span>
                <span className="num text-caption text-muted">6,400 kg · 06:40 IST</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-medium text-fg">
                  <CheckCircle2 size={15} className="text-primary" />
                  Stop 2 · Niphad Hub departed
                </span>
                <span className="num text-caption text-muted">3,680 kg · 08:15 IST</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted">
                  <MapPin size={15} className="text-secondary" />
                  Pune DC delivery & 24h payout trigger
                </span>
                <span className="num text-caption text-muted">ETA 13:30 IST</span>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-primary-subtle px-3.5 py-2.5 text-caption font-medium text-primary">
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={15} />
                Weight-split transport cost across 4 farmers
              </span>
              <span className="num">₹1.20/kg</span>
            </div>
          </>
        ) : null}
      </div>
    </Card>
  );
}

type CropComparison = {
  id: string;
  code: string;
  name: string;
  grade: string;
  corridor: string;
  batchKg: number;
  buyerOfferPerKg: number;
  pooledTransportPerKg: number;
  handlingCratePerKg: number;
  mandiName: string;
  mandiModalPerKg: number;
  mandiHandlingPerKg: number;
  soloTransportPerKg: number;
};

const CROP_COMPARISONS: readonly CropComparison[] = [
  {
    id: "tomato",
    code: "TOM",
    name: "Tomato",
    grade: "Grade A · Crate-packed",
    corridor: "Sinnar → Pune DC (143 km)",
    batchKg: 2500,
    buyerOfferPerKg: 24.0,
    pooledTransportPerKg: 0.85,
    handlingCratePerKg: 0.4,
    mandiName: "Lasalgaon APMC",
    mandiModalPerKg: 22.0,
    mandiHandlingPerKg: 1.0,
    soloTransportPerKg: 1.9,
  },
  {
    id: "onion",
    code: "ONN",
    name: "Red Onion",
    grade: "Grade A · Cured 50 kg",
    corridor: "Niphad → Navi Mumbai (185 km)",
    batchKg: 4000,
    buyerOfferPerKg: 26.1,
    pooledTransportPerKg: 1.2,
    handlingCratePerKg: 0.4,
    mandiName: "Pimpalgaon Mandi",
    mandiModalPerKg: 24.2,
    mandiHandlingPerKg: 1.0,
    soloTransportPerKg: 2.25,
  },
  {
    id: "potato",
    code: "POT",
    name: "Potato",
    grade: "Processing · Uniform 45mm+",
    corridor: "Manchar → Chakan DC (42 km)",
    batchKg: 5000,
    buyerOfferPerKg: 19.5,
    pooledTransportPerKg: 0.55,
    handlingCratePerKg: 0.3,
    mandiName: "Pune Market Yard",
    mandiModalPerKg: 18.2,
    mandiHandlingPerKg: 1.0,
    soloTransportPerKg: 1.2,
  },
];

/**
 * Interactive Net Return vs. Mandi Economics showcase matching KhetSetu's
 * NetReturnCalculator rules (mandi costs vs pooled transport + crate/handling).
 */
export function NetReturnShowcase() {
  const [selectedId, setSelectedId] = useState<string>("tomato");
  const crop = CROP_COMPARISONS.find((c) => c.id === selectedId) ?? CROP_COMPARISONS[0];

  const khetsetuNet = crop.buyerOfferPerKg - crop.pooledTransportPerKg - crop.handlingCratePerKg;
  const mandiNet = crop.mandiModalPerKg - crop.mandiHandlingPerKg - crop.soloTransportPerKg;
  const gainPerKg = khetsetuNet - mandiNet;
  const batchGain = Math.round(gainPerKg * crop.batchKg);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.05fr_1.15fr] lg:items-center">
      <div>
        <span className="inline-flex items-center gap-2 rounded-full border border-[#2a6241] bg-[#12301f] px-3 py-1 text-caption font-medium text-[#6ee799]">
          <Layers size={14} />
          Transparent net return math
        </span>
        <h2 className="mt-4 font-heading text-h1 font-semibold tracking-tight text-white">
          Show farmers what they actually take home—before they harvest.
        </h2>
        <p className="mt-3 max-w-xl text-body text-[#bdd0c3]">
          Mandi headline prices hide hamali, commission, and solo pickup costs. KhetSetu compares every buyer offer against nearby AGMARKNET mandis using exact distance and pooled truck splits.
        </p>

        {/* Crop selector */}
        <div className="mt-6 flex flex-wrap gap-2.5" role="group" aria-label="Select crop comparison">
          {CROP_COMPARISONS.map((item) => {
            const active = item.id === crop.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-body-sm font-medium transition-colors outline-focus focus-visible:outline-2",
                  active
                    ? "border-[#4ade80] bg-[#1b462d] text-white"
                    : "border-[#20452f] bg-[#12301f] text-[#bdd0c3] hover:border-[#2a6241] hover:text-white",
                )}
              >
                <span className="font-mono text-caption text-[#6ee799]">{item.code}</span>
                {item.name}
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-6 border-t border-white/10 pt-5 text-body-sm text-[#bdd0c3]">
          <div>
            <p className="text-caption text-[#8da897]">Example lot</p>
            <p className="num font-medium text-white">{formatKg(crop.batchKg)} · {crop.grade}</p>
          </div>
          <div>
            <p className="text-caption text-[#8da897]">Corridor</p>
            <p className="font-medium text-white">{crop.corridor}</p>
          </div>
        </div>
      </div>

      {/* Side-by-side comparison card */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-[#2a6241] bg-[#12301f] p-6 text-white shadow-[0_12px_32px_rgba(0,0,0,0.22)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-caption font-medium uppercase tracking-wider text-[#6ee799]">KhetSetu Pooled</span>
            <CropThumb code={crop.code} name={crop.name} className="border-[#2a6241] bg-[#1b462d]" />
          </div>

          <p className="num mt-4 font-heading text-h1 font-semibold text-white">
            ₹{khetsetuNet.toFixed(2)}
            <span className="text-body-sm font-normal text-[#8da897]"> / kg net</span>
          </p>

          <dl className="mt-5 space-y-2.5 border-t border-white/10 pt-4 text-body-sm">
            <div className="flex justify-between">
              <dt className="text-[#bdd0c3]">Buyer offer</dt>
              <dd className="num font-medium text-white">₹{crop.buyerOfferPerKg.toFixed(2)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#bdd0c3]">Shared truck split</dt>
              <dd className="num text-[#8da897]">−₹{crop.pooledTransportPerKg.toFixed(2)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#bdd0c3]">Crates & handling</dt>
              <dd className="num text-[#8da897]">−₹{crop.handlingCratePerKg.toFixed(2)}</dd>
            </div>
          </dl>

          <div className="mt-5 rounded-lg bg-[#1b462d] px-3.5 py-2.5 text-caption font-medium text-[#6ee799]">
            <span className="num">+{formatINR(batchGain)}</span> extra on {formatKg(crop.batchKg)}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0d2316] p-6 text-white">
          <div className="flex items-center justify-between gap-2">
            <span className="text-caption font-medium uppercase tracking-wider text-[#8da897]">Mandi Baseline</span>
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-[#bdd0c3]">
              AGMARKNET
            </span>
          </div>

          <p className="num mt-4 font-heading text-h1 font-semibold text-[#e2e8e4]">
            ₹{mandiNet.toFixed(2)}
            <span className="text-body-sm font-normal text-[#8da897]"> / kg net</span>
          </p>

          <dl className="mt-5 space-y-2.5 border-t border-white/10 pt-4 text-body-sm">
            <div className="flex justify-between">
              <dt className="text-[#8da897]">{crop.mandiName}</dt>
              <dd className="num font-medium text-[#e2e8e4]">₹{crop.mandiModalPerKg.toFixed(2)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#8da897]">Solo pickup</dt>
              <dd className="num text-[#8da897]">−₹{crop.soloTransportPerKg.toFixed(2)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#8da897]">Hamali & unloading</dt>
              <dd className="num text-[#8da897]">−₹{crop.mandiHandlingPerKg.toFixed(2)}</dd>
            </div>
          </dl>

          <div className="mt-5 flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3.5 py-2.5 text-caption text-[#bdd0c3]">
            <span>Payout timing</span>
            <span className="inline-flex items-center gap-1 text-white">
              24h settled on KhetSetu <ArrowRight size={12} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
