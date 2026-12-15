"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button, Field, Input } from "@/components/ui";
import type { Me } from "@/lib/types";
import { landingFor } from "@/lib/workspaces";

const schema = z.object({
  email: z.string().trim().min(1, "Enter your work email").email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

type Values = z.infer<typeof schema>;

const DEMO = [
  { label: "Buyer · FreshMart", email: "procurement@freshmart.test" },
  { label: "FPO · Nashik Agro", email: "sachin@nashikagro.test" },
  { label: "Logistics · Sahyadri", email: "dispatch@sahyadri.test" },
  { label: "Operations", email: "ops@khetsetu.test" },
];

export function LoginForm({ demo }: { demo: boolean }) {
  const next = useSearchParams().get("next");
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, setValue, formState } =
    useForm<Values>({
      resolver: zodResolver(schema),
      defaultValues: { email: "", password: "" },
    });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);

    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(
          body?.errors?.email?.[0] ??
          body?.message ??
          "Sign in failed. Try again."
        );
        return;
      }

      const user = body.data.user as Me;

      window.location.assign(
        landingFor(user.workspaces.map((w) => w.key), next)
      );
    } catch {
      setError("Unable to connect. Please try again.");
    }
  });

  return (
    <div className="w-full max-w-md">

      <h2 className="font-heading text-h2 text-gray-900">
        Sign in
      </h2>

      <p className="mt-2 text-body text-gray-500">
        Welcome back. Use the work email your team invited.
      </p>

      <form
        onSubmit={onSubmit}
        className="mt-8 space-y-5"
        noValidate
      >
        <Field
          label="Work email"
          error={formState.errors.email?.message}
        >
          <Input
            type="email"
            autoComplete="username"
            placeholder="you@company.in"
            {...register("email")}
          />
        </Field>

        <Field
          label="Password"
          error={formState.errors.password?.message}
        >
          <Input
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            {...register("password")}
          />
        </Field>

        <div className="flex justify-end">
          <a
            href="/forgot-password"
            className="text-sm font-medium text-green-700 hover:underline"
          >
            Forgot password?
          </a>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-md bg-danger-subtle px-4 py-3 text-body-sm text-on-danger-subtle"
          >
            {error}
          </p>
        )}

        <Button
          type="submit"
          className="w-full"
          disabled={formState.isSubmitting}
        >
          {formState.isSubmitting ? "Signing in..." : "Sign in"}
        </Button>
      </form>

      <div className="mt-6">
        <button
          type="button"
          className="w-full rounded-md border border-gray-300 px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
          onClick={() => alert("Phone code login is not connected yet.")}
        >
          Get a code on my phone instead
        </button>
      </div>

      <p className="mt-6 text-center text-sm text-gray-500">
        New to KhetSetu?{" "}
        <a
          href="/register"
          className="font-semibold text-green-700 hover:underline"
        >
          Create a buyer account
        </a>
      </p>

      {demo && (
        <div className="mt-8 rounded-lg border border-dashed border-gray-300 p-4">
          <p className="text-caption text-gray-500">
            Demo accounts (password: password)
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {DEMO.map((d) => (
              <button
                key={d.email}
                type="button"
                className="rounded-full border border-gray-300 px-3 py-1.5 text-caption hover:border-green-700 hover:text-green-700"
                onClick={() => {
                  setValue("email", d.email);
                  setValue("password", "password");
                }}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}