import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { BusinessDetailsOnboarding } from "./business-details-onboarding";

export const metadata = { title: "Business details" };

/** W3 · Buyer onboarding step 2 — Business verification */
export default function BusinessDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <Loading />
        </div>
      }
    >
      <BusinessDetailsOnboarding />
    </Suspense>
  );
}
