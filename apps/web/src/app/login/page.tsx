import { Suspense } from "react";
import { LoginForm } from "./login-form";
import Image from "next/image";
export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[42%_58%]">

      {/* LEFT GREEN SECTION */}
      <section className="flex flex-col justify-between bg-primary p-12 text-on-primary">

        <div className="flex items-center gap-3">
          <Image
            src="/logo-mark.svg"
            alt="KhetSetu"
            width={40}
            height={40}
            className="rounded-md bg-white p-1"
          />
          <span className="font-heading text-h3">
            KhetSetu
          </span>
        </div>

        <div className="max-w-md">
          <h1 className="font-heading text-display">
            Secure your supply before harvest.
          </h1>

          <p className="mt-4 text-body-lg opacity-90">
            Book graded produce from 2,400 farmers
            across Nashik. One agreement, pooled lots
            and tracked delivery to your DC.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-6">
          <div>
            <p className="font-heading text-h2">41</p>
            <p className="text-body-sm">
              Farmers per buyer on average
            </p>
          </div>

          <div>
            <p className="font-heading text-h2">8%</p>
            <p className="text-body-sm">
              Below mandi landed cost
            </p>
          </div>

          <div>
            <p className="font-heading text-h2">98%</p>
            <p className="text-body-sm">
              Deliveries on time
            </p>
          </div>
        </div>

      </section>

      {/* RIGHT WHITE SECTION */}
      <section className="flex items-center justify-center bg-white p-8">
        <Suspense>
          <LoginForm demo={process.env.NODE_ENV !== "production"} />
        </Suspense>
      </section>

    </div>
  );
}