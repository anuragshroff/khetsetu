import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import { Platform } from 'react-native';

/** Laravel API base, e.g. http://192.168.1.10:8000/api/v1 (set EXPO_PUBLIC_API_URL in .env). */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1';

const TOKEN_KEY = 'khetsetu.token';

/** SecureStore on device; localStorage on web (SecureStore has no web implementation). */
const web = Platform.OS === 'web';
export const tokenStore = {
  get: async () => (web ? globalThis.localStorage?.getItem(TOKEN_KEY) ?? null : SecureStore.getItemAsync(TOKEN_KEY)),
  set: async (t: string) => (web ? globalThis.localStorage?.setItem(TOKEN_KEY, t) : SecureStore.setItemAsync(TOKEN_KEY, t)),
  clear: async () => (web ? globalThis.localStorage?.removeItem(TOKEN_KEY) : SecureStore.deleteItemAsync(TOKEN_KEY)),
};

/** Envelope from PRD §13.1 */
export type ApiResponse<T> = { success: boolean; message?: string; data: T; meta?: Record<string, unknown>; errors?: Record<string, string[]> };

export class ApiError extends Error {
  constructor(message: string, public status: number, public errors?: Record<string, string[]>) {
    super(message);
  }
  /** First validation message, falling back to the server message. */
  get detail() {
    const first = this.errors ? Object.values(this.errors)[0]?.[0] : undefined;
    return first ?? this.message;
  }
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<{ data: T; meta?: Record<string, unknown>; message?: string }> {
  const token = await tokenStore.get();
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError('No connection. Check your internet and try again.', 0);
  }
  const body = (await res.json().catch(() => ({}))) as ApiResponse<T>;

  if (res.status === 401 && token) {
    // Token revoked or expired: back to sign-in.
    await tokenStore.clear();
    router.replace('/welcome');
  }
  if (res.status === 409 && body.errors?.profile) {
    router.replace('/about');
  }
  if (!res.ok || body.success === false) throw new ApiError(body.message ?? res.statusText, res.status, body.errors);
  return { data: body.data, meta: body.meta, message: body.message };
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  return (await request<T>(path, init)).data;
}

const post = (body?: unknown, headers?: Record<string, string>): RequestInit => ({ method: 'POST', body: body === undefined ? undefined : JSON.stringify(body), headers });
const patch = (body: unknown): RequestInit => ({ method: 'PATCH', body: JSON.stringify(body) });

/* ---------- Types (mirror app/Http/Presenters/FarmerPresenter.php) ---------- */

export type Cost = { label: string; amount: number };

export type FarmerSummary = {
  name: string | null;
  full_name: string | null;
  initials: string;
  phone: string;
  farmer_code: string;
  verification_status: string;
  location: string;
  acres: number;
  bank: string | null;
  payout_verification_status: string;
  collection_hub: { id: string; name: string } | null;
  organization: string | null;
  field_officer: { name: string; phone: string; hours: string } | null;
};

export type Offer = {
  id: string;
  reference: string;
  status: string;
  provisional: boolean;
  crop: { id: string; code: string; name: string };
  variety: string | null;
  grade: string | null;
  buyer: { name: string; short: string; city: string | null; verified: boolean };
  quantity_kg: number;
  price_per_kg: number;
  costs: Cost[];
  gross: number;
  total_costs: number;
  net: number;
  net_per_kg: number;
  still_needed_kg: number;
  deliver_by: string | null;
  pickup_date: string | null;
  pickup_point: string | null;
  distance_km: number | null;
  payment_terms: string | null;
  expires_at: string | null;
  mandi: { market: string; net_per_kg: number; amount: number } | null;
  my_response: { action: 'accept' | 'reject' | 'counter'; price_per_kg: number | null; quantity_kg: number | null; pickup_date: string | null; at: string } | null;
};

