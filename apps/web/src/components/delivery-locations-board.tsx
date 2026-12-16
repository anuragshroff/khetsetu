"use client";

import { Check, MapPin, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DeliveryLocationForm } from "@/components/delivery-location-form";
import {
  RECEIVING_HOURS_PRESETS,
  toLocationPayload,
  type DeliveryLocationValues,
} from "@/components/delivery-location-schema";
import { Button, Modal, Notice } from "@/components/ui";
import { cn } from "@/lib/format";
import type { DeliveryLocation } from "@/lib/types";

export const UNLOADING_OPTIONS = RECEIVING_HOURS_PRESETS;
export type UnloadingOption = (typeof UNLOADING_OPTIONS)[number];

export const NEXT_STEPS = [
  "We confirm your GST within 2 hours",
  "Ops calls to check unloading at each location",
  "Post a requirement and farmers start offering",
] as const;

export function isUnloadingOption(value: string | null | undefined): value is UnloadingOption {
  return Boolean(value && (UNLOADING_OPTIONS as readonly string[]).includes(value));
}

function toFormValues(loc: DeliveryLocation): Partial<DeliveryLocationValues> {
  return {
    label: loc.label,
    address: loc.address ?? "",
    receiving_hours: loc.receiving_hours ?? "",
    latitude: loc.latitude != null ? String(loc.latitude) : "",
    longitude: loc.longitude != null ? String(loc.longitude) : "",
    is_default: loc.is_default,
  };
}

