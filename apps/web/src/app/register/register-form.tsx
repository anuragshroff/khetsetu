"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button, Input } from "@/components/ui";
import { cn } from "@/lib/format";

function normalizeIndianPhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]+/g, "");
  if (/^[6-9]\d{9}$/.test(cleaned)) return `+91${cleaned}`;
  return cleaned;
}

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(120),
  phone: z
    .string()
    .trim()
    .transform(normalizeIndianPhone)
    .refine((v) => /^\+91[6-9]\d{9}$/.test(v), "Enter a valid 10-digit Indian mobile number"),
  company_name: z.string().trim().min(2, "Enter your registered company name").max(180),
  email: z.string().trim().min(1, "Enter your work email").email("Enter a valid work email address").max(255),
  password: z
    .string()
    .min(10, "Use at least 10 characters")
    .refine((v) => /\d/.test(v), "Include at least one number"),
});

type Values = z.input<typeof schema>;
type Output = z.output<typeof schema>;

function RegisterField({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-fg">{label}</span>
      {children}
      <span className={cn("text-[11.5px]", error ? "text-danger" : "text-muted")}>
        {error ?? hint}
      </span>
    </label>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const { register, handleSubmit, setError, formState } = useForm<Values, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      phone: "",
      company_name: "",
      email: "",
      password: "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        const fieldErrors = body?.errors as Record<string, string[]> | undefined;
        if (fieldErrors) {
          for (const key of ["name", "phone", "company_name", "email", "password"] as const) {
            if (fieldErrors[key]?.[0]) {
              setError(key, { message: fieldErrors[key][0] });
            }
          }
        }
        setServerError(
          body?.errors?.email?.[0] ??
            body?.errors?.phone?.[0] ??
            body?.message ??
            "Could not create your account. Try again.",
        );
        return;
      }

      if (typeof window !== "undefined" && !window.localStorage.getItem("ks_buyer_receiving_contact")) {
        const formattedPhone = values.phone.startsWith("+91") && values.phone.length === 13
          ? `+91 ${values.phone.slice(3, 8)} ${values.phone.slice(8)}`
          : values.phone;
        window.localStorage.setItem("ks_buyer_receiving_contact", `${values.name} · ${formattedPhone}`);
      }

      router.push("/business-details");
      router.refresh();
    } catch {
      setServerError("Unable to connect. Please try again.");
    }
  });

  return (
    <div className="w-full max-w-[440px]">
      <h2 className="font-heading text-[26px] leading-tight font-semibold tracking-tight text-fg sm:text-[28px]">
        Create a buyer account
      </h2>
      <p className="mt-1.5 text-body-sm text-muted">
        Free to join. We check your business before your first order.
      </p>

      <form onSubmit={onSubmit} className="mt-7 space-y-4" noValidate>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <RegisterField
            label="Full name"
            hint="Shown on agreements"
            error={formState.errors.name?.message}
          >
            <Input
              type="text"
              autoComplete="name"
              placeholder="Priya Nair"
              className="rounded-lg border-border bg-surface-raised text-fg placeholder:text-muted/70"
              {...register("name")}
            />
          </RegisterField>

          <RegisterField
            label="Mobile number"
            hint="For delivery alerts"
            error={formState.errors.phone?.message}
          >
            <Input
              type="tel"
              autoComplete="tel"
              placeholder="+91 98450 11872"
              className="rounded-lg border-border bg-surface-raised text-fg placeholder:text-muted/70"
              {...register("phone")}
            />
          </RegisterField>
        </div>

        <RegisterField
          label="Company name"
          hint="As registered for GST"
          error={formState.errors.company_name?.message}
        >
          <Input
            type="text"
            autoComplete="organization"
            placeholder="FreshMart Foods Pvt Ltd"
            className="rounded-lg border-border bg-surface-raised text-fg placeholder:text-muted/70"
            {...register("company_name")}
          />
        </RegisterField>

        <RegisterField
          label="Work email"
          hint="We never share it with farmers or other buyers"
          error={formState.errors.email?.message}
        >
          <Input
            type="email"
            autoComplete="email"
            placeholder="priya.n@freshmart.in"
            className="rounded-lg border-border bg-surface-raised text-fg placeholder:text-muted/70"
            {...register("email")}
          />
        </RegisterField>

        <RegisterField
          label="Create password"
          hint="At least 10 characters, with a number"
          error={formState.errors.password?.message}
        >
          <Input
            type="password"
            autoComplete="new-password"
            placeholder="••••••••••"
            className="rounded-lg border-border bg-surface-raised text-fg placeholder:text-muted/70"
            {...register("password")}
          />
        </RegisterField>

        <p className="pt-0.5 text-[12px] leading-relaxed text-muted">
          By creating an account you agree to the Buyer Terms, including payment into escrow before each pickup.
        </p>

        {serverError ? (
          <p role="alert" className="rounded-lg bg-danger-subtle px-4 py-3 text-body-sm text-on-danger-subtle">
            {serverError}
          </p>
        ) : null}

        <Button
          type="submit"
          disabled={formState.isSubmitting}
          className="h-11 w-full cursor-pointer rounded-lg text-[14px] font-medium"
        >
          {formState.isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="mt-5 text-center text-body-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
