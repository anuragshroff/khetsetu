import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

/** W1 · Sign in */
export default function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-on-primary lg:flex">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.svg" alt="" width={40} height={40} className="rounded-m bg-white p-1" />
          <span className="font-heading text-h3">KhetSetu</span>
        </div>
        <div className="max-w-md">
          <h1 className="font-heading text-display">Sell before harvest.</h1>
          <p className="mt-4 text-body-lg opacity-90">
            Buyers post what they need. Farmers see their take-home after transport and handling. We pool the farms and book one truck.
          </p>
        </div>
        <ul className="grid grid-cols-3 gap-6 text-body-sm opacity-90">
          <li><p className="font-heading text-h2">Net</p>price shown before farmers commit</li>
          <li><p className="num font-heading text-h2">24 h</p>to farmer payout</li>
          <li><p className="num font-heading text-h2">1 truck</p>for many farms</li>
        </ul>
      </section>
      <section className="flex items-center justify-center p-8">
        <Suspense>
          <LoginForm demo={process.env.NODE_ENV !== "production"} />
        </Suspense>
      </section>
    </div>
  );
}
