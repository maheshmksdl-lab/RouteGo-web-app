/** Route planning domain (Phase 2). A real backend should return these shapes. */
import type { Place } from "@/lib/types";

export type PlanStatus = "draft" | "scheduled" | "in-progress" | "delayed" | "completed" | "cancelled";
export type Priority = "low" | "normal" | "high" | "urgent";
export type StopType = "delivery" | "pickup" | "service" | "visit";
export type StopStatus = "pending" | "completed" | "delayed";

export interface Customer extends Place {
  id: string;
  address: string;
  contact: string;
  /** "customer" or a bare "area" location. */
  kind: "customer" | "area";
}

export interface PlanStop {
  id: string;
  name: string;
  customer: string;
  address: string;
  contact: string;
  type: StopType;
  priority: Priority;
  serviceMin: number;
  /** Preferred arrival, minutes after midnight. */
  preferredMin: number | null;
  loadKg: number;
  notes: string;
  lat: number;
  lng: number;
  status: StopStatus;
}

export interface PlanRoute {
  id: string;
  name: string;
  description: string;
  /** yyyy-mm-dd */
  date: string;
  start: Place;
  /** null: the route ends at its last stop. */
  end: Place | null;
  startMin: number;
  returnMin: number | null;
  driverId: string | null;
  vehicleId: string | null;
  priority: Priority;
  status: PlanStatus;
  stops: PlanStop[];
  /** Stored road-following line. Used only while the points it was drawn for are unchanged. */
  road?: { key: string; path: [number, number][]; km: number };
}

export interface RouteTemplate {
  id: string;
  name: string;
  start: Place;
  end: Place | null;
  stops: PlanStop[];
  createdOn: string;
}
