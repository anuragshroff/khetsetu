"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, FileText, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { OnboardingHeader } from "@/components/onboarding-header";
import { Button, Input, Notice } from "@/components/ui";
import { cn } from "@/lib/format";

const BUSINESS_TYPES = [
  { value: "retailer", label: "Retail chain" },
  { value: "processor", label: "Food processor" },
  { value: "exporter", label: "Exporter" },
  { value: "restaurant", label: "Hotel & catering" },
  { value: "wholesaler", label: "Wholesaler" },
] as const;

type BusinessTypeValue = (typeof BUSINESS_TYPES)[number]["value"];

type BuyerProfileResponse = {
  business_name?: string;
  business_type?: string;
  gstin?: string | null;
  pan?: string | null;
  monthly_volume_kg?: number | null;
  gst_certificate_name?: string | null;
  gst_certificate_size?: number | null;
  verification_status?: string;
};

const GST_STATES: Record<string, string> = {
  "01": "Jammu & Kashmir",
  "02": "Himachal Pradesh",
  "03": "Punjab",
  "04": "Chandigarh",
  "05": "Uttarakhand",
  "06": "Haryana",
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  "10": "Bihar",
  "11": "Sikkim",
  "19": "West Bengal",
  "20": "Jharkhand",
  "21": "Odisha",
  "22": "Chhattisgarh",
  "23": "Madhya Pradesh",
  "24": "Gujarat",
  "27": "Maharashtra",
  "29": "Karnataka",
  "30": "Goa",
  "32": "Kerala",
  "33": "Tamil Nadu",
  "36": "Telangana",
  "37": "Andhra Pradesh",
};

const WHY_WE_ASK = [
  "An escrow account opens in your company name",
  "GST invoices are raised for every delivery",
  "Farmers see a Verified badge on your offers",
] as const;

const STORAGE_BUSINESS_KEY = "ks_buyer_business_details";

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

const schema = z.object({
  business_name: z.string().trim().min(2, "Enter your legal company name").max(180),
  gstin: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => v === "" || GSTIN_RE.test(v), "Enter a valid 15-character GSTIN"),
  pan: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => v === "" || PAN_RE.test(v), "Enter a valid 10-character PAN"),
  monthly_volume_kg: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || /^\d[\d,\s]*$/.test(v),
      "Enter monthly volume in kg as a whole number",
    ),
  business_type: z.enum(["retailer", "processor", "exporter", "restaurant", "wholesaler"]),
});

type FormValues = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>;

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function gstinHint(gstin: string | undefined, isPreview: boolean): string {
  const code = (gstin ?? "").trim().toUpperCase();
  if (GSTIN_RE.test(code)) {
    const state = GST_STATES[code.slice(0, 2)];
    if (isPreview && code === "27AACCF4821K1Z5") {
      return "Maharashtra · active since 2016";
    }
    return state ? `${state} · GSTIN format verified` : "GSTIN format verified";
  }
  return "15-character GST identification number";
}

