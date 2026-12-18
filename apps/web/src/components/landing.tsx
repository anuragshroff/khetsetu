"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn, formatINR } from "@/lib/format";

/*
 * Landing page pieces. Every number comes from one order in the KhetSetu design (F3, F11, F4, F5, B2):
 * Ramesh sells 300 kg of Grade A tomato to FreshMart, Pune at ₹19.50/kg and shares a truck with Sunita and Vijay.
 */

/* ---------- Take-home calculator ---------- */

const PRICE = 19.5; // FreshMart offer, ₹/kg
const TRANSPORT = 1.2; // shared truck split by weight, ₹/kg (₹1,200 for 1,000 kg)
const CRATES = 0.3; // 20 kg crates at ₹6
const HANDLING = 0.1;
const MANDI_NET = 15.5; // Nashik mandi after commission, hamali and a pickup of your own (F3: est. ₹4,650 for 300 kg)

export function TakeHome() {
  const [kg, setKg] = useState(300);
  const gross = kg * PRICE;
  const costs = [
    { label: "Transport, your share", value: kg * TRANSPORT },
    { label: `Crates (${Math.ceil(kg / 20)})`, value: kg * CRATES },
    { label: "Handling and loading", value: kg * HANDLING },
  ];
  const net = gross - costs.reduce((s, c) => s + c.value, 0);
  const mandi = kg * MANDI_NET;

  return (
    <div className="rounded-2xl border border-[#E6E2DA] bg-white p-6 shadow-[0_1px_2px_rgba(44,40,35,0.06)] sm:p-8">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-body-sm text-muted">Grade A tomato to FreshMart, Pune</p>
        <p className="num shrink-0 font-mono text-body-sm whitespace-nowrap text-muted">₹19.50/kg</p>
      </div>

      <label htmlFor="kg" className="mt-6 flex items-baseline justify-between gap-4">
        <span className="font-heading text-body-lg font-semibold text-fg">How much will you sell?</span>
        <span className="num shrink-0 font-heading text-h2 font-semibold whitespace-nowrap text-fg">{kg.toLocaleString("en-IN")} kg</span>
      </label>
      <input
        id="kg"
        type="range"
        min={100}
        max={2000}
        step={50}
        value={kg}
        onChange={(e) => setKg(Number(e.target.value))}
        className="mt-4 h-11 w-full cursor-pointer accent-primary"
      />

      <dl className="mt-4 space-y-2.5 border-t border-dashed border-[#E6E2DA] pt-5 text-body-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-fg">{kg.toLocaleString("en-IN")} kg × ₹19.50</dt>
          <dd className="num font-mono text-fg">{formatINR(gross)}</dd>
        </div>
        {costs.map((c) => (
          <div key={c.label} className="flex justify-between gap-4">
            <dt className="text-muted">{c.label}</dt>
            <dd className="num font-mono text-muted">−{formatINR(c.value)}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 flex items-end justify-between gap-4 border-t border-[#E6E2DA] pt-5">
        <p className="font-heading text-body font-semibold text-fg">You take home</p>
        <p className="num font-heading text-[2.5rem] leading-none font-semibold tracking-tight text-primary">{formatINR(net)}</p>
      </div>
      <p className="mt-4 rounded-lg bg-[#FEF6E7] px-4 py-3 text-body-sm text-[#7A4A0C]">
        <span className="num font-mono font-medium">{formatINR(net - mandi)}</span> more than selling at Nashik mandi the same day, after its costs (about{" "}
        <span className="num font-mono">{formatINR(mandi)}</span>).
      </p>
    </div>
  );
}

/* ---------- One order, start to finish ---------- */

const STORY = [
  {
    when: "12 Jan",
    title: "An offer, with every cost shown",
    body: "FreshMart needs 1,000 kg of Grade A tomato by 18 January. Ramesh sees ₹5,370 for his 300 kg, after transport, crates and handling. That is ₹720 more than the mandi, so he locks the price.",
    src: "/screens/farmer-offer.webp",
    alt: "Offer screen: you take home ₹5,370",
  },
  {
    when: "14 Jan",
    title: "One truck for three farms",
    body: "Sunita and Vijay farm nearby and sell to the same buyer. The truck costs ₹1,200 and is split by weight, so Ramesh pays ₹360. Alone, it would be about ₹950.",
    src: "/screens/farmer-truck.webp",
    alt: "Shared truck screen: the cost split by weight",
  },
  {
    when: "18 Jan, 6:40 AM",
    title: "Weighed at pickup",
    body: "The crates weigh 296 kg, 4 kg less than planned. The app updates what he will receive straight away, so nothing is a surprise at the end.",
    src: "/screens/farmer-orders.webp",
    alt: "My orders screen: picked up, 296 kg weighed",
  },
  {
    when: "18 Jan, 4:12 PM",
    title: "Paid the same day",
    body: "FreshMart confirms delivery at 12:24 PM. ₹5,292 reaches Ramesh's bank at 4:12 PM, with a UTR and a receipt that shows how it adds up.",
    src: "/screens/farmer-payment.webp",
    alt: "Payment received screen: ₹5,292 paid to the bank",
  },
] as const;

function Phone({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-[28px] border border-[#E6E2DA] bg-[#F6F5F3] shadow-[0_12px_32px_rgba(44,40,35,0.10)]", className)}>
      <div className="relative aspect-[390/844]">{children}</div>
    </div>
  );
}

export function OrderStory() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_320px] lg:gap-20">
      <ol className="relative">
        {STORY.map((s, i) => (
          <li
            key={s.title}
            data-step={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            className="relative border-l border-[#E6E2DA] pb-16 pl-8 last:pb-0 lg:min-h-[50vh]"
          >
            <span
              aria-hidden="true"
              className={cn(
                "absolute top-1.5 -left-[5px] size-[9px] rounded-full transition-colors duration-300",
                i <= active ? "bg-primary" : "bg-[#D9D4CA]",
              )}
            />
            <p className="num font-mono text-body-sm text-muted">{s.when}</p>
            <h3 className={cn("mt-2 font-heading text-h2 font-semibold tracking-tight transition-colors duration-300", i === active ? "text-fg" : "text-fg lg:text-muted")}>
              {s.title}
            </h3>
            <p className="mt-3 max-w-lg text-body text-muted">{s.body}</p>
            <Phone className="mt-8 w-full max-w-[280px] lg:hidden">
              <Image src={s.src} alt={s.alt} fill sizes="280px" className="object-cover object-top" />
            </Phone>
          </li>
        ))}
      </ol>

      <div className="hidden lg:block">
        <div className="sticky top-24">
          <Phone>
            {STORY.map((s, i) => (
              <Image
                key={s.src}
                src={s.src}
                alt={s.alt}
                fill
                sizes="320px"
                aria-hidden={i !== active}
                className={cn("object-cover object-top transition-opacity duration-500", i === active ? "opacity-100" : "opacity-0")}
              />
            ))}
          </Phone>
        </div>
      </div>
    </div>
  );
}

/* ---------- Buyer portal ---------- */

const BUYER_VIEWS = [
  { id: "matching", label: "Matching and pooling", src: "/screens/buyer-matching.webp" },
  { id: "dashboard", label: "Dashboard", src: "/screens/buyer-dashboard.webp" },
  { id: "find", label: "Find produce", src: "/screens/buyer-find.webp" },
  { id: "prices", label: "Market prices", src: "/screens/buyer-prices.webp" },
  { id: "tracking", label: "Shipment tracking", src: "/screens/buyer-tracking.webp" },
] as const;

export function BuyerScreens() {
  const [view, setView] = useState<(typeof BUYER_VIEWS)[number]["id"]>("matching");

  return (
    <div>
      <div role="tablist" aria-label="Buyer portal screens" className="-mx-6 flex gap-6 overflow-x-auto border-b border-[#E6E2DA] px-6 sm:mx-0 sm:px-0">
        {BUYER_VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={view === v.id}
            onClick={() => setView(v.id)}
            className={cn(
              "-mb-px shrink-0 border-b-2 py-3 text-body-sm font-medium transition-colors outline-focus focus-visible:outline-2",
              view === v.id ? "border-primary text-fg" : "border-transparent text-muted hover:text-fg",
            )}
          >
            {v.label}
          </button>
        ))}
      </div>
      <div className="mt-8 overflow-hidden rounded-xl border border-[#E6E2DA] bg-white shadow-[0_12px_32px_rgba(44,40,35,0.08)]">
        <div className="relative aspect-[1440/900]">
          {BUYER_VIEWS.map((v) => (
            <Image
              key={v.id}
              src={v.src}
              alt={`Buyer portal: ${v.label}`}
              fill
              sizes="(min-width: 1152px) 1104px, 94vw"
              aria-hidden={view !== v.id}
              className={cn("object-cover object-top transition-opacity duration-300", view === v.id ? "opacity-100" : "opacity-0")}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
