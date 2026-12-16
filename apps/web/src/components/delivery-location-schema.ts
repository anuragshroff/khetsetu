import { z } from "zod";

const optionalCoord = (min: number, max: number, name: string) =>
  z
    .string()
    .trim()
    .refine(
      (v) => v === "" || (Number.isFinite(Number(v)) && Number(v) >= min && Number(v) <= max),
      `${name} must be between ${min} and ${max}`,
    );

export const deliveryLocationSchema = z
  .object({
    label: z.string().trim().min(2, "Enter a location name, e.g. FreshMart DC, Pune").max(120),
    address: z.string().trim().min(5, "Enter the full street address and city").max(500),
    receiving_hours: z.string().trim().max(120),
    latitude: optionalCoord(-90, 90, "Latitude"),
    longitude: optionalCoord(-180, 180, "Longitude"),
    is_default: z.boolean(),
  })
  .refine(
    (v) => (v.latitude === "" && v.longitude === "") || (v.latitude !== "" && v.longitude !== ""),
    { message: "Enter both latitude and longitude, or leave both blank", path: ["longitude"] },
  );

export type DeliveryLocationValues = z.infer<typeof deliveryLocationSchema>;

export const HUB_PRESETS = [
  { name: "Pune · DC", lat: "18.5590", lng: "73.7868" },
  { name: "Nashik · DC", lat: "20.0059", lng: "73.7900" },
  { name: "Mumbai · APMC Vashi", lat: "19.0760", lng: "73.0050" },
  { name: "Nagpur · Kalamna", lat: "21.1458", lng: "79.1397" },
] as const;

export const RECEIVING_HOURS_PRESETS = [
  "6–10 AM",
  "10 AM–2 PM",
  "2–6 PM",
  "After 9 PM",
  "Any time",
] as const;

export function toLocationPayload(v: DeliveryLocationValues) {
  return {
    label: v.label,
    address: v.address,
    receiving_hours: v.receiving_hours || null,
    latitude: v.latitude === "" ? null : Number(v.latitude),
    longitude: v.longitude === "" ? null : Number(v.longitude),
    is_default: v.is_default,
  };
}