export type Dashboard = {
  farmer: FarmerSummary;
  secured_income: number;
  confirmed_orders: number;
  active_orders: number;
  unread_notifications: number;
  offers: Offer[];
  /** Sum of what locked orders earned over selling at the best nearby mandi; null when no mandi data. */
  vs_mandi: { gain: number; orders: number } | null;
};

/** Locked price compared with the best nearby mandi, after transport and handling. Gain can be negative. */
export type VsMandi = {
  market: string;
  km: number | null;
  mandi_modal: number;
  mandi_net_per_kg: number;
  locked_price: number;
  net_per_kg: number;
  kg: number;
  gain: number;
  final: boolean;
  observed_at: string | null;
} | null;

export type Order = {
  id: string;
  number: string;
  status: string;
  crop: string;
  grade: string | null;
  buyer: { name: string; city: string | null };
  quantity_kg: number;
  weighed_kg: number | null;
  price_per_kg: number;
  amount: number;
  deliver_by: string | null;
  agreement_signed_at: string | null;
  confirmed_at: string | null;
  picked_up_at: string | null;
  delivered_at: string | null;
  completed_at: string | null;
  expected_delivery: string | null;
  payout_due: string | null;
  payout: { status: string; amount: number; paid_at: string | null } | null;
  shipment: { id: string; number: string; status: string; fill_percent: number | null; my_approval: string } | null;
  vs_mandi: VsMandi;
};

export type Payout = {
  order_number: string;
  status: string;
  amount: number;
  gross: number;
  deductions: Cost[];
  weighed_kg: number;
  price_per_kg: number;
  crop: string;
  variety: string | null;
  grade: string | null;
  buyer: { name: string; city: string | null };
  farmer: { name: string; village: string | null };
  hub: string | null;
  bank: string | null;
  utr: string | null;
  receipt_number: string | null;
  paid_at: string | null;
  delivery: { total_kg: number; location: string | null; delivered_at: string | null; grade: string | null; pool: { name: string; kg: number; me: boolean }[] } | null;
  vs_mandi: VsMandi;
};

export type Shipment = {
  id: string;
  number: string;
  status: string;
  from: string | null;
  to: string | null;
  pickup_at: string | null;
  provider: string | null;
  vehicle: { registration: string; capacity_kg: number } | null;
  distance_km: number | null;
  total_kg: number;
  transport_cost: number;
  rate_per_kg: number | null;
  allocation_method: string;
  solo_cost: number | null;
  my_approval: 'pending' | 'approved' | 'declined';
  members: { name: string; kg: number; share: number; approval: string; me: boolean }[];
};

export type Farm = {
  id: string;
  name: string;
  area: number;
  area_unit: string;
  village: string | null;
  district: string | null;
  location_pinned: boolean;
  crops: { id: string; name: string; sown_on: string | null; area: number | null }[];
};
export type Harvest = { id: string; kind: 'forecast' | 'lot'; crop: string; variety: string | null; quantity_kg: number; date: string; status: string };
export type FarmsData = { farms: Farm[]; harvests: Harvest[]; collection_hub: { id: string; name: string } | null };

export type Mandi = { market_id: string; name: string; km: number | null; modal: number; net: number; observed_at: string; fetched_at: string; source: string };
export type Prices = {
  crop: { id: string; code: string; name: string } | null;
  crops: { code: string; name: string }[];
  mandis: Mandi[];
  best_offer: { id: string; buyer: string; net_per_kg: number; provisional: boolean } | null;
  source: { name: string; observed_at: string; fetched_at: string } | null;
};

export type NoticeIcon = 'rupee' | 'truck' | 'clock' | 'check' | 'trend' | 'bell';
export type Notice = { id: string; icon: NoticeIcon; title: string; body: string | null; href: string | null; read: boolean; created_at: string };

export type Preferences = { sms: boolean; whatsapp: boolean; voice_call: boolean; email: boolean; share_farm_location: boolean };
export type Crop = { id: string; code: string; name: string; category: string; grades: string[] | null };
export type Hub = { id: string; name: string; village: string | null; district: string | null; has_weighbridge: boolean };

