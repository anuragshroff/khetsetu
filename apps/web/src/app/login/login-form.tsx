"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button, Input, Notice } from "@/components/ui";
import { cn } from "@/lib/format";
import type { Me } from "@/lib/types";
import { landingFor } from "@/lib/workspaces";

const emailSchema = z.object({
  email: z.string().trim().min(1, "Enter your work email").email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});
type EmailValues = z.infer<typeof emailSchema>;

function normalizeIndianPhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]+/g, "");
  if (/^[6-9]\d{9}$/.test(cleaned)) return `+91${cleaned}`;
  return cleaned;
}

const phoneSchema = z.object({
  phone: z
    .string()
    .trim()
    .transform(normalizeIndianPhone)
    .refine((v) => /^\+91[6-9]\d{9}$/.test(v), "Enter a valid 10-digit Indian mobile number"),
});

const otpVerifySchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

const DEMO = [
  { label: "Buyer · FreshMart", email: "procurement@freshmart.test" },
  { label: "FPO · Nashik Agro", email: "sachin@nashikagro.test" },
  { label: "Logistics · Sahyadri", email: "dispatch@sahyadri.test" },
  { label: "Operations", email: "ops@khetsetu.test" },
];

function AuthField({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-fg">{label}</span>
      {children}
      {error || hint ? (
        <span className={cn("text-[11.5px]", error ? "text-danger" : "text-muted")}>
          {error ?? hint}
        </span>
      ) : null}
    </label>
  );
}

