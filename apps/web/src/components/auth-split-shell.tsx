import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export type SplitStat = { value: string; label: string };

const DEFAULT_STATS: readonly SplitStat[] = [
  { value: "41", label: "Farmers per buyer on average" },
  { value: "8%", label: "Below mandi landed cost" },
  { value: "98%", label: "Deliveries on time" },
];

/**
 * Split-screen auth & onboarding layout matching KhetSetu's 42% / 58% green-and-white design.
 */
export function AuthSplitShell({
  heading,
  description,
  stats = DEFAULT_STATS,
  children,
}: {
  heading: string;
  description: string;
  stats?: readonly SplitStat[];
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[42%_58%]">
      <section className="flex flex-col justify-between gap-10 bg-primary p-8 text-on-primary lg:p-12">
        <Link href="/" className="inline-flex w-fit items-center gap-3 outline-focus focus-visible:outline-2">
          <Image src="/logo-mark.svg" alt="KhetSetu" width={40} height={40} className="rounded-m bg-white p-1" />
          <span className="font-heading text-h3 font-semibold">KhetSetu</span>
        </Link>

        <div className="max-w-md">
          <h1 className="font-heading text-h1 font-semibold tracking-tight lg:text-display">{heading}</h1>
          <p className="mt-4 text-body-lg opacity-90">{description}</p>
        </div>

        <ul className="grid grid-cols-3 gap-4 border-t border-white/15 pt-6 lg:gap-6">
          {stats.map((s) => (
            <li key={s.label}>
              <p className="num font-heading text-h2 font-semibold">{s.value}</p>
              <p className="mt-1 text-body-sm opacity-90">{s.label}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex items-center justify-center bg-surface-raised p-6 sm:p-8 lg:p-12">
        {children}
      </section>
    </div>
  );
}
