import { PREFS } from "@/lib/format";
import { ROUTE_META, type Tone } from "@/lib/route-meta";
import type { LatLng } from "@/lib/types";
import type { PlanRoute, PlanStatus, Priority, StopType } from "./types";

export const PLAN_STATUSES: PlanStatus[] = ["draft", "scheduled", "in-progress", "delayed", "completed", "cancelled"];

export const PLAN_META: Record<PlanStatus, { label: string; tone: Tone; color: string; dash?: string }> = {
  draft: { label: "Draft", tone: "warning", color: "#174ea6", dash: "4 6" },
  scheduled: { ...ROUTE_META.pending, label: "Scheduled", tone: "neutral" },
  "in-progress": { ...ROUTE_META.active, label: "In progress" },
  delayed: ROUTE_META.delayed,
  completed: ROUTE_META.completed,
  cancelled: { label: "Cancelled", tone: "neutral", color: "#9ba8b7", dash: "1 6" },
};

export const PRIORITIES: Priority[] = ["low", "normal", "high", "urgent"];
export const STOP_TYPES: StopType[] = ["delivery", "pickup", "service", "visit"];
export const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Straight-line distance stretched to approximate road distance. */
const ROAD_FACTOR = 1.35;
export const MIN_PER_KM = 2.6;
export const WINDOW_MIN = 30;

export function legKm(a: LatLng, b: LatLng) {
  const rad = Math.PI / 180;
  const x = (b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.hypot(x, y) * 6371 * ROAD_FACTOR;
}

type Shape = Pick<PlanRoute, "start" | "end" | "stops">;

export const points = (r: Shape): LatLng[] => [r.start, ...r.stops, ...(r.end ? [r.end] : [])];
export const pathKey = (r: Shape) => points(r).map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join("|");
export const hasRoadPath = (r: PlanRoute) => r.road !== undefined && r.road.key === pathKey(r);
export const routePath = (r: PlanRoute): [number, number][] => (hasRoadPath(r) ? r.road!.path : points(r).map((p) => [p.lat, p.lng]));

export interface MetricOptions {
  /** Use the stored road distance when it still applies. */
  road?: boolean;
  minPerKm?: number;
  /** Wait for preferred-time windows before serving. */
  windows?: boolean;
  /** 30-minute break after 4 hours. */
  breaks?: boolean;
  service?: boolean;
}

export function routeMetrics(r: PlanRoute, { road = true, minPerKm = MIN_PER_KM, windows = false, breaks = false, service = true }: MetricOptions = {}) {
  const pts = points(r);
  const legs = pts.slice(1).map((p, i) => legKm(pts[i], p));
  const straight = legs.reduce((a, b) => a + b, 0);
  const distanceKm = road && hasRoadPath(r) ? r.road!.km : straight;
  const scale = straight ? distanceKm / straight : 1;
  let t = r.startMin;
  let lateMin = 0;
  let onTime = 0;
  let timed = 0;
  let waitMin = 0;
  let serviceMin = 0;
  let rested = false;
  const arrivals = r.stops.map((s, i) => {
    t += legs[i] * scale * minPerKm;
    const arrival = t;
    if (s.preferredMin !== null) {
      timed++;
      const late = Math.max(0, arrival - (s.preferredMin + WINDOW_MIN));
      lateMin += late;
      if (!late) onTime++;
      if (windows && arrival < s.preferredMin - WINDOW_MIN) {
        waitMin += s.preferredMin - WINDOW_MIN - arrival;
        t = s.preferredMin - WINDOW_MIN;
      }
    }
    if (service) {
      serviceMin += s.serviceMin;
      t += s.serviceMin;
    }
    if (breaks && !rested && t - r.startMin > 240) {
      t += 30;
      rested = true;
    }
    return Math.round(arrival);
  });
  if (r.end && r.stops.length) t += legs[legs.length - 1] * scale * minPerKm;
  const travelMin = Math.round(distanceKm * minPerKm);
  return {
    distanceKm: +distanceKm.toFixed(1),
    travelMin,
    serviceMin,
    waitMin: Math.round(waitMin),
    totalMin: Math.round(t - r.startMin),
    endMin: Math.round(t),
    arrivals,
    lateMin: Math.round(lateMin),
    onTimePct: timed ? Math.round((onTime / timed) * 100) : 100,
    loadKg: r.stops.reduce((n, s) => n + s.loadKg, 0),
    road: road && hasRoadPath(r),
  };
}

/** Index of the next or in-progress stop on a running route, or -1. */
export const nextStopIndex = (r: Pick<PlanRoute, "status" | "stops">) => (r.status === "in-progress" || r.status === "delayed" ? r.stops.findIndex((s) => s.status !== "completed") : -1);

export function progressOf(r: PlanRoute) {
  const done = r.stops.filter((s) => s.status === "completed").length;
  return {
    completed: done,
    delayed: r.stops.filter((s) => s.status === "delayed").length,
    pending: r.stops.filter((s) => s.status === "pending").length,
    pct: r.stops.length ? Math.round((done / r.stops.length) * 100) : 0,
  };
}

/** Rated payload by vehicle model, kg. */
export const capacityKg = (model: string) => (model.includes("Eicher") ? 2500 : model.includes("Dost") ? 1500 : model.includes("Bolero") ? 1200 : 750);

/** Demo operating cost, ₹: fuel per km plus driver time. */
export const operatingCost = (km: number, min: number) => Math.round(km * PREFS.fuelCostPerKm + (min / 60) * PREFS.driverCostPerHour);

export const toTime = (min: number | null) => (min === null ? "" : `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`);
export const fromTime = (v: string) => (v ? Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5)) : null);
