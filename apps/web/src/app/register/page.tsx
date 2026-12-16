import { Suspense } from "react";
import { AuthSplitShell } from "@/components/auth-split-shell";
import { RegisterForm } from "./register-form";

export const metadata = { title: "Create a buyer account" };

/** W2 · Buyer registration */
export default function RegisterPage() {
  return (
    <AuthSplitShell
      heading="Start sourcing from farms this week"
      description="Create your account, verify your business once, then post your first requirement. Farmers near you start offering within a day."
    >
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthSplitShell>
  );
}