function BusinessField({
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

export function BusinessDetailsOnboarding() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [authState, setAuthState] = useState<"checking" | "authenticated" | "guest">("checking");
  const [saving, setSaving] = useState(false);
  const [uploadingCert, setUploadingCert] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [certificate, setCertificate] = useState<{
    name: string;
    meta: string;
    badge: "Verified" | "Uploaded" | null;
  }>({
    name: "GST_certificate_FreshMart.pdf",
    meta: "1.2 MB · matched with GSTIN on the government portal",
    badge: "Verified",
  });

  const { register, handleSubmit, control, reset, setValue, setError, formState } = useForm<
    FormValues,
    unknown,
    FormOutput
  >({
    resolver: zodResolver(schema),
    defaultValues: {
      business_name: "",
      gstin: "",
      pan: "",
      monthly_volume_kg: "",
      business_type: "retailer",
    },
  });

  const [gstinVal, panVal, selectedType] = useWatch({
    control,
    name: ["gstin", "pan", "business_type"],
  });

  useEffect(() => {
    let cancelled = false;

    fetch("/api/ks/buyer/profile", { cache: "no-store" })
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) {
          setAuthState("guest");
          const raw = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_BUSINESS_KEY) : null;
          const preview = raw ? (JSON.parse(raw) as Record<string, string>) : {};
          reset({
            business_name: preview.business_name ?? "FreshMart Foods Pvt Ltd",
            gstin: preview.gstin ?? "27AACCF4821K1Z5",
            pan: preview.pan ?? "AACCF4821K",
            monthly_volume_kg: preview.monthly_volume_kg ?? "25,000",
            business_type: (preview.business_type as BusinessTypeValue) || "retailer",
          });
          return;
        }

        const json = await res.json().catch(() => null);
        const profile = (json?.data ?? {}) as BuyerProfileResponse;

        const validTypes = new Set<BusinessTypeValue>(BUSINESS_TYPES.map((t) => t.value));
        const mappedType: BusinessTypeValue =
          profile.business_type && validTypes.has(profile.business_type as BusinessTypeValue)
            ? (profile.business_type as BusinessTypeValue)
            : "retailer";

        setAuthState("authenticated");
        reset({
          business_name: profile.business_name ?? "",
          gstin: profile.gstin ?? "",
          pan: profile.pan ?? "",
          monthly_volume_kg:
            profile.monthly_volume_kg != null
              ? profile.monthly_volume_kg.toLocaleString("en-IN")
              : "",
          business_type: mappedType,
        });

        const isVerified = profile.verification_status === "approved";
        if (profile.gst_certificate_name) {
          const sizeLabel = profile.gst_certificate_size ? `${formatBytes(profile.gst_certificate_size)} · ` : "";
          setCertificate({
            name: profile.gst_certificate_name,
            meta: isVerified
              ? `${sizeLabel}matched with GSTIN on the government portal`
              : `${sizeLabel}uploaded · pending GST check`,
            badge: isVerified ? "Verified" : "Uploaded",
          });
        } else if (isVerified && profile.gstin) {
          setCertificate({
            name: `GST_certificate_${(profile.business_name ?? "Buyer").split(/\s+/)[0]}.pdf`,
            meta: "Matched with GSTIN on the government portal",
            badge: "Verified",
          });
        } else {
          setCertificate({
            name: "Upload GST certificate (PDF or image)",
            meta: "Optional now — helps our team confirm your GST within 2 hours",
            badge: null,
          });
        }
      })
      .catch(() => {
        if (cancelled) return;
        setAuthState("guest");
        reset({
          business_name: "FreshMart Foods Pvt Ltd",
          gstin: "27AACCF4821K1Z5",
          pan: "AACCF4821K",
          monthly_volume_kg: "25,000",
          business_type: "retailer",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [reset]);

  function handleGstinBlur(raw: string) {
    const upper = raw.trim().toUpperCase();
    if (GSTIN_RE.test(upper) && !panVal?.trim()) {
      setValue("pan", upper.slice(2, 12), { shouldDirty: true, shouldValidate: true });
    }
  }

  async function handleFileChange(file: File | undefined) {
    if (!file) return;
    setServerError(null);

    if (authState !== "authenticated") {
      setCertificate({
        name: file.name,
        meta: `${formatBytes(file.size)} · preview only (sign in to upload)`,
        badge: "Uploaded",
      });
      return;
    }

    setUploadingCert(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/buyer/certificate", {
        method: "POST",
        headers: { "x-ks-client": "web" },
        body: form,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.success === false) {
        setServerError(json?.errors?.file?.[0] ?? json?.message ?? "Could not upload GST certificate.");
        return;
      }
      const p = (json?.data ?? {}) as BuyerProfileResponse;
      const isVerified = p.verification_status === "approved";
      setCertificate({
        name: p.gst_certificate_name ?? file.name,
        meta: `${formatBytes(p.gst_certificate_size ?? file.size)} · ${isVerified ? "matched with GSTIN on the government portal" : "uploaded · pending GST check"}`,
        badge: isVerified ? "Verified" : "Uploaded",
      });
    } catch {
      setServerError("Unable to upload certificate right now.");
    } finally {
      setUploadingCert(false);
    }
  }

  const submitTo = (destination: string) =>
    handleSubmit(async (values) => {
      setServerError(null);

      if (authState !== "authenticated") {
        if (typeof window !== "undefined") {
          window.localStorage.setItem(STORAGE_BUSINESS_KEY, JSON.stringify(values));
        }
        router.push(destination === "/buyer" ? "/login?next=%2Fbuyer" : destination);
        return;
      }

      const numericVolume = values.monthly_volume_kg.replace(/[,\s]+/g, "");
      setSaving(true);
      try {
        const res = await fetch("/api/ks/buyer/profile", {
          method: "PATCH",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "x-ks-client": "web",
          },
          body: JSON.stringify({
            business_name: values.business_name,
            business_type: values.business_type,
            gstin: values.gstin || null,
            pan: values.pan || null,
            monthly_volume_kg: numericVolume ? Number(numericVolume) : null,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json?.success === false) {
          const errs = json?.errors as Record<string, string[]> | undefined;
          if (errs) {
            for (const k of ["business_name", "gstin", "pan", "business_type", "monthly_volume_kg"] as const) {
              if (errs[k]?.[0]) setError(k, { message: errs[k][0] });
            }
          }
          setServerError(json?.message ?? "Could not save business details.");
          return;
        }
      } catch {
        setServerError("Unable to connect. Please try again.");
        return;
      } finally {
        setSaving(false);
      }

      router.push(destination);
    });

  return (
    <div className="min-h-screen bg-background text-fg">
      <OnboardingHeader
        activeStep={2}
        savingLater={saving}
        onSaveLater={() => {
          void submitTo("/buyer")();
        }}
      />

      <main className="mx-auto max-w-[1040px] px-4 py-8 sm:px-6 lg:py-10">
        {authState === "guest" ? (
          <Notice
            tone="info"
            className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-info/15"
          >
            <span>Preview mode — showing sample business verification details. Sign in to save to your buyer account.</span>
            <Link href="/login?next=%2Fbusiness-details" className="font-semibold underline">
              Sign in →
            </Link>
          </Notice>
        ) : null}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_310px]">
          <section className="rounded-2xl border border-border bg-surface-raised p-6 shadow-[0_1px_3px_rgba(15,38,24,0.04)] sm:p-8">
            <h1 className="font-heading text-[26px] leading-[1.2] font-semibold tracking-tight text-fg sm:text-[28px]">
              Verify your business
            </h1>
            <p className="mt-1.5 text-body-sm text-muted">
              Farmers lock their price only with verified buyers. Most checks finish in under 2 hours on working days.
            </p>

            <form onSubmit={submitTo("/delivery-locations")} className="mt-6 space-y-5" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <BusinessField
                  label="Legal company name"
                  hint="Filled from your GST record"
                  error={formState.errors.business_name?.message}
                >
                  <Input
                    type="text"
                    placeholder="FreshMart Foods Pvt Ltd"
                    className="rounded-xl border-border bg-surface-raised"
                    disabled={authState === "checking"}
                    {...register("business_name")}
                  />
                </BusinessField>

                <BusinessField
                  label="GSTIN"
                  hint={gstinHint(gstinVal, authState === "guest")}
                  error={formState.errors.gstin?.message}
                >
                  <Input
                    type="text"
                    placeholder="27AACCF4821K1Z5"
                    maxLength={15}
                    className="rounded-xl border-border bg-surface-raised uppercase"
                    disabled={authState === "checking"}
                    {...register("gstin", {
                      onBlur: (e) => handleGstinBlur(e.target.value),
                    })}
                  />
                </BusinessField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <BusinessField
                  label="Company PAN"
                  hint="Used for TDS on farmer payments"
                  error={formState.errors.pan?.message}
                >
                  <Input
                    type="text"
                    placeholder="AACCF4821K"
                    maxLength={10}
                    className="rounded-xl border-border bg-surface-raised uppercase"
                    disabled={authState === "checking"}
                    {...register("pan")}
                  />
                </BusinessField>

                <BusinessField
                  label="Monthly volume (kg)"
                  hint="Across all crops. Helps us line up enough farmers."
                  error={formState.errors.monthly_volume_kg?.message}
                >
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="25,000"
                    className="num rounded-xl border-border bg-surface-raised"
                    disabled={authState === "checking"}
                    {...register("monthly_volume_kg")}
                  />
                </BusinessField>
              </div>

              <div>
                <p className="mb-2.5 text-[13px] font-medium text-fg">Business type</p>
                <div className="flex flex-wrap gap-2">
                  {BUSINESS_TYPES.map((item) => {
                    const active = selectedType === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setValue("business_type", item.value, {
                            shouldDirty: true,
                            shouldValidate: true,
                          })
                        }
                        className={cn(
                          "cursor-pointer rounded-xl border px-4 py-2.5 text-body-sm transition-colors outline-focus focus-visible:outline-2",
                          active
                            ? "border-primary bg-primary-subtle font-medium text-primary"
                            : "border-border bg-surface-raised font-normal text-fg hover:border-primary/35 hover:bg-surface",
                        )}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  className="sr-only"
                  onChange={(e) => {
                    void handleFileChange(e.target.files?.[0]);
                  }}
                />
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border bg-surface/65 px-4 py-3.5 transition-colors hover:border-primary/40 outline-focus focus-visible:outline-2"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                      {certificate.badge ? (
                        <FileText size={18} strokeWidth={1.75} />
                      ) : (
                        <Upload size={18} strokeWidth={1.75} />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-medium text-fg">
                        {uploadingCert ? "Uploading certificate…" : certificate.name}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-muted">{certificate.meta}</p>
                    </div>
                  </div>

                  {certificate.badge ? (
                    <span className="shrink-0 rounded-full bg-primary-subtle px-2.5 py-1 text-[11.5px] font-medium text-primary">
                      {certificate.badge}
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-lg border border-border bg-surface-raised px-3 py-1.5 text-[12px] font-medium text-fg">
                      Upload
                    </span>
                  )}
                </div>
              </div>

              {serverError ? (
                <p role="alert" className="rounded-xl bg-danger-subtle px-4 py-3 text-body-sm text-on-danger-subtle">
                  {serverError}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <Link
                  href="/register"
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-surface-raised px-5 text-body-sm font-medium text-fg transition-colors hover:border-primary/30 hover:bg-surface outline-focus focus-visible:outline-2"
                >
                  Back
                </Link>
                <Button
                  type="submit"
                  disabled={saving || uploadingCert || authState === "checking"}
                  className="h-10 cursor-pointer rounded-lg px-5"
                >
                  {saving ? "Saving…" : "Continue to delivery locations"}
                </Button>
              </div>
            </form>
          </section>

          <aside className="rounded-2xl border border-border bg-surface-raised p-6 shadow-[0_1px_3px_rgba(15,38,24,0.04)]">
            <h2 className="font-heading text-[20px] leading-snug font-semibold tracking-tight text-fg">
              Why we ask
            </h2>
            <p className="mt-1.5 text-body-sm leading-relaxed text-muted">
              GST is checked with the government portal. Nothing is shared with farmers beyond your company name.
            </p>

            <ul className="mt-5 space-y-4">
              {WHY_WE_ASK.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary">
                    <Check size={13} strokeWidth={2.5} />
                  </span>
                  <span className="text-body-sm leading-snug text-fg">{item}</span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </main>
    </div>
  );
}
