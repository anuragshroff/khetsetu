import type { BadgeTone } from '@/components/ui/badge';
import { formatINR, formatKg } from '@/theme';
import type { Order, VsMandi } from './api';

const DAY = 86_400_000;

/** Pickups, mandis and payouts happen in India, so times show in IST whatever the phone's zone. */
const TZ = 'Asia/Kolkata';

// Plain dates (yyyy-mm-dd) are calendar days: read them as midnight IST so they never shift a day.
const toDate = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00+05:30` : iso);

/** 16 Jan */
export const shortDate = (iso?: string | null) => (iso ? toDate(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: TZ }) : '');
/** 16 Jan 2027 */
export const longDate = (iso?: string | null) => (iso ? toDate(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ }) : '');
/** 6:40 AM */
export const clock = (iso?: string | null) =>
  iso ? toDate(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: TZ }).replace(/\b(am|pm)\b/, (m) => m.toUpperCase()) : '';
/** 18 Jan, 4:12 PM */
export const dateTime = (iso?: string | null) => (iso ? `${shortDate(iso)}, ${clock(iso)}` : '');
/** yyyy-mm-dd in local time, for the API. */
export const isoDay = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: TZ }); // en-CA formats as yyyy-mm-dd

/** "10 min ago", "Yesterday", "13 Jan" */
export function ago(iso: string) {
  const ms = Date.now() - toDate(iso).getTime();
  if (ms < 60_000) return 'Just now';
  if (ms < 3_600_000) return `${Math.floor(ms / 60_000)} min ago`;
  if (ms < DAY) return `${Math.floor(ms / 3_600_000)} h ago`;
  if (ms < 2 * DAY) return 'Yesterday';
  return shortDate(iso);
}

/** "22 h", "3 days" until an expiry; null when there is none. */
export function openFor(iso?: string | null) {
  if (!iso) return null;
  const ms = toDate(iso).getTime() - Date.now();
  if (ms <= 0) return 'expired';
  if (ms < DAY) return `${Math.max(1, Math.round(ms / 3_600_000))} h`;
  const d = Math.round(ms / DAY);
  return `${d} day${d === 1 ? '' : 's'}`;
}

/** How old a mandi observation is: "Today", "2 days old". */
export function freshness(iso: string) {
  const days = Math.floor((Date.now() - toDate(iso).getTime()) / DAY);
  return days <= 0 ? 'Today' : days === 1 ? '1 day old' : `${days} days old`;
}

export const firstName = (name?: string | null) => (name ?? '').trim().split(/\s+/)[0] ?? '';
export const joinNames = (names: string[]) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

/** UTR 4029 1185 7731 */
export const spacedUtr = (utr?: string | null) => (utr ? utr.replace(/(.{4})(?=.)/g, '$1 ') : '');

export const gradeLabel = (g?: string | null) => (!g ? '' : /^[AB]$/.test(g) ? `Grade ${g}` : g === 'mixed' ? 'Mixed grade' : g);

export function cropTone(code: string): 'danger' | 'warning' | 'success' {
  if (['TOM', 'CHI'].includes(code)) return 'danger';
  if (['ONI', 'POT'].includes(code)) return 'warning';
  return 'success';
}

/* ---------- Orders (F4) ---------- */

const DONE = ['completed', 'cancelled', 'rejected'];
export const isClosed = (o: Order) => DONE.includes(o.status);

export function orderBadge(o: Order): { label: string; tone: BadgeTone } {
  if (o.shipment && ['proposed', 'quoting'].includes(o.shipment.status) && !o.picked_up_at) return { label: 'Pooling', tone: 'warning' };
  switch (o.status) {
    case 'pending_confirmation':
      return { label: 'Awaiting buyer', tone: 'warning' };
    case 'confirmed':
    case 'preparing':
    case 'ready_for_pickup':
      return { label: 'Confirmed', tone: 'info' };
    case 'picked_up':
    case 'in_transit':
      return { label: 'In transit', tone: 'info' };
    case 'delivered':
    case 'partially_delivered':
      return { label: 'Delivered', tone: 'info' };
    case 'completed':
      return o.payout?.status === 'paid' ? { label: 'Paid', tone: 'success' } : { label: 'Completed', tone: 'success' };
    case 'disputed':
      return { label: 'Under review', tone: 'danger' };
    default:
      return { label: 'Cancelled', tone: 'neutral' };
  }
}

export type TimelineStep = { label: string; meta: string; state: 'done' | 'current' | 'todo' };

export function orderTimeline(o: Order): TimelineStep[] {
  const paid = o.payout?.status === 'paid';
  const to = o.buyer.city ?? o.buyer.name;
  const steps: Omit<TimelineStep, 'state'>[] = [
    o.confirmed_at ? { label: 'Agreement signed', meta: shortDate(o.agreement_signed_at ?? o.confirmed_at) } : { label: `Waiting for ${o.buyer.name} to confirm`, meta: '' },
    o.picked_up_at
      ? { label: o.weighed_kg !== null ? `Picked up · ${formatKg(o.weighed_kg)} weighed` : 'Picked up', meta: clock(o.picked_up_at) }
      : { label: 'Pickup and weighing', meta: o.deliver_by ? `before ${shortDate(o.deliver_by)}` : '' },
    o.delivered_at ? { label: `Delivered to ${to}`, meta: clock(o.delivered_at) } : { label: `On the way to ${to}`, meta: o.expected_delivery ? `ETA ${clock(o.expected_delivery)}` : '' },
    { label: paid ? 'Paid to your bank' : 'Payment to your bank', meta: paid ? shortDate(o.payout?.paid_at) : o.payout_due ? `by ${shortDate(o.payout_due)}` : '' },
  ];
  const reached = [!!o.confirmed_at, !!o.picked_up_at, !!o.delivered_at, paid];
  const current = reached.indexOf(false);
  return steps.map((s, i) => ({ ...s, state: reached[i] ? 'done' : i === current ? 'current' : 'todo' }));
}

/** "Adjusted for 296 kg weighed at pickup (4 kg less than planned)." */
export function weighNote(o: Order) {
  if (o.weighed_kg === null || o.weighed_kg === o.quantity_kg) return null;
  const diff = Math.abs(o.quantity_kg - o.weighed_kg);
  return `Adjusted for ${formatKg(o.weighed_kg)} weighed at pickup (${formatKg(diff)} ${o.weighed_kg < o.quantity_kg ? 'less' : 'more'} than planned).`;
}

/* ---------- Harvests (F10) ---------- */

export function harvestBadge(status: string): { label: string; tone: BadgeTone } {
  const map: Record<string, { label: string; tone: BadgeTone }> = {
    draft: { label: 'Draft', tone: 'neutral' },
    forecasted: { label: 'Forecasted', tone: 'warning' },
    available: { label: 'Ready to sell', tone: 'info' },
    partially_reserved: { label: 'Partly reserved', tone: 'info' },
    fully_reserved: { label: 'Fully reserved', tone: 'success' },
    sold: { label: 'Sold', tone: 'success' },
    harvested: { label: 'Harvested', tone: 'neutral' },
  };
  return map[status] ?? { label: status, tone: 'neutral' };
}

/** Strip the "· Gultekdi" style suffix so the line stays short: "Pune mandi". */
const mandiName = (market: string) => `${market.split('·')[0].trim()} mandi`;

/** One honest line comparing the locked deal with selling at the best nearby mandi. */
export function vsMandiLine(v: NonNullable<VsMandi>) {
  if (v.gain > 0) return `${v.final ? '' : 'Expected '}${formatINR(v.gain)} more than ${mandiName(v.market)}`;
  if (v.gain < 0) return `${formatINR(-v.gain)} less than ${mandiName(v.market)} today`;
  return `Same as ${mandiName(v.market)}`;
}
