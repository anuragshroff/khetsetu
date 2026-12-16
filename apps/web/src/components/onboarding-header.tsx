"use client";

import { Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/format";

export function OnboardingHeader({
  activeStep,
  onSaveLater,
  savingLater = false,
}: {
  activeStep: 2 | 3;
  onSaveLater: () => void;
  savingLater?: boolean;
}) {
  const step2Done = activeStep > 2;

  return (
    <header className="border-b border-border bg-surface-raised">
      <div className="mx-auto flex min-h-16 max-w-[1160px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="inline-flex items-center gap-2.5 outline-focus focus-visible:outline-2">
          <Image src="/logo-mark.svg" alt="" width={32} height={32} className="rounded-lg" />
          <span className="font-heading text-lg font-semibold tracking-tight text-fg">KhetSetu</span>
        </Link>

        <nav
          aria-label="Onboarding steps"
          className="order-3 flex w-full items-center justify-center gap-2 sm:order-2 sm:w-auto sm:gap-3"
        >
          <Link
            href="/register"
            className="flex items-center gap-2 rounded-md outline-focus focus-visible:outline-2"
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
              <Check size={13} strokeWidth={2.5} />
            </span>
            <span className="text-body-sm font-medium text-fg">Account</span>
          </Link>

          <span className="h-px w-5 bg-primary sm:w-10" aria-hidden="true" />

          <Link
            href="/business-details"
            aria-current={activeStep === 2 ? "step" : undefined}
            className="flex items-center gap-2 rounded-md outline-focus focus-visible:outline-2"
          >
            {step2Done ? (
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
                <Check size={13} strokeWidth={2.5} />
              </span>
            ) : (
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px] border-primary bg-surface-raised text-[12px] font-semibold text-primary">
                2
              </span>
            )}
            <span
              className={cn(
                "text-body-sm",
                activeStep === 2 ? "font-semibold text-primary" : "font-medium text-fg",
              )}
            >
              Business details
            </span>
          </Link>

          <span
            className={cn("h-px w-5 sm:w-10", step2Done ? "bg-primary" : "bg-border")}
            aria-hidden="true"
          />

          <Link
            href="/delivery-locations"
            aria-current={activeStep === 3 ? "step" : undefined}
            className="flex items-center gap-2 rounded-md outline-focus focus-visible:outline-2"
          >
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold",
                activeStep === 3
                  ? "bg-primary text-on-primary"
                  : "border border-border bg-surface-raised text-muted",
              )}
            >
              3
            </span>
            <span
              className={cn(
                "text-body-sm",
                activeStep === 3 ? "font-semibold text-primary" : "font-medium text-muted",
              )}
            >
              Delivery locations
            </span>
          </Link>
        </nav>

        <button
          type="button"
          onClick={onSaveLater}
          disabled={savingLater}
          className="order-2 cursor-pointer text-body-sm font-medium text-primary transition-colors hover:text-primary-hover hover:underline disabled:opacity-60 sm:order-3"
        >
          Save and finish later
        </button>
      </div>
    </header>
  );
}
