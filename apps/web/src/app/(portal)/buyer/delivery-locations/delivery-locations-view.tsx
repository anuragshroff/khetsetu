"use client";

// W4 / Buyer Portal · Delivery locations
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  DeliveryLocationsBoard,
  isUnloadingOption,
  toLocationPayload,
  type UnloadingOption,
} from "@/components/delivery-locations-board";
import type { DeliveryLocationValues } from "@/components/delivery-location-schema";
import { ErrorNote, Loading } from "@/components/ui";
import { useKs, useKsMutation } from "@/lib/api";
import type { DeliveryLocation } from "@/lib/types";

type BuyerProfileContact = {
  receiving_contact?: string | null;
};

export function DeliveryLocationsView() {
  const router = useRouter();
  const q = useKs<DeliveryLocation[]>("buyer/delivery-locations");
  const profileQ = useKs<BuyerProfileContact>("buyer/profile");
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<UnloadingOption | null>(null);
  const [contactDraft, setContactDraft] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);

  const create = useKsMutation<DeliveryLocationValues, DeliveryLocation>(
    (values) => ({ path: "buyer/delivery-locations", method: "POST", body: toLocationPayload(values) }),
    {
      invalidate: ["buyer"],
      onSuccess: (_d, msg) => setNotice(msg ?? "Delivery location added."),
    },
  );

  const update = useKsMutation<{ id: string; body: Record<string, unknown> }, DeliveryLocation>(
    ({ id, body }) => ({ path: `buyer/delivery-locations/${id}`, method: "PATCH", body }),
    {
      invalidate: ["buyer"],
      onSuccess: (_d, msg) => setNotice(msg ?? "Delivery location updated."),
    },
  );

  const updateProfile = useKsMutation<{ receiving_contact: string | null }, BuyerProfileContact>(
    (body) => ({ path: "buyer/profile", method: "PATCH", body }),
    { invalidate: ["buyer"] },
  );

  const remove = useKsMutation<string, null>(
    (id) => ({ path: `buyer/delivery-locations/${id}`, method: "DELETE" }),
    {
      invalidate: ["buyer"],
      onSuccess: (_d, msg) => setNotice(msg ?? "Delivery location removed."),
    },
  );

  if (q.isPending || profileQ.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} />;

  const all = q.data;
  const defaultLocation = all.find((l) => l.is_default) ?? all[0] ?? null;
  const effectiveTime: UnloadingOption =
    selectedTime ??
    (isUnloadingOption(defaultLocation?.receiving_hours) ? defaultLocation.receiving_hours : "6–10 AM");
  const effectiveContact = contactDraft ?? profileQ.data?.receiving_contact ?? "";

  function handleSelectUnloadingTime(slot: UnloadingOption) {
    setSelectedTime(slot);
    setNotice(null);
    if (defaultLocation && defaultLocation.receiving_hours !== slot) {
      update.mutate({ id: defaultLocation.id, body: { receiving_hours: slot } });
    }
  }

  async function handleFinish() {
    setFinishing(true);
    const trimmed = effectiveContact.trim() || null;
    const tasks: Promise<unknown>[] = [];

    if ((profileQ.data?.receiving_contact ?? null) !== trimmed) {
      tasks.push(updateProfile.mutateAsync({ receiving_contact: trimmed }));
    }
    if (defaultLocation && defaultLocation.receiving_hours !== effectiveTime) {
      tasks.push(update.mutateAsync({ id: defaultLocation.id, body: { receiving_hours: effectiveTime } }));
    }

    await Promise.allSettled(tasks);
    router.push("/buyer");
  }

  const modalError =
    create.error?.message ??
    update.error?.message ??
    remove.error?.message ??
    updateProfile.error?.message ??
    null;

  return (
    <div className="mx-auto max-w-[1040px]">
      <DeliveryLocationsBoard
        locations={all}
        unloadingTime={effectiveTime}
        onChangeUnloadingTime={handleSelectUnloadingTime}
        receivingContact={effectiveContact}
        onChangeReceivingContact={setContactDraft}
        notice={notice}
        error={modalError}
        modalError={modalError}
        onClearModalError={() => {
          create.reset();
          update.reset();
          remove.reset();
          updateProfile.reset();
        }}
        saving={create.isPending || update.isPending || remove.isPending}
        finishing={finishing}
        backHref="/buyer"
        onFinish={handleFinish}
        onCreate={async (values) => {
          setNotice(null);
          try {
            await create.mutateAsync(values);
            return true;
          } catch {
            return false;
          }
        }}
        onUpdate={async (target, values) => {
          setNotice(null);
          try {
            await update.mutateAsync({ id: target.id, body: toLocationPayload(values) });
            return true;
          } catch {
            return false;
          }
        }}
        onRemove={async (target) => {
          setNotice(null);
          try {
            await remove.mutateAsync(target.id);
            return true;
          } catch {
            return false;
          }
        }}
      />
    </div>
  );
}
