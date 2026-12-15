"use client";

import { ArrowRight, Clock, Compass, MapPin, Plus, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DeliveryLocationForm } from "@/components/delivery-location-form";
import { toLocationPayload, type DeliveryLocationValues } from "@/components/delivery-location-schema";
import { Badge, Button, Card, Notice } from "@/components/ui";
import type { DeliveryLocation } from "@/lib/types";

export function DeliveryLocationsOnboarding() {
  const [locations, setLocations] = useState<DeliveryLocation[]>([]);
  const [authState, setAuthState] = useState<"checking" | "authenticated" | "guest">("checking");
  const [showForm, setShowForm] = useState(true);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/ks/buyer/delivery-locations", { cache: "no-store" })
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) {
          setAuthState("guest");
          return;
        }
        const json = await res.json().catch(() => null);
        const list = Array.isArray(json?.data) ? (json.data as DeliveryLocation[]) : [];
        setLocations(list);
        setAuthState("authenticated");
        if (list.length > 0) setShowForm(false);
      })
      .catch(() => {
        if (!cancelled) setAuthState("guest");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAdd(values: DeliveryLocationValues) {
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
          return;
        }
        const created = json.data as DeliveryLocation;
        setLocations((prev) =>
          created.is_default
            ? [created, ...prev.map((l) => ({ ...l, is_default: false }))]
            : [...prev, created],
        );
        setShowForm(false);
        setNotice(json?.message ?? "Delivery location saved.");
      } catch {
        setServerError("Unable to connect. Please try again.");
      } finally {
        setSaving(false);
      }
      return;
    }

    // Preview mode when not signed in yet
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
    setShowForm(false);
    setNotice("Added to your local preview. Sign in as a buyer to save this DC to your account.");
  }

  async function handleSetDefault(id: string) {
    setServerError(null);
    setNotice(null);
    if (authState === "authenticated") {
      const res = await fetch(`/api/ks/buyer/delivery-locations/${id}`, {
        method: "PATCH",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "x-ks-client": "web",
        },
        body: JSON.stringify({ is_default: true }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setServerError(json?.message ?? "Could not update default location.");
        return;
      }
    }
    setLocations((prev) => prev.map((l) => ({ ...l, is_default: l.id === id })));
    setNotice("Default delivery location updated.");
  }

  async function handleRemove(id: string) {
    setServerError(null);
    setNotice(null);
    if (authState === "authenticated") {
      const res = await fetch(`/api/ks/buyer/delivery-locations/${id}`, {
        method: "DELETE",
        headers: { Accept: "application/json", "x-ks-client": "web" },
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setServerError(json?.message ?? "Could not remove delivery location.");
        return;
      }
    }
    setLocations((prev) => prev.filter((l) => l.id !== id));
    setNotice("Delivery location removed.");
  }

  return (
    <div className="w-full max-w-xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-caption font-medium tracking-wide text-primary uppercase">Buyer setup · Delivery locations</p>
          <h2 className="mt-1 font-heading text-h2 font-semibold text-fg">Delivery locations</h2>
          <p className="mt-2 text-body text-muted">
            Add your distribution centres or receiving docks so farmers see accurate truck distance and landed cost.
          </p>
        </div>
      </div>

      {authState === "guest" ? (
        <Notice tone="info" className="flex flex-wrap items-center justify-between gap-2">
          <span>Preview mode — sign in to save delivery locations to your buyer workspace.</span>
          <Link href="/login?next=%2Fbuyer%2Fdelivery-locations" className="font-semibold underline">
            Sign in →
          </Link>
        </Notice>
      ) : null}

      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {serverError && !showForm ? (
        <p role="alert" className="rounded-m bg-danger-subtle px-4 py-3 text-body-sm text-on-danger-subtle">
          {serverError}
        </p>
      ) : null}

      {locations.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-body-sm font-medium text-fg">
              Saved locations ({locations.length})
            </p>
            {!showForm ? (
              <Button variant="secondary" className="h-9 px-3.5" onClick={() => setShowForm(true)}>
                <Plus size={15} /> Add another location
              </Button>
            ) : null}
          </div>

          {locations.map((loc) => (
            <Card key={loc.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-primary">
                    <MapPin size={17} />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-fg">{loc.label}</p>
                      {loc.is_default ? <Badge tone="success" dot>Default</Badge> : null}
                    </div>
                    <p className="mt-0.5 text-body-sm text-muted">{loc.address}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {loc.receiving_hours ? (
                        <span className="inline-flex items-center gap-1 text-caption text-muted">
                          <Clock size={12} /> {loc.receiving_hours}
                        </span>
                      ) : null}
                      {loc.latitude != null && loc.longitude != null ? (
                        <span className="num inline-flex items-center gap-1 font-mono text-caption text-muted">
                          <Compass size={12} /> {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {!loc.is_default ? (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(loc.id)}
                      className="inline-flex items-center gap-1 rounded-m border border-border px-2.5 py-1 text-caption text-fg hover:border-primary hover:text-primary"
                    >
                      <Star size={12} /> Default
                    </button>
                  ) : null}
                  {!loc.is_default && locations.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => handleRemove(loc.id)}
                      aria-label={`Remove ${loc.label}`}
                      className="rounded-m p-1.5 text-muted hover:bg-danger-subtle hover:text-danger"
                    >
                      <Trash2 size={14} />
                    </button>
                  ) : null}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : null}

      {showForm ? (
        <Card className="p-6">
          <h3 className="mb-4 font-heading text-h3 font-semibold text-fg">
            {locations.length === 0 ? "Add your first delivery location" : "Add another delivery location"}
          </h3>
          <DeliveryLocationForm
            isFirstLocation={locations.length === 0}
            submitLabel="Save delivery location"
            submitting={saving}
            serverError={serverError}
            onCancel={locations.length > 0 ? () => setShowForm(false) : undefined}
            onSubmitValues={handleAdd}
          />
        </Card>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <Link href="/login" className="text-body-sm font-medium text-muted hover:text-fg">
          ← Back to Sign in
        </Link>
        <Link href="/buyer/delivery-locations">
          <Button variant={locations.length > 0 ? "primary" : "secondary"}>
            Open in Buyer workspace <ArrowRight size={15} />
          </Button>
        </Link>
      </div>
    </div>
  );
}
