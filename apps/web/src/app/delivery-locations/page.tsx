import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { DeliveryLocationsOnboarding } from "./delivery-locations-onboarding";

export const metadata = { title: "Delivery locations" };

/** W4 · Buyer onboarding step 3 — Delivery locations setup */
export default function DeliveryLocationsOnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <Loading />
        </div>
      }
    >
      <DeliveryLocationsOnboarding />
    </Suspense>
  );
}
