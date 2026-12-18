import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { BuyerScreens, OrderStory, TakeHome } from "@/components/landing";

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL ?? "http://localhost:8000/admin";

const primary =
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-body-sm font-medium text-on-primary transition-colors hover:bg-primary-hover outline-focus focus-visible:outline-2";
const secondary =
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#E6E2DA] bg-white px-5 text-body-sm font-medium text-fg transition-colors hover:border-primary/40 outline-focus focus-visible:outline-2";

const LANGUAGES = [
  { label: "English", src: "/screens/farmer-home.webp" },
  { label: "मराठी", src: "/screens/farmer-home-mr.webp" },
  { label: "हिंदी", src: "/screens/farmer-home-hi.webp" },
  { label: "বাংলা", src: "/screens/farmer-home-bn.webp" },
] as const;

const TEAMS = [
  { who: "Buyers", what: "Post what you need, see who can supply it, book the truck and confirm what arrived.", href: "/buyer", cta: "Buyer portal" },
  { who: "FPOs", what: "See your members' harvest forecasts and the buyer demand they can fill.", href: "/fpo", cta: "FPO dashboard" },
  { who: "Transporters", what: "Quote for pooled loads, weigh at each pickup and mark the delivery.", href: "/logistics", cta: "Load board" },
  { who: "Operations", what: "Group nearby lots into trucks and pay farmers within 24 hours of delivery.", href: "/operations", cta: "Operations" },
] as const;

