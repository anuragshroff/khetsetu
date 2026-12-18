import {
  ArrowRight,
  BadgeIndianRupee,
  CheckCircle2,
  ClipboardList,
  Globe2,
  Layers,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sprout,
  Truck,
  Users,
  Warehouse,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { HeroProductPreview, NetReturnShowcase } from "@/components/landing-interactive";
import { Badge, Button, Card } from "@/components/ui";

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL ?? "http://localhost:8000/admin";

const HERO_STATS = [
  { value: "41", label: "Farmers per buyer on average" },
  { value: "8%", label: "Below mandi landed cost" },
  { value: "98%", label: "Deliveries on time" },
] as const;

const STEPS = [
  {
    step: "01",
    title: "Post & match before harvest",
    body: "Buyers publish crop, grade, quantity, and DC delivery windows. PostGIS radius search matches verified lots and harvest forecasts across quality, distance, timing, price, and reliability.",
    icon: ClipboardList,
    tag: "Pre-harvest demand",
  },
  {
    step: "02",
    title: "Pool lots & see net take-home",
    body: "Farmers view exact rupee net return after pooled truck, crate, and handling costs—compared live against nearby AGMARKNET mandis—then accept or counter in one tap.",
    icon: Layers,
    tag: "Integer paise math",
  },
  {
    step: "03",
    title: "Shared truck & 24h settlement",
    body: "Logistics partners quote pooled hub-to-DC routes, weigh at each collection stop, buyers confirm accepted kg on delivery, and operations settles payouts within 24 hours.",
    icon: Truck,
    tag: "Hub-to-DC tracking",
  },
] as const;

const WORKSPACES = [
  {
    href: "/buyer",
    title: "Buyer portal",
    role: "Retailers, processors & wholesalers",
    body: "Post requirements with live supply forecasts, review scored farmer matches, compare landed costs vs mandis, sign agreements, and track DC deliveries.",
    icon: ClipboardList,
    cta: "Open buyer workspace",
  },
  {
    href: "/fpo",
    title: "FPO dashboard",
    role: "Farmer Producer Organisations",
    body: "Monitor member harvest forecasts across hubs, coordinate collective lot pooling, and represent smallholders with stronger bargaining visibility.",
    icon: Users,
    cta: "Open FPO workspace",
  },
  {
    href: "/logistics",
    title: "Logistics",
    role: "Transporters & fleet dispatch",
    body: "Quote pooled multi-stop loads, record hub weigh-ins, mark departures and arrivals, and split freight fairly by delivered weight.",
    icon: Truck,
    cta: "Open logistics board",
  },
  {
    href: "/operations",
    title: "Operations",
    role: "Hub & settlement teams",
    body: "Run auto-pool consolidation across collection hubs, oversee receipt confirmations and disputes, and release payout batches within 24 hours.",
    icon: Warehouse,
    cta: "Open operations board",
  },
] as const;

const FARMER_FEATURES = [
  "Available in English, मराठी, हिंदी, and বাংলা",
  "Side-by-side net return vs nearby mandis before accepting",
  "Accept, decline, counter-offer, or approve shared-truck splits",
  "All payout timelines and delivery schedules shown in IST",
] as const;

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-fg">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-surface-raised/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
          <Link href="/" className="flex items-center gap-3 outline-focus focus-visible:outline-2">
            <Image src="/logo-lockup.svg" alt="KhetSetu" width={154} height={34} priority />
          </Link>

          <nav className="hidden items-center gap-7 text-body-sm text-muted md:flex" aria-label="Landing sections">
            <a href="#how-it-works" className="transition-colors hover:text-fg">How it works</a>
            <a href="#net-returns" className="transition-colors hover:text-fg">Net returns</a>
            <a href="#workspaces" className="transition-colors hover:text-fg">Workspaces</a>
            <a href="#farmer-app" className="transition-colors hover:text-fg">Farmer app</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link href="/login">
              <Button variant="secondary" className="h-9 px-4">Sign in</Button>
            </Link>
            <Link href="/register" className="hidden sm:inline-flex">
              <Button className="h-9 px-4">Create buyer account</Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-surface-raised via-background to-background">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 right-0 h-96 w-96 rounded-full bg-primary-subtle/80 blur-3xl"
          />
          <div className="mx-auto grid max-w-6xl gap-12 px-6 py-14 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:py-20">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-subtle px-3.5 py-1.5 text-caption font-medium text-primary">
                <Sprout size={14} strokeWidth={1.75} />
                Pre-harvest supply coordination · India
              </span>

              <h1 className="mt-5 font-heading text-h1 font-semibold tracking-tight text-fg sm:text-display">
                Sell before harvest. Source with certainty.
              </h1>

              <p className="mt-4 max-w-xl text-body-lg text-muted">
                KhetSetu matches expected farm harvests with verified buyer demand before harvest, pools nearby lots into shared trucks, and shows farmers their exact net take-home after costs.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/register">
                  <Button className="h-11 px-6">
                    Start sourcing as a buyer
                    <ArrowRight size={17} strokeWidth={1.75} />
                  </Button>
                </Link>
                <Link href="/login">
                  <Button variant="secondary" className="h-11 px-5">
                    Sign in to workspace
                  </Button>
                </Link>
              </div>

              <ul className="mt-10 grid grid-cols-3 gap-5 border-t border-border pt-6">
                {HERO_STATS.map((stat) => (
                  <li key={stat.label}>
                    <p className="num font-heading text-h2 font-semibold text-fg">{stat.value}</p>
                    <p className="mt-1 text-body-sm text-muted">{stat.label}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative">
              <HeroProductPreview />
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-caption font-semibold uppercase tracking-wider text-primary">How KhetSetu works</p>
              <h2 className="mt-2 font-heading text-h1 font-semibold tracking-tight text-fg">
                From pre-harvest forecast to settled payout.
              </h2>
              <p className="mt-2.5 text-body text-muted">
                Built around real agricultural economics—no blind listings, no hidden deductions, and no half-empty pickups.
              </p>
            </div>
            <Badge tone="neutral" dot>PostGIS radius matching · AGMARKNET benchmarks</Badge>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.step} className="flex flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex size-10 items-center justify-center rounded-lg bg-primary-subtle text-primary">
                        <Icon size={20} strokeWidth={1.6} />
                      </span>
                      <span className="font-mono text-caption font-medium text-muted">STEP {item.step}</span>
                    </div>
                    <h3 className="mt-5 font-heading text-h3 font-semibold text-fg">{item.title}</h3>
                    <p className="mt-2.5 text-body-sm leading-relaxed text-muted">{item.body}</p>
                  </div>
                  <div className="mt-6 border-t border-border pt-4">
                    <span className="inline-flex items-center gap-1.5 text-caption font-medium text-primary">
                      <CheckCircle2 size={14} />
                      {item.tag}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Net Return vs Mandi Showcase (Deep Forest Green Band) */}
        <section id="net-returns" className="border-y border-[#1a3a27] bg-gradient-to-b from-[#0f291a] to-[#0a1d12] py-16 text-white lg:py-20">
          <div className="mx-auto max-w-6xl px-6">
            <NetReturnShowcase />
          </div>
        </section>

        {/* Connected Workspaces */}
        <section id="workspaces" className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-caption font-semibold uppercase tracking-wider text-primary">Role-based workspaces</p>
            <h2 className="mt-2 font-heading text-h1 font-semibold tracking-tight text-fg">
              One coordinated ledger for every participant.
            </h2>
            <p className="mt-2.5 text-body text-muted">
              Every team works from the same verified lots, agreements, weigh-ins, and settlement status.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {WORKSPACES.map((ws) => {
              const Icon = ws.icon;
              return (
                <Link key={ws.href} href={ws.href} className="group">
                  <Card className="flex h-full flex-col justify-between p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40">
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <span className="flex size-10 items-center justify-center rounded-lg bg-primary-subtle text-primary transition-colors group-hover:bg-primary group-hover:text-on-primary">
                          <Icon size={20} strokeWidth={1.6} />
                        </span>
                        <span className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-muted">
                          {ws.role}
                        </span>
                      </div>
                      <h3 className="mt-5 font-heading text-h3 font-semibold text-fg">{ws.title}</h3>
                      <p className="mt-2 text-body-sm text-muted">{ws.body}</p>
                    </div>

                    <p className="mt-6 inline-flex items-center gap-1.5 text-body-sm font-medium text-primary">
                      {ws.cta}
                      <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                    </p>
                  </Card>
                </Link>
              );
            })}
          </div>

          {/* Admin Console strip */}
          <Card className="mt-5 flex flex-wrap items-center justify-between gap-4 border-border bg-surface p-5">
            <div className="flex items-center gap-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-raised text-fg shadow-2xs">
                <ShieldCheck size={20} strokeWidth={1.6} />
              </span>
              <div>
                <p className="font-heading text-body font-semibold text-fg">Platform Admin Console</p>
                <p className="text-body-sm text-muted">
                  Verification reviews, dispute resolution, matching rules, crop catalogue, AGMARKNET price quality, and audit logs.
                </p>
              </div>
            </div>
            <a href={ADMIN_URL}>
              <Button variant="secondary">
                Open admin console
                <ArrowRight size={16} />
              </Button>
            </a>
          </Card>
        </section>

        {/* Farmer Mobile App Section */}
        <section id="farmer-app" className="border-t border-border bg-surface py-16 lg:py-20">
          <div className="mx-auto grid max-w-6xl gap-10 px-6 lg:grid-cols-[1fr_1fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-raised px-3 py-1 text-caption font-medium text-fg">
                <Globe2 size={14} className="text-primary" />
                EN · मराठी · हिंदी · বাংলা
              </span>
              <h2 className="mt-4 font-heading text-h1 font-semibold tracking-tight text-fg">
                Designed for farmers on the move.
              </h2>
              <p className="mt-3 text-body text-muted">
                The KhetSetu farmer mobile app works in regional languages with phone OTP onboarding, harvest forecast registration, and clear rupee take-home breakdowns before any truck leaves the farm.
              </p>

              <ul className="mt-6 space-y-3">
                {FARMER_FEATURES.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-body-sm text-fg">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-primary" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Mobile App Preview Mockup */}
            <Card className="mx-auto w-full max-w-md border-border bg-surface-raised p-6 shadow-m">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-on-primary">
                    <Smartphone size={18} strokeWidth={1.6} />
                  </span>
                  <div>
                    <p className="text-body-sm font-semibold text-fg">Farmer offer · Ramesh Jadhav</p>
                    <p className="text-caption text-muted">Niphad Farm · 1,200 kg Tomato (Grade A)</p>
                  </div>
                </div>
                <Badge tone="warning" dot>Expires 18h</Badge>
              </div>

              <div className="mt-4 rounded-xl bg-primary-subtle p-4">
                <p className="text-caption font-medium text-primary">Estimated net take-home</p>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <p className="num font-heading text-h1 font-semibold text-fg">₹27,300</p>
                  <p className="num text-body-sm font-medium text-primary">₹22.75 / kg</p>
                </div>
                <p className="mt-1.5 text-caption text-on-success-subtle">
                  +₹3,420 more than selling at Nashik APMC today
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-caption">
                <div className="rounded-lg border border-border bg-surface p-3">
                  <p className="flex items-center gap-1 text-muted">
                    <MapPin size={13} /> Collection hub
                  </p>
                  <p className="mt-1 font-medium text-fg">Sinnar Hub · 14 km</p>
                </div>
                <div className="rounded-lg border border-border bg-surface p-3">
                  <p className="flex items-center gap-1 text-muted">
                    <BadgeIndianRupee size={13} /> Payout rail
                  </p>
                  <p className="mt-1 font-medium text-fg">Within 24h of delivery</p>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mx-auto max-w-6xl px-6 py-16">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-gradient-to-br from-[#0f291a] to-[#173f27] p-8 text-white shadow-l sm:p-10 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2 className="font-heading text-h1 font-semibold tracking-tight text-white">
                Ready to coordinate your next harvest cycle?
              </h2>
              <p className="mt-2.5 text-body text-[#bdd0c3]">
                Register as a buyer to post requirements and inspect pooled supply, or sign in with your workspace account.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/register">
                <Button className="h-11 bg-white px-6 text-[#0f291a] hover:bg-[#e7f5eb]">
                  Create buyer account
                  <ArrowRight size={16} />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="secondary" className="h-11 border-white/25 bg-white/10 px-5 text-white hover:border-white/40 hover:bg-white/15">
                  Sign in
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-surface-raised">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-6 py-8 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <Image src="/logo-mark.svg" alt="KhetSetu" width={28} height={28} />
            <div>
              <p className="font-heading text-body-sm font-semibold text-fg">KhetSetu</p>
              <p className="text-caption text-muted">Pre-harvest agricultural supply-chain coordination</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-body-sm text-muted">
            <Link href="/buyer" className="hover:text-fg">Buyer</Link>
            <Link href="/fpo" className="hover:text-fg">FPO</Link>
            <Link href="/logistics" className="hover:text-fg">Logistics</Link>
            <Link href="/operations" className="hover:text-fg">Operations</Link>
            <a href={ADMIN_URL} className="text-primary hover:underline">Admin console</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
