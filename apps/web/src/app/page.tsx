import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui";

const portals = [
  { href: "/buyer", title: "Buyer portal", body: "Post requirements, see pooled supply, track shipments." },
  { href: "/fpo", title: "FPO dashboard", body: "Member forecasts and collective selling." },
  { href: "/logistics", title: "Logistics", body: "Load board, quotes and trip delivery." },
  { href: "/operations", title: "Operations", body: "Consolidation board and farmer settlements." },
];

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL ?? "http://localhost:8000/admin";

export default function Home() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <Image src="/logo-lockup.svg" alt="KhetSetu" width={220} height={48} priority />
      <h1 className="mt-10 font-heading text-display">Sell before harvest.</h1>
      <p className="mt-3 text-body-lg text-muted">Connect expected harvests with verified buyer demand, with net returns shown after costs.</p>
      <Link href="/login" className="mt-8 inline-flex h-11 items-center rounded-m bg-primary px-5 text-body-sm text-on-primary hover:bg-primary-hover">Sign in to your workspace</Link>
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {portals.map((p) => (
          <Link key={p.href} href={p.href}>
            <Card className="group h-full p-6 hover:border-primary">
              <p className="flex items-center justify-between font-heading text-h3">
                {p.title} <ArrowRight className="text-muted group-hover:text-primary" size={20} strokeWidth={1.5} />
              </p>
              <p className="mt-2 text-body-sm text-muted">{p.body}</p>
            </Card>
          </Link>
        ))}
      </div>
      <p className="mt-8 text-body-sm text-muted">
        Platform admin lives in the Laravel app: <a className="text-primary" href={ADMIN_URL}>{ADMIN_URL}</a>
      </p>
    </main>
  );
}