export function DeliveryLocationsBoard({
  locations,
  loading = false,
  unloadingTime,
  onChangeUnloadingTime,
  receivingContact,
  onChangeReceivingContact,
  notice,
  error,
  saving = false,
  finishing = false,
  backHref = "/buyer",
  onBack,
  onFinish,
  onCreate,
  onUpdate,
  onRemove,
  modalError,
  onClearModalError,
}: {
  locations: DeliveryLocation[];
  loading?: boolean;
  unloadingTime: UnloadingOption;
  onChangeUnloadingTime: (slot: UnloadingOption) => void;
  receivingContact: string;
  onChangeReceivingContact: (value: string) => void;
  notice?: string | null;
  error?: string | null;
  saving?: boolean;
  finishing?: boolean;
  backHref?: string;
  onBack?: () => void;
  onFinish: () => void | Promise<void>;
  onCreate: (values: DeliveryLocationValues) => Promise<boolean>;
  onUpdate: (target: DeliveryLocation, values: DeliveryLocationValues) => Promise<boolean>;
  onRemove: (target: DeliveryLocation) => Promise<boolean>;
  modalError?: string | null;
  onClearModalError?: () => void;
}) {
  const [modalMode, setModalMode] = useState<"create" | DeliveryLocation | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<DeliveryLocation | null>(null);

  function openCreate() {
    onClearModalError?.();
    setModalMode("create");
  }

  function openEdit(loc: DeliveryLocation) {
    onClearModalError?.();
    setModalMode(loc);
  }

  return (
    <>
      {notice ? (
        <Notice tone="success" className="mb-5 rounded-xl">
          {notice}
        </Notice>
      ) : null}

      {error && modalMode === null && confirmRemove === null ? (
        <p role="alert" className="mb-5 rounded-xl bg-danger-subtle px-4 py-3 text-body-sm text-on-danger-subtle">
          {error}
        </p>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_310px]">
        <section className="rounded-2xl border border-border bg-surface-raised p-6 shadow-[0_1px_3px_rgba(15,38,24,0.04)] sm:p-8">
          <h1 className="font-heading text-[26px] leading-[1.2] font-semibold tracking-tight text-fg sm:text-[28px]">
            Where should we deliver?
          </h1>
          <p className="mt-1.5 text-body-sm text-muted">
            Add the places trucks unload. We use them to quote transport and plan pooled pickups.
          </p>

          <div className="mt-6">
            <p className="mb-2.5 text-body-sm font-medium text-fg">Delivery locations</p>

            {loading ? (
              <div className="space-y-2.5">
                <div className="h-[68px] animate-pulse rounded-xl border border-border bg-surface/70" />
                <div className="h-[68px] animate-pulse rounded-xl border border-border bg-surface/70" />
              </div>
            ) : (
              <div className="space-y-2.5">
                {locations.map((loc) => (
                  <div
                    key={loc.id}
                    className="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface-raised px-4 py-3.5 transition-colors hover:border-primary/35"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                        <MapPin size={18} strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-fg">{loc.label}</p>
                        <p className="mt-0.5 truncate text-body-sm text-muted">
                          {loc.address || "Address not added yet"}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      {loc.is_default ? (
                        <span className="rounded-full bg-primary-subtle px-2.5 py-1 text-[11.5px] font-medium text-primary">
                          Default
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => openEdit(loc)}
                        className="cursor-pointer text-body-sm font-medium text-primary transition-colors hover:text-primary-hover hover:underline outline-focus focus-visible:outline-2"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={openCreate}
              className="mt-2.5 flex h-12 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#b6c4b9] bg-surface-raised text-body-sm font-medium text-fg transition-colors hover:border-primary hover:bg-primary-subtle/25 hover:text-primary outline-focus focus-visible:outline-2"
            >
              <Plus size={15} strokeWidth={2} />
              <span>{locations.length === 0 ? "Add a delivery location" : "Add another location"}</span>
            </button>
          </div>

          <div className="mt-6">
            <p className="mb-2.5 text-body-sm font-medium text-fg">Preferred unloading time</p>
            <div className="flex flex-wrap gap-2">
              {UNLOADING_OPTIONS.map((slot) => {
                const active = unloadingTime === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeUnloadingTime(slot)}
                    className={cn(
                      "cursor-pointer rounded-xl border px-4 py-2.5 text-body-sm transition-colors outline-focus focus-visible:outline-2",
                      active
                        ? "border-primary bg-primary-subtle font-medium text-primary"
                        : "border-border bg-surface-raised font-normal text-fg hover:border-primary/35 hover:bg-surface",
                    )}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6">
            <label className="block">
              <span className="mb-2 block text-body-sm font-medium text-fg">Receiving contact</span>
              <input
                type="text"
                value={receivingContact}
                onChange={(e) => onChangeReceivingContact(e.target.value)}
                placeholder="Sunil Jagtap · +91 98902 33410"
                className="h-11 w-full rounded-xl border border-border bg-surface-raised px-4 text-body-sm text-fg placeholder:text-muted/70 transition-colors focus:border-primary focus:outline-none"
              />
            </label>
            <p className="mt-1.5 text-[12px] text-muted">We call 30 minutes before each truck arrives</p>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-end gap-3">
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface-raised px-5 text-body-sm font-medium text-fg transition-colors hover:border-primary/30 hover:bg-surface outline-focus focus-visible:outline-2"
              >
                Back
              </button>
            ) : (
              <Link
                href={backHref}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-surface-raised px-5 text-body-sm font-medium text-fg transition-colors hover:border-primary/30 hover:bg-surface outline-focus focus-visible:outline-2"
              >
                Back
              </Link>
            )}
            <Button
              type="button"
              disabled={finishing}
              onClick={onFinish}
              className="h-10 cursor-pointer rounded-lg px-5"
            >
              {finishing ? "Finishing…" : "Finish and go to dashboard"}
            </Button>
          </div>
        </section>

        <aside className="rounded-2xl border border-border bg-surface-raised p-6 shadow-[0_1px_3px_rgba(15,38,24,0.04)]">
          <h2 className="font-heading text-[20px] leading-snug font-semibold tracking-tight text-fg">
            What happens next
          </h2>
          <p className="mt-1 text-body-sm text-muted">Your first requirement can go live today.</p>

          <ul className="mt-5 space-y-4">
            {NEXT_STEPS.map((item) => (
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

      <Modal
        open={modalMode !== null}
        onClose={() => setModalMode(null)}
        title={modalMode === "create" ? "Add delivery location" : `Edit ${modalMode?.label ?? ""}`}
      >
        {modalMode === "create" ? (
          <DeliveryLocationForm
            isFirstLocation={locations.length === 0}
            submitLabel="Save delivery location"
            submitting={saving}
            serverError={modalError}
            onCancel={() => setModalMode(null)}
            onSubmitValues={async (values) => {
              const ok = await onCreate({
                ...values,
                receiving_hours: values.receiving_hours || unloadingTime,
              });
              if (ok) setModalMode(null);
            }}
          />
        ) : modalMode ? (
          <div className="space-y-4">
            <DeliveryLocationForm
              key={modalMode.id}
              initial={toFormValues(modalMode)}
              isFirstLocation={locations.length <= 1 || modalMode.is_default}
              submitLabel="Save changes"
              submitting={saving}
              serverError={modalError}
              onCancel={() => setModalMode(null)}
              onSubmitValues={async (values) => {
                const ok = await onUpdate(modalMode, values);
                if (ok) setModalMode(null);
              }}
            />
            {!modalMode.is_default && locations.length > 1 ? (
              <div className="flex justify-start border-t border-border pt-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    const target = modalMode;
                    setModalMode(null);
                    setConfirmRemove(target);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-body-sm font-medium text-danger hover:underline disabled:opacity-60"
                >
                  <Trash2 size={14} /> Remove this location
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={confirmRemove !== null}
        onClose={() => setConfirmRemove(null)}
        title="Remove delivery location?"
      >
        {confirmRemove ? (
          <div className="space-y-4">
            <p className="text-body-sm text-muted">
              Remove <span className="font-medium text-fg">{confirmRemove.label}</span> from your buyer account? Past orders and shipments keep their history.
            </p>
            {modalError ? (
              <p role="alert" className="rounded-m bg-danger-subtle px-4 py-3 text-body-sm text-on-danger-subtle">
                {modalError}
              </p>
            ) : null}
            <div className="flex justify-end gap-2.5">
              <Button variant="secondary" onClick={() => setConfirmRemove(null)} disabled={saving}>
                Cancel
              </Button>
              <Button
                className="!bg-danger hover:!bg-danger/90"
                disabled={saving}
                onClick={async () => {
                  const ok = await onRemove(confirmRemove);
                  if (ok) setConfirmRemove(null);
                }}
              >
                {saving ? "Removing…" : "Remove location"}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}

export { toLocationPayload };
