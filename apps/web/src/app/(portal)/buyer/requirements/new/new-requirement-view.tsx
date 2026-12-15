"use client";

// B3 · Post requirement
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button, Card, ErrorNote, Field, Input, Loading, PageHeader, Select } from "@/components/ui";
import { ApiError, useKs, useKsMutation } from "@/lib/api";
import { fmtDate, formatINR, formatKg } from "@/lib/format";
import type { Crop, DeliveryLocation, SupplyForecast } from "@/lib/types";

const PACKAGING = ["Plastic crates (20 kg)", "Mesh bags (25 kg)", "Gunny bags (50 kg)", "Loose / bulk"];
const tomorrow = () => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

const schema = z.object({
  crop_id: z.string().min(1, "Choose a crop"),
  minimum_quality: z.string().optional(),
  quantity_kg: z.coerce.number<string>({ message: "Enter the quantity in kg" }).positive("Enter the quantity in kg").max(10_000_000),
  maximum_price: z.union([z.literal(""), z.coerce.number<string>().positive("Price must be above zero").max(100_000)]),
  delivery_date: z.string().min(1, "Choose the date you need it by").refine((d) => d >= tomorrow(), "Pick a date from tomorrow onwards"),
  delivery_location_id: z.string().min(1, "Choose where to deliver"),
  packaging: z.string().optional(),
  payment_terms: z.string(),
});
type Values = z.input<typeof schema>;
type Output = z.output<typeof schema>;

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-border p-6 last:border-0">
      <h2 className="flex items-center gap-3 font-heading text-body-lg">
        <span className="flex size-7 items-center justify-center rounded-full bg-primary text-caption text-on-primary">{n}</span>
        {title}
      </h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export function NewRequirementView() {
  const router = useRouter();
  const preferredLocationId = useSearchParams().get("location");
  const crops = useKs<Crop[]>("crops", { staleTime: 10 * 60_000 });
  const locations = useKs<DeliveryLocation[]>("buyer/delivery-locations");
  const [serverError, setServerError] = useState<ApiError | null>(null);

  const { register, handleSubmit, control, setValue, setError, formState } = useForm<Values, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues: { crop_id: "", minimum_quality: "A", quantity_kg: "", maximum_price: "", delivery_date: "", delivery_location_id: "", packaging: PACKAGING[0], payment_terms: "T+1 after delivery" },
  });
  const [cropId, date, qty, price] = useWatch({ control, name: ["crop_id", "delivery_date", "quantity_kg", "maximum_price"] });

  useEffect(() => {
    const requested = preferredLocationId ? locations.data?.find((l) => l.id === preferredLocationId) : null;
    const d = requested ?? locations.data?.find((l) => l.is_default) ?? locations.data?.[0];
    if (d) setValue("delivery_location_id", d.id);
  }, [locations.data, preferredLocationId, setValue]);

  const crop = crops.data?.find((c) => c.id === cropId);
  const forecast = useKs<SupplyForecast>(cropId && date ? `buyer/supply-forecast?crop_id=${cropId}&date=${date}` : null);

  const create = useKsMutation<{ values: Output; publish: boolean }, { reference: string; matches_created: number }>(
    ({ values, publish }) => ({ path: "buyer/demands", body: { ...values, maximum_price: values.maximum_price === "" ? null : values.maximum_price, publish } }),
    {
      invalidate: ["buyer"],
      onSuccess: (data, _m, { publish }) => router.push(publish ? `/buyer/matches?ref=${data.reference}&posted=${data.matches_created}` : "/buyer/requirements"),
    },
  );

  const submit = (publish: boolean) =>
    handleSubmit((values) => {
      if (publish && values.maximum_price === "") {
        setError("maximum_price", { message: "Set a target price before posting, so farmers can see their take-home." });
        return;
      }
      setServerError(null);
      create.mutate({ values, publish }, {
        onError: (e) => {
          setServerError(e);
          for (const [k, v] of Object.entries(e.errors ?? {})) setError(k as keyof Values, { message: v[0] });
        },
      });
    });

  if (crops.isPending || locations.isPending) return <Loading />;
  if (crops.isError || locations.isError) return <ErrorNote error={crops.error ?? locations.error} />;

  const max = Math.max(1, ...(forecast.data?.by_day.map((d) => d.kg) ?? [1]));
  const need = Number(qty) || 0;
  const covered = forecast.data && need > 0 ? Math.min(100, Math.round((forecast.data.total_kg / need) * 100)) : null;

  return (
    <div className="space-y-6">
      <PageHeader title="Post a requirement" subtitle="Farmers near your delivery point get an offer showing their take-home after costs." actions={<Link href="/buyer/requirements"><Button variant="secondary">Cancel</Button></Link>} />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card>
          <form onSubmit={submit(true)} noValidate>
            <Step n={1} title="What do you need?">
              <Field label="Crop" error={formState.errors.crop_id?.message}>
                <Select {...register("crop_id")}>
                  <option value="">Choose a crop</option>
                  {crops.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </Field>
              <Field label="Minimum grade" error={formState.errors.minimum_quality?.message}>
                <Select {...register("minimum_quality")}>
                  {(crop?.grades?.length ? crop.grades : ["A", "B"]).map((g) => <option key={g} value={g}>Grade {g}</option>)}
                </Select>
              </Field>
            </Step>
            <Step n={2} title="How much, at what price?">
              <Field label="Quantity (kg)" error={formState.errors.quantity_kg?.message}>
                <Input inputMode="decimal" placeholder="1000" {...register("quantity_kg")} />
              </Field>
              <Field label="Target price (₹ per kg)" error={formState.errors.maximum_price?.message} hint="Farmers see this minus their transport share.">
                <Input inputMode="decimal" placeholder="20.00" {...register("maximum_price")} />
              </Field>
            </Step>
            <Step n={3} title="When and where?">
              <Field label="Needed by" error={formState.errors.delivery_date?.message}>
                <Input type="date" min={tomorrow()} {...register("delivery_date")} />
              </Field>
              <Field
                label="Deliver to"
                error={formState.errors.delivery_location_id?.message}
                hint={
                  <Link href="/buyer/delivery-locations" className="text-primary hover:underline">
                    Manage delivery locations
                  </Link>
                }
              >
                <Select {...register("delivery_location_id")}>
                  {locations.data.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
                </Select>
              </Field>
            </Step>
            <Step n={4} title="Packaging and payment">
              <Field label="Packaging" error={formState.errors.packaging?.message}>
                <Select {...register("packaging")}>{PACKAGING.map((p) => <option key={p}>{p}</option>)}</Select>
              </Field>
              <Field label="Payment terms" error={formState.errors.payment_terms?.message} hint="Held in escrow; farmers are paid after weighing.">
                <Select {...register("payment_terms")}>
                  <option>T+1 after delivery</option>
                  <option>On delivery</option>
                  <option>T+3 after delivery</option>
                </Select>
              </Field>
            </Step>
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border p-6">
              {serverError && !serverError.errors ? <ErrorNote error={serverError} className="mr-auto" /> : null}
              <Button type="button" variant="secondary" disabled={create.isPending} onClick={submit(false)}>Save as draft</Button>
              <Button type="submit" disabled={create.isPending}>{create.isPending ? "Posting…" : "Post to farmers"}</Button>
            </div>
          </form>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="font-heading text-h3">Supply forecast</h2>
            <p className="mt-1 text-caption text-muted">Verified harvests and lots expected in the 9 days before your date.</p>
            {!cropId || !date ? (
              <p className="mt-6 text-body-sm text-muted">Choose a crop and a date to see how much is coming.</p>
            ) : forecast.isPending ? <Loading /> : forecast.isError ? <ErrorNote error={forecast.error} className="mt-4" /> : (
              <>
                <p className="num mt-5 font-heading text-h2">{formatKg(forecast.data.total_kg)}</p>
                <p className="text-caption text-muted">from {forecast.data.farmers} {forecast.data.farmers === 1 ? "farmer" : "farmers"}{covered !== null ? ` · covers ${covered}% of your ${formatKg(need)}` : ""}</p>
                <div className="mt-5 flex h-36 items-end gap-1.5" aria-label="Expected kg by day">
                  {forecast.data.by_day.map((d) => (
                    <div key={d.date} className="flex flex-1 flex-col items-center gap-1" title={`${fmtDate(d.date)}: ${formatKg(d.kg)}`}>
                      <div className="w-full rounded-t-s bg-primary" style={{ height: `${Math.max(2, (d.kg / max) * 112)}px`, opacity: d.kg ? 1 : 0.15 }} />
                      <span className="text-[9px] text-muted">{fmtDate(d.date, { day: "numeric" })}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Card>
          {need > 0 && price !== "" && Number(price) > 0 ? (
            <Card className="p-5">
              <p className="text-body-sm text-muted">Produce value at your target</p>
              <p className="num mt-1 font-heading text-h3">{formatINR(need * Number(price))}</p>
              <p className="mt-1 text-caption text-muted">Transport is quoted separately once the pool is confirmed.</p>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
