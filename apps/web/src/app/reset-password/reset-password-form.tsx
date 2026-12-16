"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, MailCheck } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button, Field, Input, Notice } from "@/components/ui";

const requestSchema = z.object({
  email: z.string().trim().min(1, "Enter your work email").email("Enter a valid email address"),
});
type RequestValues = z.infer<typeof requestSchema>;

const resetSchema = z
  .object({
    email: z.string().trim().min(1, "Enter your work email").email("Enter a valid email address"),
    token: z.string().trim().min(1, "Enter the reset token from your email"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    password_confirmation: z.string().min(1, "Confirm your new password"),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Passwords do not match",
    path: ["password_confirmation"],
  });
type ResetValues = z.infer<typeof resetSchema>;

export function ResetPasswordForm({ initialStep }: { initialStep?: "request" | "reset" }) {
  const params = useSearchParams();
  const urlToken = params.get("token") ?? "";
  const urlEmail = params.get("email") ?? "";

  const [manualStep, setManualStep] = useState<"request" | "reset" | "done" | null>(null);
  const step = manualStep ?? (urlToken ? "reset" : (initialStep ?? "request"));
  const [requestNotice, setRequestNotice] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const requestForm = useForm<RequestValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: { email: urlEmail },
  });

  const resetForm = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: {
      email: urlEmail,
      token: urlToken,
      password: "",
      password_confirmation: "",
    },
  });

  useEffect(() => {
    if (urlEmail) {
      requestForm.setValue("email", urlEmail);
      resetForm.setValue("email", urlEmail);
    }
    if (urlToken) {
      resetForm.setValue("token", urlToken);
    }
  }, [urlEmail, urlToken, requestForm, resetForm]);

  const [typedPassword, typedConfirm] = useWatch({
    control: resetForm.control,
    name: ["password", "password_confirmation"],
  });

  const onRequestSubmit = requestForm.handleSubmit(async (values) => {
    setRequestError(null);
    setRequestNotice(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRequestError(body?.errors?.email?.[0] ?? body?.message ?? "Unable to send reset link right now.");
        return;
      }
      resetForm.setValue("email", values.email);
      setRequestNotice(
        body?.message ?? "If a portal account matches that email, a reset link has been sent.",
      );
    } catch {
      setRequestError("Unable to connect. Please try again.");
    }
  });

  const onResetSubmit = resetForm.handleSubmit(async (values) => {
    setResetError(null);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const emailErr = body?.errors?.email?.[0];
        const tokenErr = body?.errors?.token?.[0];
        const passErr = body?.errors?.password?.[0];
        if (emailErr) resetForm.setError("email", { message: emailErr });
        if (tokenErr) resetForm.setError("token", { message: tokenErr });
        if (passErr) resetForm.setError("password", { message: passErr });
        setResetError(emailErr ?? tokenErr ?? passErr ?? body?.message ?? "Could not reset your password. Check your token and try again.");
        return;
      }
      setManualStep("done");
    } catch {
      setResetError("Unable to connect. Please try again.");
    }
  });

  if (step === "done") {
    return (
      <div className="w-full max-w-md space-y-6">
        <div className="flex size-12 items-center justify-center rounded-xl bg-success-subtle text-on-success-subtle">
          <CheckCircle2 size={24} strokeWidth={1.75} />
        </div>
        <div>
          <h2 className="font-heading text-h2 font-semibold text-fg">Password updated</h2>
          <p className="mt-2 text-body text-muted">
            Your KhetSetu portal password has been reset. Any older active sessions have been signed out for safety.
          </p>
        </div>
        <Link href="/login" className="block">
          <Button className="w-full">Back to Sign in</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[420px]">
      {step === "request" ? (
        <>
          <h2 className="font-heading text-[26px] leading-tight font-semibold tracking-tight text-fg sm:text-[28px]">
            Reset your password
          </h2>
          <p className="mt-1.5 text-body-sm text-muted">
            Enter your work email. We send a link that works for 30 minutes.
          </p>

          <form onSubmit={onRequestSubmit} className="mt-7 space-y-4" noValidate>
            <Field
              label="Work email"
              hint="Use the email you sign in with"
              error={requestForm.formState.errors.email?.message}
            >
              <Input
                type="email"
                autoComplete="email"
                placeholder="priya.n@freshmart.in"
                className="rounded-lg border-border bg-surface-raised text-fg placeholder:text-muted/70"
                {...requestForm.register("email")}
              />
            </Field>

            <Notice tone="info" className="rounded-xl border border-info/15 text-[12.5px] leading-relaxed">
              Lost access to your work email? Ask your team admin to re-invite you, or write to help@khetsetu.in.
            </Notice>

            {requestNotice ? (
              <Notice tone="success" className="flex items-start gap-2.5 rounded-xl">
                <MailCheck size={18} className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">{requestNotice}</p>
                  <p className="mt-1 text-[11.5px] opacity-90">
                    Local dev note: check <span className="font-mono">apps/api/storage/logs/laravel.log</span> for the reset URL.
                  </p>
                </div>
              </Notice>
            ) : null}

            {requestError ? (
              <p role="alert" className="rounded-lg bg-danger-subtle px-4 py-3 text-body-sm text-on-danger-subtle">
                {requestError}
              </p>
            ) : null}

            <Button
              type="submit"
              className="h-11 w-full cursor-pointer rounded-lg text-[14px] font-medium"
              disabled={requestForm.formState.isSubmitting}
            >
              {requestForm.formState.isSubmitting ? "Sending reset link…" : "Send reset link"}
            </Button>
          </form>

          <p className="mt-5 text-center text-body-sm text-muted">
            Remembered it?{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Back to sign in
            </Link>
          </p>

          <div className="mt-6 rounded-xl border border-border bg-surface p-4">
            <div className="flex items-start gap-3">
              <KeyRound size={18} className="mt-0.5 shrink-0 text-primary" />
              <div className="space-y-1">
                <p className="text-body-sm font-medium text-fg">Already have a reset token?</p>
                <p className="text-[12px] text-muted">
                  Open the link from your email, or enter your reset token manually to choose a new password.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const currentEmail = requestForm.getValues("email");
                    if (currentEmail) resetForm.setValue("email", currentEmail);
                    setManualStep("reset");
                  }}
                  className="cursor-pointer text-body-sm font-medium text-primary hover:underline"
                >
                  Enter token &amp; new password →
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="mb-6">
            <Link href="/login" className="inline-flex items-center gap-1.5 text-body-sm font-medium text-primary hover:underline">
              <ArrowLeft size={15} />
              Back to Sign in
            </Link>
          </div>
          <h2 className="font-heading text-h2 font-semibold text-fg">Set new password</h2>
          <p className="mt-2 text-body text-muted">
            Choose a new password for your KhetSetu workspace account.
          </p>

          <form onSubmit={onResetSubmit} className="mt-8 space-y-5" noValidate>
            <Field label="Work email" error={resetForm.formState.errors.email?.message}>
              <Input
                type="email"
                autoComplete="email"
                placeholder="you@company.in"
                readOnly={Boolean(urlToken && urlEmail)}
                {...resetForm.register("email")}
              />
            </Field>

            {urlToken ? (
              <input type="hidden" {...resetForm.register("token")} />
            ) : (
              <Field
                label="Reset token"
                error={resetForm.formState.errors.token?.message}
                hint="Paste the token from your password reset link."
              >
                <Input
                  type="text"
                  autoComplete="one-time-code"
                  placeholder="Paste reset token"
                  className="font-mono"
                  {...resetForm.register("token")}
                />
              </Field>
            )}

            <Field label="New password" error={resetForm.formState.errors.password?.message}>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  className="pr-10"
                  {...resetForm.register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted hover:text-fg"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>

            <Field label="Confirm new password" error={resetForm.formState.errors.password_confirmation?.message}>
              <div className="relative">
                <Input
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
                  className="pr-10"
                  {...resetForm.register("password_confirmation")}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted hover:text-fg"
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>

            <ul className="space-y-1 rounded-m border border-border/80 bg-surface px-3.5 py-2.5 text-caption text-muted">
              <li className={typedPassword.length >= 8 ? "font-medium text-on-success-subtle" : undefined}>
                {typedPassword.length >= 8 ? "✓" : "•"} At least 8 characters
              </li>
              <li
                className={
                  typedConfirm.length > 0 && typedPassword === typedConfirm
                    ? "font-medium text-on-success-subtle"
                    : undefined
                }
              >
                {typedConfirm.length > 0 && typedPassword === typedConfirm ? "✓" : "•"} Passwords match
              </li>
            </ul>

            {resetError ? (
              <p role="alert" className="rounded-m bg-danger-subtle px-4 py-3 text-body-sm text-on-danger-subtle">
                {resetError}
              </p>
            ) : null}

            <Button type="submit" className="w-full" disabled={resetForm.formState.isSubmitting}>
              {resetForm.formState.isSubmitting ? "Updating password…" : "Update password"}
            </Button>
          </form>

          {!urlToken ? (
            <p className="mt-5 text-center text-body-sm text-muted">
              Need a new reset link?{" "}
              <button
                type="button"
                onClick={() => setManualStep("request")}
                className="font-medium text-primary hover:underline"
              >
                Request reset email
              </button>
            </p>
          ) : null}
        </>
      )}

      <p className="mt-6 text-center text-body-sm text-muted">
        Farmers sign in on the KhetSetu mobile app with a phone OTP.
      </p>
    </div>
  );
}
