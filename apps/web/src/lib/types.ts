/** Shapes returned by the portal endpoints in apps/api (Buyer\Presenter, Fpo, Logistics, Operations controllers). */
export type WorkspaceKey = "buyer" | "fpo" | "logistics" | "operations";
export type WorkspaceCard = { key: WorkspaceKey; name: string; meta: string; initials: string };
export type Me = { id: number; name: string; email: string | null; roles: string[]; workspaces: WorkspaceCard[] };

export type CropRef = { id: string; code: string; name: string };
export type Crop = CropRef & { grades: string[] | null; category: string };
export type ShipmentRef = { number: string; status: string } | null;

export type Demand = {
  id: string; reference: string; crop: CropRef; variety: string | null; grade: string | null;
  quantity_kg: number; pooled_kg: number; pooled_percent: number; maximum_price: number | null;
  deliver_by: string; delivery_location: string | null; packaging: string | null; payment_terms: string | null;
  match_radius_km: number; status: string; published_at: string | null; matches_count: number; shipment: ShipmentRef;
};

export type Cost = { label: string; amount: number };
export type Match = {
  id: string; farmer: { id: string; name: string; initials: string; village: string | null; code: string | null };
  distance_km: number | null; quantity_kg: number; price_per_kg: number; score: number; provisional: boolean;
  ready: string | null; grade: string | null; hub: string | null; status: string;
  order: { number: string; status: string } | null;
  counter: { price_per_kg: number; quantity_kg: number; pickup_date: string | null; message: string | null } | null;
  costs: Cost[];
};

export type DemandDetail = {
  demand: Demand; matches: Match[]; declined: number;
  pool: { kg: number; farmers: { name: string; kg: number }[]; estimate: { produce: number; transport: number; packaging: number; handling: number }; buyer_pays_per_kg: number | null };
  shipment: { number: string; status: string; quotes: number; transport_cost: number | null; distance_km: number | null } | null;
};

export type Delivery = { number: string; status: string; crop: string; kg: number; farmers: number; from: string | null; to: string | null; pickup_at: string | null; expected_delivery: string | null; delivered_at: string | null };
export type BuyerDashboard = {
  buyer: { name: string; short: string };
  stats: { open_requirements: number; closing_this_week: number; secured_kg: number; needed_kg: number; secured_percent: number; farmers_matched: number; villages: number; avg_landed_per_kg: number | null; orders: number;
    /** Landed cost vs buying the same crops at the mandi nearest the DC; null without mandi data. */
    vs_mandi: { landed_per_kg: number; mandi_per_kg: number; percent_below: number; saved: number } | null };
  requirements: Demand[]; deliveries: Delivery[];
};

export type Order = {
  id: string; number: string; status: string; crop: string; grade: string | null;
  farmer: { name: string; village: string | null }; demand: string | null;
  quantity_kg: number; weighed_kg: number | null; rejected_kg: number | null; price_per_kg: number; amount: number;
  confirmed_at: string | null; picked_up_at: string | null; delivered_at: string | null; completed_at: string | null;
  shipment: string | null; payout_status: string | null;
};

export type Shipment = Delivery & { distance_km: number | null; provider: string | null; transport_cost: number | null; quotes_count: number };
export type ShipmentEvent = { type: string; note: string | null; at: string };
export type ShipmentDetail = Shipment & {
  vehicle: { registration: string; type: string; capacity_kg: number } | null; provider_phone: string | null; crates: number;
  members: { farmer: string; village: string | null; booked_kg: number; weighed_kg: number | null; picked_up_at: string | null; transport_share: number | null; approval: string }[];
  events: ShipmentEvent[];
};

export type Quote = {
  id: string; provider: string; rating: number | null; vehicle: { registration: string; type: string; capacity_kg: number } | null;
  amount: number; per_kg: number | null; pickup_at: string | null; valid_until: string | null; notes: string | null; status: string; recommended: boolean; fits: boolean;
};
export type AgreementParty = { name: string; role: string; kg: number; signed_at: string | null; me: boolean };
export type Quotes = Shipment & {
  quotes: Quote[];
  agreement: { reference: string; status: string; unit_price: number; terms: Record<string, string>; parties: AgreementParty[] } | null;
};

export type AgreementRow = { reference: string; status: string; demand: string | null; crop: string; kg: number; unit_price: number; signed_at: string | null; farmers: number; signatures: { signed: number; total: number } };
export type AgreementDoc = {
  reference: string; status: string; issued_at: string | null; signed_at: string | null; demand: string | null;
  buyer: { name: string; address: string | null; gstin: string | null };
  farmers: { name: string; village: string | null; kg: number; signed_at: string | null }[];
  transporter: { name: string; vehicle: string | null; amount: number | null } | null;
  goods: { crop: string; variety: string | null; kg: number; unit_price: number; hub: string | null };
  escrow_amount: number; terms: Record<string, string>; delivery: { location: string | null; by: string | null }; payout_hours: number;
};

