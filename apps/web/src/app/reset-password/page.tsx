import { Suspense } from "react";
import { AuthSplitShell } from "@/components/auth-split-shell";
import { Loading } from "@/components/ui";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata = { title: "Reset password" };

export default function ResetPasswordPage() {
  return (
    <AuthSplitShell
      heading="Get back to your procurement desk."
      description="Reset your portal password to manage buyer requirements, pooled farmer lots, agreements and tracked delivery to your DC."
    >
      <Suspense fallback={<Loading />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthSplitShell>
  );
}
