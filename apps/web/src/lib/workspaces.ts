import {
  BadgeIndianRupee, ClipboardList, FileCheck2, Gauge, Layers, LayoutDashboard, MapPin, Package, Search,
  Truck, TrendingUp, Users, Warehouse, type LucideIcon,
} from "lucide-react";
import type { WorkspaceKey } from "./types";

export type NavItem = { href: string; label: string; icon: LucideIcon };
export type Workspace = { key: WorkspaceKey; title: string; brand: string; home: string; layout: "sidebar" | "top"; nav: NavItem[] };

/** Navigation mirrors the FigCraft frames (Buyer portal B1–B12, FPO P1–P2, Logistics L1–L2, Operations O1–O2). The account card comes from /auth/me. */
export const workspaces: Record<WorkspaceKey, Workspace> = {
  buyer: {
    key: "buyer",
    title: "Buyer workspace",
    brand: "KhetSetu",
    home: "/buyer",
    layout: "sidebar",
    nav: [
      { href: "/buyer", label: "Dashboard", icon: LayoutDashboard },
      { href: "/buyer/find-produce", label: "Find produce", icon: Search },
      { href: "/buyer/requirements", label: "Requirements", icon: ClipboardList },
      { href: "/buyer/matches", label: "Matches & pooling", icon: Layers },
      { href: "/buyer/orders", label: "Orders", icon: Package },
      { href: "/buyer/transport", label: "Transport quotes", icon: BadgeIndianRupee },
      { href: "/buyer/agreements", label: "Agreements", icon: FileCheck2 },
      { href: "/buyer/shipments", label: "Shipments", icon: Truck },
      { href: "/buyer/prices", label: "Market prices", icon: TrendingUp },
      { href: "/buyer/delivery-locations", label: "Delivery locations", icon: MapPin },
    ],
  },
  fpo: {
    key: "fpo",
    title: "FPO workspace",
    brand: "KhetSetu FPO",
    home: "/fpo",
    layout: "top",
    nav: [
      { href: "/fpo", label: "Overview", icon: LayoutDashboard },
      { href: "/fpo/members", label: "Members & forecasts", icon: Users },
    ],
  },
  logistics: {
    key: "logistics",
    title: "Logistics workspace",
    brand: "KhetSetu Logistics",
    home: "/logistics",
    layout: "top",
    nav: [
      { href: "/logistics", label: "Load board", icon: Gauge },
      { href: "/logistics/trips", label: "Trips & delivery", icon: Truck },
    ],
  },
  operations: {
    key: "operations",
    title: "Operations",
    brand: "KhetSetu Ops",
    home: "/operations",
    layout: "top",
    nav: [
      { href: "/operations", label: "Consolidation board", icon: Warehouse },
      { href: "/operations/settlements", label: "Farmer settlements", icon: BadgeIndianRupee },
    ],
  },
};

/** Where to land after sign-in: the requested page if this account may open it, else its first workspace. */
export function landingFor(keys: WorkspaceKey[], next: string | null) {
  if (next && next.startsWith("/") && !next.startsWith("//") && keys.some((k) => next === workspaces[k].home || next.startsWith(`${workspaces[k].home}/`) || next.startsWith(`${workspaces[k].home}?`))) return next;
  return keys[0] ? workspaces[keys[0]].home : "/";
}
