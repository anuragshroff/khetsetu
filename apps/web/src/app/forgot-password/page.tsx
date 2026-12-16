import { Suspense } from "react";
import { AuthSplitShell } from "@/components/auth-split-shell";
import { Loading } from "@/components/ui";
import { ResetPasswordForm } from "@/app/reset-password/reset-password-form";

export const metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <AuthSplitShell
      heading="Get back to your procurement desk."
      description="Request a secure reset link for your work email and get right back to your KhetSetu workspace."
    >
      <Suspense fallback={<Loading />}>
        <ResetPasswordForm initialStep="request" />
      </Suspense>
    </AuthSplitShell>
  );
}