export type OnboardingPayload = {
  name: string;
  village: string;
  farm_area_acres: number;
  crops: string[];
  collection_hub_id?: string | null;
  account_holder: string;
  account_number: string;
  ifsc: string;
};

export type NewForecast = {
  farm_id: string;
  crop_id: string;
  expected_quantity: number;
  quantity_unit: 'kg';
  expected_harvest_date: string;
  estimated_quality: 'A' | 'B' | 'mixed';
  collection_hub_id: string | null;
};

export type NewFarm = { name: string; survey_number?: string; area: number; area_unit?: string; leased?: boolean; village?: string; crop_ids?: string[] };

/* ---------- Endpoints ---------- */

export const authApi = {
  sendOtp: (phone: string) => api<{ expires_in: number }>('/auth/otp/send', post({ phone })),
  verifyOtp: (phone: string, code: string) =>
    api<{ token: string; user: { id: number; name: string | null; farmer_profile: unknown } }>('/auth/otp/verify', post({ phone, code })),
  updateProfile: (body: { name?: string; preferred_language?: string }) => api('/auth/profile', patch(body)),
  logout: () => api('/auth/logout', post()),
};

export const farmerApi = {
  /** A4–A6 onboarding: profile, first farm, crops and payout account in one call. */
  onboard: (body: OnboardingPayload) => api('/farmers/onboarding', post(body)),
  dashboard: () => api<Dashboard>('/farmer/dashboard'),

  offers: () => api<Offer[]>('/farmer/offers'),
  offer: (id: string) => api<Offer>(`/farmer/offers/${id}`),
  accept: (id: string, idempotencyKey: string) => api<{ order_number: string; status: string }>(`/farmer/offers/${id}/accept`, post(undefined, { 'Idempotency-Key': idempotencyKey })),
  reject: (id: string, reason?: string) => api(`/farmer/offers/${id}/reject`, post({ reason })),
  counter: (id: string, body: { price_per_kg: number; quantity_kg: number; pickup_date?: string | null; message?: string }) =>
    api<{ net: number; net_per_kg: number }>(`/farmer/offers/${id}/counter`, post(body)),

  orders: () => api<Order[]>('/farmer/orders'),
  payout: (number: string) => api<Payout>(`/farmer/orders/${number}/payout`),

  shipment: (id: string) => api<Shipment>(`/farmer/shipments/${id}`),
  respondShipment: (id: string, decision: 'approved' | 'declined') => api<{ my_approval: string }>(`/farmer/shipments/${id}/respond`, post({ decision })),

  farms: () => api<FarmsData>('/farmer/farms'),
  addFarm: (body: NewFarm) => api<{ id: string }>('/farmer/farms', post(body)),
  demand: (cropId: string, date?: string) => api<{ buyers: number; demands: number }>(`/farmer/demand?crop_id=${cropId}${date ? `&date=${date}` : ''}`),
  addForecast: (body: NewForecast) => api('/harvest-forecasts', post(body)),

  preferences: () => api<Preferences>('/farmer/preferences'),
  updatePreferences: (body: Partial<Preferences>) => api<Preferences>('/farmer/preferences', patch(body)),
};

export const catalogueApi = {
  crops: () => api<Crop[]>('/crops'),
  hubs: () => api<Hub[]>('/collection-hubs'),
  prices: (crop?: string) => api<Prices>(`/market-prices${crop ? `?crop=${crop}` : ''}`),
  priceAlert: (crop: string, pricePerKg: number) => api('/price-alerts', post({ crop, price_per_kg: pricePerKg, direction: 'above' })),
};

export const notificationApi = {
  list: async () => {
    const r = await request<Notice[]>('/notifications');
    return { items: r.data, unread: Number(r.meta?.unread ?? 0) };
  },
  read: (id: string) => api(`/notifications/${id}/read`, post()),
  readAll: () => api('/notifications/read-all', post()),
};
