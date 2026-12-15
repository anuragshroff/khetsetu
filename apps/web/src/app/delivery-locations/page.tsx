import { Suspense } from "react";
import { AuthSplitShell } from "@/components/auth-split-shell";
import { Loading } from "@/components/ui";
import { DeliveryLocationsOnboarding } from "./delivery-locations-onboarding";

export const metadata = { title: "Delivery locations" };

/** W4 · Delivery locations setup */
export default function DeliveryLocationsOnboardingPage() {
  return (
    <AuthSplitShell
      heading="Where should farms deliver?"
      description="Add your distribution centres and receiving docks. KhetSetu matches verified farmers nearby and calculates landed cost to each dock."
    >
      <Suspense fallback={<Loading />}>
        <DeliveryLocationsOnboarding />
      </Suspense>
    </AuthSplitShell>
  );
}
