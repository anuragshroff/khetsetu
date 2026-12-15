"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin } from "lucide-react";
import { useForm } from "react-hook-form";
import {
  deliveryLocationSchema,
  HUB_PRESETS,
  RECEIVING_HOURS_PRESETS,
  type DeliveryLocationValues,
} from "./delivery-location-schema";
import { Button, Field, Input, Textarea } from "./ui";

export function DeliveryLocationForm({
  initial,
  isFirstLocation = false,
  submitLabel = "Save location",
  submitting = false,
  serverError,
  onCancel,
  onSubmitValues,
}: {
  initial?: Partial<DeliveryLocationValues>;
  isFirstLocation?: boolean;
  submitLabel?: string;
  submitting?: boolean;
  serverError?: string | null;
  onCancel?: () => void;
  onSubmitValues: (values: DeliveryLocationValues) => void | Promise<void>;
}) {
  const { register, handleSubmit, setValue, formState } = useForm<DeliveryLocationValues>({
    resolver: zodResolver(deliveryLocationSchema),
    defaultValues: {
      label: initial?.label ?? "",
      address: initial?.address ?? "",
      receiving_hours: initial?.receiving_hours ?? "",
      latitude: initial?.latitude ?? "",
      longitude: initial?.longitude ?? "",
      is_default: initial?.is_default ?? isFirstLocation,
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmitValues)} className="space-y-4" noValidate>
      <Field label="Location name" error={formState.errors.label?.message} hint="Shown to farmers and transporters on shipment manifests.">
        <Input placeholder="e.g. FreshMart DC, Pune" {...register("label")} />
      </Field>

      <Field label="Full delivery address" error={formState.errors.address?.message}>
        <Textarea placeholder="Plot 14, Market Yard, Gultekdi, Pune 411037" rows={3} {...register("address")} />
      </Field>

      <div>
        <Field label="Receiving hours" error={formState.errors.receiving_hours?.message} hint="Optional dock window so trucks arrive when your team can weigh.">
          <Input placeholder="e.g. 06:00 – 14:00 (Mon–Sat)" {...register("receiving_hours")} />
        </Field>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {RECEIVING_HOURS_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setValue("receiving_hours", preset, { shouldDirty: true })}
              className="rounded-full border border-border bg-surface px-2.5 py-1 text-caption text-muted transition-colors hover:border-primary/40 hover:text-primary"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-border/80 bg-surface/60 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-caption font-medium text-fg">
            <MapPin size={13} className="text-primary" />
            DC coordinates (optional)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {HUB_PRESETS.map((hub) => (
              <button
                key={hub.name}
                type="button"
                onClick={() => {
                  setValue("latitude", hub.lat, { shouldDirty: true, shouldValidate: true });
                  setValue("longitude", hub.lng, { shouldDirty: true, shouldValidate: true });
                }}
                className="rounded-full border border-border bg-surface-raised px-2 py-0.5 text-[11px] text-muted transition-colors hover:border-primary/40 hover:text-primary"
              >
                {hub.name}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Latitude" error={formState.errors.latitude?.message}>
            <Input inputMode="decimal" placeholder="18.5590" className="num font-mono" {...register("latitude")} />
          </Field>
          <Field label="Longitude" error={formState.errors.longitude?.message}>
            <Input inputMode="decimal" placeholder="73.7868" className="num font-mono" {...register("longitude")} />
          </Field>
        </div>
        <p className="text-caption text-muted">Used to calculate farm-to-DC truck distance and landed produce cost.</p>
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 rounded-m border border-border/70 bg-surface/40 px-3.5 py-2.5 text-body-sm text-fg">
        <input
          type="checkbox"
          className="size-4 accent-[var(--ks-primary)]"
          disabled={isFirstLocation}
          {...register("is_default")}
        />
        <span>
          Set as default delivery location
          {isFirstLocation ? <span className="ml-1 text-caption text-muted">(required for first DC)</span> : null}
        </span>
      </label>

      {serverError ? (
        <p role="alert" className="rounded-m bg-danger-subtle px-4 py-3 text-body-sm text-on-danger-subtle">
          {serverError}
        </p>
      ) : null}

      <div className="flex flex-wrap justify-end gap-2.5 pt-2">
        {onCancel ? (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={submitting} className={onCancel ? undefined : "w-full"}>
          {submitting ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
