import type { BadgeTone } from "@/components/ui";
export { formatINR, formatKg } from "@khetsetu/tokens";

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

const TZ = "Asia/Kolkata";
/** Date-only API values ("2027-01-17") are IST calendar days; timestamps carry their offset. */
function toDate(v: string) {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T00:00:00+05:30` : v.replace(" ", "T"));
}
export function fmtDate(v: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short" }) {
  return v ? new Intl.DateTimeFormat("en-IN", { timeZone: TZ, ...opts }).format(toDate(v)) : "—";
}
export function fmtDateTime(v: string | null | undefined) {
  return v ? new Intl.DateTimeFormat("en-IN", { timeZone: TZ, day: "2-digit", month: "short", hour: "numeric", minute: "2-digit" }).format(toDate(v)) : "—";
}
export function fmtTime(v: string | null | undefined) {
  return v ? new Intl.DateTimeFormat("en-IN", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(toDate(v)) : "—";
}
export function daysSince(v: string | null | undefined) {
  return v ? Math.floor((Date.now() - toDate(v).getTime()) / 86_400_000) : null;
}
/** "2027-01-26T07:00" for <input type="datetime-local"> in IST. */
export function toLocalInput(v: string | null | undefined) {
  if (!v) return "";
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(toDate(v)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Status → label + badge tone, shared by every portal table. */
const STATUS: Record<string, [string, BadgeTone]> = {
  draft: ["Draft", "neutral"], published: ["Posted", "info"], matching: ["Matching", "warning"],
  partially_fulfilled: ["Partly pooled", "warning"], fulfilled: ["Fully pooled", "success"], cancelled: ["Cancelled", "neutral"], expired: ["Expired", "neutral"],
  suggested: ["Offer sent", "info"], viewed: ["Seen by farmer", "info"], negotiating: ["Counter offer", "warning"], accepted: ["Accepted", "success"],
  rejected: ["Declined", "danger"], superseded: ["Closed", "neutral"],
  pending_confirmation: ["Needs confirmation", "warning"], confirmed: ["Confirmed", "success"], picked_up: ["Picked up", "info"], in_transit: ["In transit", "info"],
  delivered: ["Delivered", "info"], completed: ["Completed", "success"], disputed: ["Disputed", "danger"],
  proposed: ["Proposed", "neutral"], quoting: ["Awaiting quotes", "warning"], assigned: ["Assigned", "info"],
  pending: ["Ready to pay", "warning"], processing: ["Processing", "info"], paid: ["Paid", "success"], on_hold: ["On hold", "danger"], failed: ["Failed", "danger"],
  sent: ["Awaiting signatures", "warning"], signed: ["Signed", "success"], submitted: ["Submitted", "info"], approved: ["Approved", "success"],
};
export function status(s: string | null | undefined): [string, BadgeTone] {
  if (!s) return ["—", "neutral"];
  return STATUS[s] ?? [s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()), "neutral"];
}