export type SupplyRow = { kind: "lot" | "forecast"; id: string; supplier: string; village: string | null; fpo: string | null; grade: string | null; kg: number; ready: string | null; distance_km: number | null; landed_per_kg: number | null };
export type Supply = {
  crop: { code: string; name: string }; crops: { code: string; name: string }[]; radius: number; rows: SupplyRow[];
  summary: { kg: number; ready_kg: number; forecast_kg: number; suppliers: number };
  open_demands: { reference: string; deliver_by: string; kg: number }[]; delivery_location: string | null;
};

export type Mandi = { market_id: string; name: string; km: number | null; modal: number; net: number; min: number | null; max: number | null; observed_at: string; fetched_at: string | null; source: string | null; source_type: string | null };
export type Prices = {
  crop: { code: string; name: string }; crops: { code: string; name: string }[]; mandis: Mandi[];
  landed: { pool_per_kg: number | null; mandi: string | null; mandi_modal: number | null; mandi_handling: number | null } | null;
  stale_after_days: number;
};

export type SupplyForecast = { total_kg: number; farmers: number; from: string; to: string; by_day: { date: string; kg: number }[] };
export type DeliveryLocation = {
  id: string;
  label: string;
  address: string | null;
  receiving_hours?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  is_default: boolean;
};

export type FpoOverview = {
  organization: { name: string; district: string | null }; window_days: number;
  stats: { members: number; active_members: number; forecast_kg: number; forecasts: number; matched_kg: number; actions: number; pending_orders: number; pending_shipments: number; demand_kg: number };
  supply_vs_demand: { crop: string; forecast_kg: number; demand_kg: number; matched_kg: number; position_kg: number }[];
  requirements: { reference: string; buyer: string; crop: string; kg: number; deliver_by: string; pooled_percent: number; short_kg: number; status: string }[];
  members_without_forecast: number;
};
export type FpoMember = {
  id: string; name: string; phone: string | null; code: string | null; village: string | null; acres: number | null;
  verification_status: string; payout_verification_status: string | null; forecast_crops: string[];
  farms: { id: string; name: string; crops: { id: string; name: string }[] }[];
};

export type Load = {
  number: string; status: string; from: string | null; from_village: string | null; to: string | null; farms: number; kg: number; crop: string;
  pickup_at: string | null; distance_km: number | null; quotes: number;
  my_quote: { amount: number; status: string; vehicle_id: string; pickup_at: string | null } | null;
  members: { name: string; kg: number }[];
};
export type Vehicle = { id: string; registration_number: string; type: string; capacity_kg: string | number };
export type Trip = { number: string; status: string; from: string | null; to: string | null; kg: number; crop: string; stops: number; pickup_at: string | null; delivered_at: string | null; amount: number | null };
export type TripDetail = {
  number: string; status: string; from: string | null; to: string | null; pickup_at: string | null; expected_delivery: string | null; delivered_at: string | null;
  vehicle: string | null; amount: number | null; booked_kg: number; weighed_kg: number;
  stops: { id: string; farmer: string; village: string | null; phone: string | null; booked_kg: number; weighed_kg: number | null; picked_up_at: string | null; approval: string }[];
  events: ShipmentEvent[];
};

export type BoardCard = {
  reference?: string; number?: string; status?: string; title: string; buyer: string; deliver_by?: string; price?: number | null;
  kg?: number; pooled_kg?: number; matches?: number; pickup_at?: string | null; expected_delivery?: string | null;
  members?: { name: string; kg: number }[]; quotes?: number; best_quote?: { amount: number; provider: string } | null; vehicle?: string | null; route?: string | null;
};
export type Board = { columns: { key: string; title: string; cards: BoardCard[] }[]; totals: { requirements: number; lots: number; trucks: number } };

export type Payout = { id: string; farmer: string; village: string | null; crop: string; kg: number; order: string; net: number; delivered_at: string | null; paid_at: string | null; utr: string | null; weighed_percent: number | null; status: string };
export type Settlements = {
  stats: { due_amount: number; due_farmers: number; due_count: number; paid_on_time_percent: number; on_hold: number; on_hold_amount: number; avg_net_per_kg: number | null };
  ready: { count: number; amount: number }; payouts: Payout[]; escrow: { buyer: string; amount: number; last_received_at: string | null }[]; driver: string;
};
