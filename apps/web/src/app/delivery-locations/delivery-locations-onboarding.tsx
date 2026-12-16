"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  DeliveryLocationsBoard,
  isUnloadingOption,
  toLocationPayload,
  type UnloadingOption,
} from "@/components/delivery-locations-board";
import type { DeliveryLocationValues } from "@/components/delivery-location-schema";
import { OnboardingHeader } from "@/components/onboarding-header";
import { Notice } from "@/components/ui";
import type { DeliveryLocation } from "@/lib/types";

const STORAGE_UNLOADING_KEY = "ks_buyer_unloading_time";
const STORAGE_CONTACT_KEY = "ks_buyer_receiving_contact";
const DEFAULT_CONTACT = "Sunil Jagtap · +91 98902 33410";

const PREVIEW_LOCATIONS: DeliveryLocation[] = [
  {
    id: "preview-1",
    label: "FreshMart DC · Hadapsar, Pune",
    address: "Gate 3, Survey 112 · 2 loading bays · cold room",
    receiving_hours: "6–10 AM",
    latitude: 18.5089,
    longitude: 73.9259,
    is_default: true,
  },
  {
    id: "preview-2",
    label: "FreshMart store hub · Baner, Pune",
    address: "Small trucks only (up to 4 t) · no cold room",
    receiving_hours: "10 AM–2 PM",
    latitude: 18.559,
    longitude: 73.7868,
    is_default: false,
  },
];