export default function Home() {
  return (
    <div className="min-h-screen bg-[#F6F5F3] text-fg">
      <header className="sticky top-0 z-30 border-b border-[#E6E2DA] bg-[#F6F5F3]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-6">
          <Link href="/" className="outline-focus focus-visible:outline-2">
            <Image src="/logo-lockup.svg" alt="KhetSetu" width={140} height={31} priority />
          </Link>
          <nav aria-label="Sections" className="hidden items-center gap-8 text-body-sm text-muted md:flex">
            <a href="#how" className="hover:text-fg">How it works</a>
            <a href="#buyers" className="hover:text-fg">For buyers</a>
            <a href="#languages" className="hover:text-fg">Languages</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="hidden h-10 items-center px-3 text-body-sm font-medium text-fg hover:text-primary sm:inline-flex">
              Sign in
            </Link>
            <Link href="/register" className={primary.replace("h-11", "h-10")}>
              Post a requirement
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero: the take-home, worked out */}
        <section className="mx-auto grid max-w-6xl gap-12 px-6 pt-16 pb-20 lg:grid-cols-[1fr_440px] lg:items-center lg:gap-16 lg:pt-24 lg:pb-28">
          <div>
            <h1 className="max-w-xl font-heading text-[2.75rem] leading-[1.05] font-semibold tracking-tight text-fg sm:text-[3.75rem]">
              Know what you will earn before the harvest.
            </h1>
            <p className="mt-6 max-w-lg text-body-lg text-muted">
              KhetSetu finds buyers for a crop while it is still in the field. It puts nearby farms on one truck, and shows each farmer what they take home after every cost.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className={primary}>
                Post a requirement <ArrowRight size={16} strokeWidth={1.75} />
              </Link>
              <Link href="/login" className={secondary}>
                Sign in
              </Link>
            </div>
            <p className="mt-10 max-w-md text-body-sm text-muted">
              Farmers use the KhetSetu app on their phone, in English, मराठी, हिंदी or বাংলা. Buyers, FPOs and transporters work on the web.
            </p>
          </div>
          <TakeHome />
        </section>

        {/* One order */}
        <section id="how" className="scroll-mt-16 border-t border-[#E6E2DA] bg-white">
          <div className="mx-auto max-w-6xl px-6 py-20 lg:py-28">
            <div className="max-w-2xl">
              <h2 className="font-heading text-h1 font-semibold tracking-tight text-fg">One order, from offer to bank.</h2>
              <p className="mt-4 text-body-lg text-muted">
                Ramesh grows tomato on 3.5 acres near Sinnar, Nashik. This is how his 300 kg reached FreshMart in Pune.
              </p>
            </div>
            <div className="mt-16">
              <OrderStory />
            </div>
          </div>
        </section>

        {/* Buyers */}
        <section id="buyers" className="scroll-mt-16 border-t border-[#E6E2DA]">
          <div className="mx-auto max-w-6xl px-6 py-20 lg:py-28">
            <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-end">
              <h2 className="font-heading text-h1 font-semibold tracking-tight text-fg">
                For FreshMart, the same order was 1,000 kg from three farms, on one truck.
              </h2>
              <dl className="grid grid-cols-3 gap-6 border-t border-[#E6E2DA] pt-6 lg:border-t-0 lg:pt-0">
                <div>
                  <dt className="text-body-sm text-muted">Landed cost</dt>
                  <dd className="num mt-1 font-heading text-h2 font-semibold tracking-tight text-fg">₹21.10/kg</dd>
                </div>
                <div>
                  <dt className="text-body-sm text-muted">Trips</dt>
                  <dd className="num mt-1 font-heading text-h2 font-semibold tracking-tight text-fg">1, not 3</dd>
                </div>
                <div>
                  <dt className="text-body-sm text-muted">Saved on transport</dt>
                  <dd className="num mt-1 font-heading text-h2 font-semibold tracking-tight text-primary">₹2,600</dd>
                </div>
              </dl>
            </div>
            <p className="mt-6 max-w-2xl text-body text-muted">
              Buyers post what they need weeks ahead. KhetSetu matches farms by quality, distance and harvest date, pools them to fill a truck, and tracks every pickup to the DC.
            </p>
            <div className="mt-12">
              <BuyerScreens />
            </div>
          </div>
        </section>

        {/* Languages */}
        <section id="languages" className="scroll-mt-16 border-t border-[#E6E2DA] bg-white">
          <div className="mx-auto max-w-6xl px-6 py-20 lg:py-28">
            <div className="max-w-2xl">
              <h2 className="font-heading text-h1 font-semibold tracking-tight text-fg">In the farmer&apos;s own language.</h2>
              <p className="mt-4 text-body-lg text-muted">
                Sign in with a phone number, no password. Large buttons for use outdoors. Amounts always in ₹, weights in kg.
              </p>
            </div>
            <ul className="-mx-6 mt-12 flex snap-x gap-5 overflow-x-auto px-6 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0">
              {LANGUAGES.map((l) => (
                <li key={l.label} className="w-[220px] shrink-0 snap-start sm:w-auto">
                  <div className="overflow-hidden rounded-[24px] border border-[#E6E2DA] bg-[#F6F5F3]">
                    <div className="relative aspect-[390/844]">
                      <Image src={l.src} alt={`KhetSetu farmer app home screen in ${l.label}`} fill sizes="(min-width: 640px) 25vw, 220px" className="object-cover object-top" />
                    </div>
                  </div>
                  <p className="mt-3 text-body font-medium text-fg">{l.label}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Everyone else */}
        <section className="border-t border-[#E6E2DA]">
          <div className="mx-auto max-w-6xl px-6 py-20 lg:py-28">
            <h2 className="max-w-2xl font-heading text-h1 font-semibold tracking-tight text-fg">Everyone works on the same order.</h2>
            <ul className="mt-12 divide-y divide-[#E6E2DA] border-y border-[#E6E2DA]">
              {TEAMS.map((t) => (
                <li key={t.who}>
                  <Link href={t.href} className="group grid gap-2 py-6 outline-focus focus-visible:outline-2 sm:grid-cols-[180px_1fr_auto] sm:items-center sm:gap-8">
                    <span className="font-heading text-h3 font-semibold text-fg">{t.who}</span>
                    <span className="text-body text-muted">{t.what}</span>
                    <span className="inline-flex items-center gap-1.5 text-body-sm font-medium text-primary">
                      {t.cta} <ArrowRight size={15} strokeWidth={1.75} className="transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-body-sm text-muted">
              Platform staff verify accounts, settle disputes and check mandi prices in the{" "}
              <a href={ADMIN_URL} className="text-primary underline-offset-4 hover:underline">admin console</a>.
            </p>
          </div>
        </section>

        {/* Close */}
        <section className="bg-[#1F3D2B] text-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-16 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-heading text-h1 font-semibold tracking-tight">Buying for next month?</h2>
              <p className="mt-3 max-w-xl text-body text-[#C9D6CD]">
                Post a requirement now. You will see which farms can supply it, and the landed cost, before the harvest.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/register" className="inline-flex h-11 items-center gap-2 rounded-lg bg-white px-5 text-body-sm font-medium text-[#1F3D2B] transition-colors hover:bg-[#EAF2EC] outline-focus focus-visible:outline-2">
                Post a requirement <ArrowRight size={16} strokeWidth={1.75} />
              </Link>
              <Link href="/login" className="inline-flex h-11 items-center rounded-lg border border-white/25 px-5 text-body-sm font-medium text-white transition-colors hover:border-white/50 outline-focus focus-visible:outline-2">
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E6E2DA]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-8 text-body-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Image src="/logo-mark.svg" alt="" width={24} height={24} />
            <span>KhetSetu · Selling before the harvest</span>
          </div>
          <div className="flex flex-wrap gap-5">
            <Link href="/buyer" className="hover:text-fg">Buyers</Link>
            <Link href="/fpo" className="hover:text-fg">FPOs</Link>
            <Link href="/logistics" className="hover:text-fg">Transporters</Link>
            <Link href="/operations" className="hover:text-fg">Operations</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
