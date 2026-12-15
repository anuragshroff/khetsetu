"use client";

// W4 / Buyer Portal · Delivery locations
import { Building2, Clock, Compass, MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DeliveryLocationForm } from "@/components/delivery-location-form";
import { toLocationPayload, type DeliveryLocationValues } from "@/components/delivery-location-schema";
import { Badge, Button, Card, Empty, ErrorNote, Loading, Modal, Notice, PageHeader, SearchInput, StatCard } from "@/components/ui";
import { useKs, useKsMutation } from "@/lib/api";
import type { DeliveryLocation } from "@/lib/types";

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

export function DeliveryLocationsView() {
  const q = useKs<DeliveryLocation[]>("buyer/delivery-locations");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<"create" | DeliveryLocation | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<DeliveryLocation | null>(null);

  const create = useKsMutation<DeliveryLocationValues, DeliveryLocation>(
    (values) => ({ path: "buyer/delivery-locations", method: "POST", body: toLocationPayload(values) }),
    {
      invalidate: ["buyer"],
      onSuccess: (_d, msg) => {
        setModalMode(null);
        setNotice(msg ?? "Delivery location added.");
      },
    },
  );

  const update = useKsMutation<{ id: string; body: Record<string, unknown> }, DeliveryLocation>(
    ({ id, body }) => ({ path: `buyer/delivery-locations/${id}`, method: "PATCH", body }),
    {
      invalidate: ["buyer"],
      onSuccess: (_d, msg) => {
        setModalMode(null);
        setNotice(msg ?? "Delivery location updated.");
      },
    },
  );

  const remove = useKsMutation<string, null>(
    (id) => ({ path: `buyer/delivery-locations/${id}`, method: "DELETE" }),
    {
      invalidate: ["buyer"],
      onSuccess: (_d, msg) => {
        setConfirmDelete(null);
        setNotice(msg ?? "Delivery location removed.");
      },
    },
  );

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} />;

  const all = q.data;
  const query = search.trim().toLowerCase();
  const rows = query
    ? all.filter((l) => `${l.label} ${l.address ?? ""} ${l.receiving_hours ?? ""}`.toLowerCase().includes(query))
    : all;

  const defaultLocation = all.find((l) => l.is_default) ?? all[0] ?? null;
  const withHours = all.filter((l) => Boolean(l.receiving_hours)).length;
  const withCoords = all.filter((l) => l.latitude != null && l.longitude != null).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Delivery locations"
        subtitle="Distribution centres and receiving docks where pooled farm trucks deliver your produce."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <SearchInput value={search} onChange={setSearch} placeholder="Search DCs, addresses..." />
            <Button
              onClick={() => {
                setNotice(null);
                create.reset();
                setModalMode("create");
              }}
            >
              <Plus size={16} /> Add location
            </Button>
          </div>
        }
      />

      {notice ? <Notice>{notice}</Notice> : null}
      <ErrorNote error={update.error ?? remove.error} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Saved locations"
          value={String(all.length)}
          note="Active DCs & receiving docks"
          icon={<Building2 size={18} strokeWidth={1.75} />}
        />
        <StatCard
          label="Default DC"
          value={defaultLocation ? defaultLocation.label : "Not set"}
          valueClassName="text-h3"
          note="Used for farm distance & landed cost"
          notePill
          icon={<MapPin size={18} strokeWidth={1.75} />}
        />
        <StatCard
          label="Dock readiness"
          value={`${withHours}/${all.length}`}
          note={`${withCoords} with GPS coordinates`}
          icon={<Clock size={18} strokeWidth={1.75} />}
        />
      </div>

      {rows.length === 0 ? (
        <Card>
          <Empty
            title={all.length === 0 ? "No delivery locations yet" : "No matching locations"}
            body={
              all.length === 0
                ? "Add your distribution centre or warehouse so farmers see accurate distance and landed cost."
                : "Try clearing your search query."
            }
            action={
              all.length === 0 ? (
                <Button onClick={() => setModalMode("create")}>
                  <Plus size={16} /> Add first location
                </Button>
              ) : (
                <Button variant="secondary" onClick={() => setSearch("")}>Clear search</Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((loc) => (
            <Card key={loc.id} className="flex flex-col justify-between gap-4 p-5">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                      <MapPin size={18} strokeWidth={1.75} />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-heading text-body-lg font-semibold text-fg">{loc.label}</h2>
                        {loc.is_default ? <Badge tone="success" dot>Default DC</Badge> : null}
                      </div>
                      <p className="mt-1 text-body-sm text-muted">{loc.address || "Address not added yet"}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-caption text-muted">
                    <Clock size={12} />
                    {loc.receiving_hours ? `Receiving: ${loc.receiving_hours}` : "Receiving hours not set"}
                  </span>
                  {loc.latitude != null && loc.longitude != null ? (
                    <span className="num inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 font-mono text-caption text-muted">
                      <Compass size={12} />
                      {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                <Link
                  href={`/buyer/requirements/new?location=${loc.id}`}
                  className="text-body-sm font-medium text-primary hover:underline"
                >
                  Post requirement here →
                </Link>

                <div className="flex flex-wrap items-center gap-2">
                  {!loc.is_default ? (
                    <Button
                      variant="secondary"
                      className="h-8 px-3 text-caption"
                      disabled={update.isPending}
                      onClick={() => {
                        setNotice(null);
                        update.mutate({ id: loc.id, body: { is_default: true } });
                      }}
                    >
                      <Star size={13} /> Set default
                    </Button>
                  ) : null}
                  <Button
                    variant="secondary"
                    className="h-8 px-3 text-caption"
                    onClick={() => {
                      setNotice(null);
                      update.reset();
                      setModalMode(loc);
                    }}
                  >
                    <Pencil size={13} /> Edit
                  </Button>
                  {!loc.is_default && all.length > 1 ? (
                    <Button
                      variant="secondary"
                      className="h-8 px-3 text-caption text-danger hover:border-danger/40 hover:bg-danger-subtle/50"
                      onClick={() => {
                        setNotice(null);
                        remove.reset();
                        setConfirmDelete(loc);
                      }}
                    >
                      <Trash2 size={13} /> Remove
                    </Button>
                  ) : null}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalMode !== null}
        onClose={() => setModalMode(null)}
        title={modalMode === "create" ? "Add delivery location" : `Edit ${modalMode?.label ?? ""}`}
      >
        {modalMode === "create" ? (
          <DeliveryLocationForm
            isFirstLocation={all.length === 0}
            submitLabel="Add delivery location"
            submitting={create.isPending}
            serverError={create.error?.message ?? null}
            onCancel={() => setModalMode(null)}
            onSubmitValues={(values) => {
              create.mutate(values);
            }}
          />
        ) : modalMode ? (
          <DeliveryLocationForm
            key={modalMode.id}
            initial={toFormValues(modalMode)}
            isFirstLocation={all.length <= 1 || modalMode.is_default}
            submitLabel="Save changes"
            submitting={update.isPending}
            serverError={update.error?.message ?? null}
            onCancel={() => setModalMode(null)}
            onSubmitValues={(values) => {
              update.mutate({ id: modalMode.id, body: toLocationPayload(values) });
            }}
          />
        ) : null}
      </Modal>

      <Modal
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        title="Remove delivery location?"
      >
        {confirmDelete ? (
          <div className="space-y-4">
            <p className="text-body-sm text-muted">
              Remove <span className="font-medium text-fg">{confirmDelete.label}</span> from your buyer account? Past orders and shipments keep their history.
            </p>
            <ErrorNote error={remove.error} />
            <div className="flex justify-end gap-2.5">
              <Button variant="secondary" onClick={() => setConfirmDelete(null)} disabled={remove.isPending}>
                Cancel
              </Button>
              <Button
                className="!bg-danger hover:!bg-danger/90"
                disabled={remove.isPending}
                onClick={() => remove.mutate(confirmDelete.id)}
              >
                {remove.isPending ? "Removing…" : "Remove location"}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