export function DeliveryLocationsOnboarding() {
  const router = useRouter();
  const [locations, setLocations] = useState<DeliveryLocation[]>([]);
  const [authState, setAuthState] = useState<"checking" | "authenticated" | "guest">("checking");
  const [unloadingTime, setUnloadingTime] = useState<UnloadingOption>("6–10 AM");
  const [receivingContact, setReceivingContact] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const savedTime = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_UNLOADING_KEY) : null;
    const savedContact = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_CONTACT_KEY) : null;

    Promise.all([
      fetch("/api/ks/buyer/delivery-locations", { cache: "no-store" }),
      fetch("/api/ks/buyer/profile", { cache: "no-store" }),
    ])
      .then(async ([locRes, profRes]) => {
        if (cancelled) return;

        if (!locRes.ok) {
          setAuthState("guest");
          setLocations(PREVIEW_LOCATIONS);
          if (isUnloadingOption(savedTime)) setUnloadingTime(savedTime);
          setReceivingContact(savedContact ?? DEFAULT_CONTACT);
          return;
        }

        const locJson = await locRes.json().catch(() => null);
        const list = Array.isArray(locJson?.data) ? (locJson.data as DeliveryLocation[]) : [];
        setLocations(list);
        setAuthState("authenticated");

        const defaultLoc = list.find((l) => l.is_default) ?? list[0];
        if (isUnloadingOption(defaultLoc?.receiving_hours)) {
          setUnloadingTime(defaultLoc.receiving_hours);
        } else if (isUnloadingOption(savedTime)) {
          setUnloadingTime(savedTime);
        }

        const profJson = profRes.ok ? await profRes.json().catch(() => null) : null;
        const dbContact = (profJson?.data?.receiving_contact as string | null | undefined) ?? "";
        setReceivingContact(dbContact || savedContact || "");
      })
      .catch(() => {
        if (cancelled) return;
        setAuthState("guest");
        setLocations(PREVIEW_LOCATIONS);
        if (isUnloadingOption(savedTime)) setUnloadingTime(savedTime);
        setReceivingContact(savedContact ?? DEFAULT_CONTACT);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreate(values: DeliveryLocationValues): Promise<boolean> {
    setServerError(null);
    setNotice(null);
    const payload = toLocationPayload(values);

    if (authState === "authenticated") {
      setSaving(true);
      try {
        const res = await fetch("/api/ks/buyer/delivery-locations", {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "x-ks-client": "web",
          },
          body: JSON.stringify(payload),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json?.success === false) {
          setServerError(json?.message ?? "Could not save delivery location.");
          return false;
        }
        const created = json.data as DeliveryLocation;
        setLocations((prev) =>
          created.is_default
            ? [created, ...prev.map((l) => ({ ...l, is_default: false }))]
            : [...prev, created],
        );
        setNotice(json?.message ?? "Delivery location saved.");
        return true;
      } catch {
        setServerError("Unable to connect. Please try again.");
        return false;
      } finally {
        setSaving(false);
      }
    }

    const previewItem: DeliveryLocation = {
      id: `preview-${Date.now()}`,
      label: payload.label,
      address: payload.address,
      receiving_hours: payload.receiving_hours,
      latitude: payload.latitude,
      longitude: payload.longitude,
      is_default: locations.length === 0 || payload.is_default,
    };
    setLocations((prev) =>
      previewItem.is_default
        ? [previewItem, ...prev.map((l) => ({ ...l, is_default: false }))]
        : [...prev, previewItem],
    );
    setNotice("Location added to preview. Sign in to save it to your buyer account.");
    return true;
  }

  async function handleUpdate(target: DeliveryLocation, values: DeliveryLocationValues): Promise<boolean> {
    setServerError(null);
    setNotice(null);
    const payload = toLocationPayload(values);

    if (authState === "authenticated") {
      setSaving(true);
      try {
        const res = await fetch(`/api/ks/buyer/delivery-locations/${target.id}`, {
          method: "PATCH",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "x-ks-client": "web",
          },
          body: JSON.stringify(payload),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json?.success === false) {
          setServerError(json?.message ?? "Could not update delivery location.");
          return false;
        }
        const updated = json.data as DeliveryLocation;
        setLocations((prev) =>
          prev.map((l) =>
            l.id === updated.id
              ? updated
              : updated.is_default
                ? { ...l, is_default: false }
                : l,
          ),
        );
        setNotice(json?.message ?? "Delivery location updated.");
        return true;
      } catch {
        setServerError("Unable to connect. Please try again.");
        return false;
      } finally {
        setSaving(false);
      }
    }

    setLocations((prev) =>
      prev.map((l) =>
        l.id === target.id
          ? {
              ...l,
              label: payload.label,
              address: payload.address,
              receiving_hours: payload.receiving_hours,
              latitude: payload.latitude,
              longitude: payload.longitude,
              is_default: target.is_default || payload.is_default,
            }
          : payload.is_default
            ? { ...l, is_default: false }
            : l,
      ),
    );
    setNotice("Location updated in preview.");
    return true;
  }

  async function handleRemove(target: DeliveryLocation): Promise<boolean> {
    setServerError(null);
    setNotice(null);

    if (authState === "authenticated") {
      setSaving(true);
      try {
        const res = await fetch(`/api/ks/buyer/delivery-locations/${target.id}`, {
          method: "DELETE",
          headers: { Accept: "application/json", "x-ks-client": "web" },
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setServerError(json?.message ?? "Could not remove delivery location.");
          return false;
        }
      } catch {
        setServerError("Unable to connect. Please try again.");
        return false;
      } finally {
        setSaving(false);
      }
    }

    setLocations((prev) => prev.filter((l) => l.id !== target.id));
    setNotice("Delivery location removed.");
    return true;
  }

  async function handleComplete(destination: string) {
    setFinishing(true);
    setServerError(null);

    if (authState !== "authenticated") {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(STORAGE_UNLOADING_KEY, unloadingTime);
        window.localStorage.setItem(STORAGE_CONTACT_KEY, receivingContact.trim());
      }
      router.push(`/login?next=${encodeURIComponent(destination)}`);
      return;
    }

    const defaultLoc = locations.find((l) => l.is_default) ?? locations[0];
    const tasks: Promise<unknown>[] = [
      fetch("/api/ks/buyer/profile", {
        method: "PATCH",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "x-ks-client": "web",
        },
        body: JSON.stringify({ receiving_contact: receivingContact.trim() || null }),
      }),
    ];

    if (defaultLoc && defaultLoc.receiving_hours !== unloadingTime) {
      tasks.push(
        fetch(`/api/ks/buyer/delivery-locations/${defaultLoc.id}`, {
          method: "PATCH",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "x-ks-client": "web",
          },
          body: JSON.stringify({ receiving_hours: unloadingTime }),
        }),
      );
    }

    await Promise.allSettled(tasks);
    router.push(destination);
  }

  return (
    <div className="min-h-screen bg-background text-fg">
      <OnboardingHeader
        activeStep={3}
        savingLater={finishing}
        onSaveLater={() => {
          void handleComplete("/buyer");
        }}
      />

      <main className="mx-auto max-w-[1040px] px-4 py-8 sm:px-6 lg:py-10">
        {authState === "guest" ? (
          <Notice tone="info" className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-info/15">
            <span>Preview mode — showing sample delivery docks. Sign in to manage your buyer account locations.</span>
            <Link href="/login?next=%2Fdelivery-locations" className="font-semibold underline">
              Sign in →
            </Link>
          </Notice>
        ) : null}

        <DeliveryLocationsBoard
          locations={locations}
          loading={authState === "checking"}
          unloadingTime={unloadingTime}
          onChangeUnloadingTime={setUnloadingTime}
          receivingContact={receivingContact}
          onChangeReceivingContact={setReceivingContact}
          notice={notice}
          error={serverError}
          modalError={serverError}
          onClearModalError={() => setServerError(null)}
          saving={saving}
          finishing={finishing}
          backHref="/business-details"
          onFinish={() => {
            void handleComplete("/buyer");
          }}
          onCreate={handleCreate}
          onUpdate={handleUpdate}
          onRemove={handleRemove}
        />
      </main>
    </div>
  );
}