export function LoginForm({ demo }: { demo: boolean }) {
  const next = useSearchParams().get("next");
  const [mode, setMode] = useState<"email" | "phone">("email");
  const [otpSentTo, setOtpSentTo] = useState<string | null>(null);
  const [otpNotice, setOtpNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const emailForm = useForm<EmailValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "", password: "" },
  });

  const phoneForm = useForm<z.input<typeof phoneSchema>, unknown, z.output<typeof phoneSchema>>({
    resolver: zodResolver(phoneSchema),
    defaultValues: { phone: "" },
  });

  const otpForm = useForm<z.infer<typeof otpVerifySchema>>({
    resolver: zodResolver(otpVerifySchema),
    defaultValues: { code: "" },
  });

  const onEmailSubmit = emailForm.handleSubmit(async (values) => {
    setError(null);
    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body?.errors?.email?.[0] ?? body?.message ?? "Sign in failed. Try again.");
        return;
      }

      const user = body.data.user as Me;
      window.location.assign(landingFor(user.workspaces.map((w) => w.key), next));
    } catch {
      setError("Unable to connect. Please try again.");
    }
  });

  const onSendOtp = phoneForm.handleSubmit(async (values) => {
    setError(null);
    setOtpNotice(null);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: values.phone }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body?.errors?.phone?.[0] ?? body?.message ?? "Could not send verification code.");
        return;
      }
      setOtpSentTo(values.phone);
      setOtpNotice("We sent a 6-digit code to your phone.");
    } catch {
      setError("Unable to connect. Please try again.");
    }
  });

  const onVerifyOtp = otpForm.handleSubmit(async (values) => {
    if (!otpSentTo) return;
    setError(null);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: otpSentTo, code: values.code }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body?.errors?.code?.[0] ?? body?.message ?? "Could not verify that code.");
        return;
      }
      const user = body.data.user as Me;
      window.location.assign(landingFor(user.workspaces.map((w) => w.key), next));
    } catch {
      setError("Unable to connect. Please try again.");
    }
  });

  return (
    <div className="w-full max-w-[420px]">
      <h2 className="font-heading text-[26px] leading-tight font-semibold tracking-tight text-fg sm:text-[28px]">
        Sign in
      </h2>
      <p className="mt-1.5 text-body-sm text-muted">
        {mode === "email"
          ? "Welcome back. Use the work email your team invited."
          : "Enter your registered mobile number to sign in with a one-time code."}
      </p>

      {mode === "email" ? (
        <form onSubmit={onEmailSubmit} className="mt-7 space-y-4" noValidate>
          <AuthField
            label="Work email"
            hint="We never share it with farmers or other buyers"
            error={emailForm.formState.errors.email?.message}
          >
            <Input
              type="email"
              autoComplete="username"
              placeholder="priya.n@freshmart.in"
              className="rounded-lg border-border bg-surface-raised text-fg placeholder:text-muted/70"
              {...emailForm.register("email")}
            />
          </AuthField>

          <AuthField
            label="Password"
            hint="At least 10 characters"
            error={emailForm.formState.errors.password?.message}
          >
            <Input
              type="password"
              autoComplete="current-password"
              placeholder="••••••••••"
              className="rounded-lg border-border bg-surface-raised text-fg placeholder:text-muted/70"
              {...emailForm.register("password")}
            />
          </AuthField>

          <div className="flex justify-end">
            <Link href="/forgot-password" className="text-[13px] font-medium text-primary hover:underline">
              Forgot password?
            </Link>
          </div>

          {error ? (
            <p role="alert" className="rounded-lg bg-danger-subtle px-4 py-3 text-body-sm text-on-danger-subtle">
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            className="h-11 w-full cursor-pointer rounded-lg text-[14px] font-medium"
            disabled={emailForm.formState.isSubmitting}
          >
            {emailForm.formState.isSubmitting ? "Signing in..." : "Sign in"}
          </Button>
        </form>
      ) : !otpSentTo ? (
        <form onSubmit={onSendOtp} className="mt-7 space-y-4" noValidate>
          <AuthField
            label="Mobile number"
            hint="Use the number linked to your buyer or portal account"
            error={phoneForm.formState.errors.phone?.message}
          >
            <Input
              type="tel"
              autoComplete="tel"
              placeholder="+91 98450 11872"
              className="rounded-lg border-border bg-surface-raised text-fg placeholder:text-muted/70"
              {...phoneForm.register("phone")}
            />
          </AuthField>

          {error ? (
            <p role="alert" className="rounded-lg bg-danger-subtle px-4 py-3 text-body-sm text-on-danger-subtle">
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            className="h-11 w-full cursor-pointer rounded-lg text-[14px] font-medium"
            disabled={phoneForm.formState.isSubmitting}
          >
            {phoneForm.formState.isSubmitting ? "Sending code..." : "Send verification code"}
          </Button>
        </form>
      ) : (
        <form onSubmit={onVerifyOtp} className="mt-7 space-y-4" noValidate>
          {otpNotice ? <Notice tone="success">{otpNotice}</Notice> : null}

          <AuthField
            label={`6-digit code sent to ${otpSentTo}`}
            hint="Check SMS or local Laravel logs during development"
            error={otpForm.formState.errors.code?.message}
          >
            <Input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              className="num rounded-lg border-border bg-surface-raised font-mono tracking-widest text-fg"
              {...otpForm.register("code")}
            />
          </AuthField>

          {error ? (
            <p role="alert" className="rounded-lg bg-danger-subtle px-4 py-3 text-body-sm text-on-danger-subtle">
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            className="h-11 w-full cursor-pointer rounded-lg text-[14px] font-medium"
            disabled={otpForm.formState.isSubmitting}
          >
            {otpForm.formState.isSubmitting ? "Verifying..." : "Verify & sign in"}
          </Button>

          <button
            type="button"
            onClick={() => {
              setOtpSentTo(null);
              setOtpNotice(null);
              setError(null);
            }}
            className="w-full cursor-pointer text-center text-[13px] font-medium text-primary hover:underline"
          >
            Change mobile number
          </button>
        </form>
      )}

      <div className="mt-3">
        <button
          type="button"
          className="h-11 w-full cursor-pointer rounded-lg border border-border bg-surface-raised px-4 text-[13.5px] font-medium text-fg transition-colors hover:border-primary/30 hover:bg-surface"
          onClick={() => {
            setError(null);
            setOtpNotice(null);
            setOtpSentTo(null);
            setMode((m) => (m === "email" ? "phone" : "email"));
          }}
        >
          {mode === "email" ? "Get a code on my phone instead" : "Sign in with work email & password instead"}
        </button>
      </div>

      <p className="mt-5 text-center text-body-sm text-muted">
        New to KhetSetu?{" "}
        <Link href="/register" className="font-medium text-primary hover:underline">
          Create a buyer account
        </Link>
      </p>

      {demo ? (
        <div className="mt-7 rounded-xl border border-dashed border-border p-4">
          <p className="text-[12px] text-muted">Demo accounts (password: password)</p>

          <div className="mt-3 flex flex-wrap gap-2">
            {DEMO.map((d) => (
              <button
                key={d.email}
                type="button"
                className="cursor-pointer rounded-full border border-border px-3 py-1.5 text-[12px] text-fg transition-colors hover:border-primary hover:text-primary"
                onClick={() => {
                  setMode("email");
                  setError(null);
                  emailForm.setValue("email", d.email);
                  emailForm.setValue("password", "password");
                }}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
