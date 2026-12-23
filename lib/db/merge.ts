import { currentChanges } from "@/lib/planning/dashboard";
import { dayFrom, deliveriesFrom, type Seed } from "./seed";
import type { Changes, Delivery, Name } from "./types";
import type { PlanRoute } from "@/lib/planning/types";

export function merge<T extends { id: string }>(seed: T[], changes: Record<string, T | null> = {}): T[] {
  const ids = new Set(seed.map((s) => s.id));
  const added = Object.values(changes).filter((v): v is T => v !== null && !ids.has(v.id));
  return [...added.reverse(), ...seed.flatMap((s) => (s.id in changes ? (changes[s.id] ? [changes[s.id]!] : []) : [s]))];
}

/** Delivered, failed and cancelled are final; anything else follows the linked route stop. */
export function reconcile(d: Delivery, routes: Map<string, PlanRoute>, byStop: Map<string, PlanRoute>): Delivery {
  if (d.status === "delivered" || d.status === "failed" || d.status === "cancelled") return d;
  let route = routes.get(d.routeId);
  // Optimisation can move a stop to another route on the same day.
  if (d.stopId && !route?.stops.some((s) => s.id === d.stopId)) {
    const moved = byStop.get(`${d.date}:${d.stopId}`);
    if (moved) { route = moved; d = { ...d, routeId: moved.id }; }
  }
  const stop = route?.stops.find((s) => s.id === d.stopId);
  if (d.routeId && (!route || !stop || route.status === "cancelled")) return { ...d, routeId: "", stopId: "", driverId: "", vehicleId: "", status: "pending" };
  if (!route || !stop) return { ...d, status: d.driverId ? "assigned" : "pending" };
  const status = stop.status === "completed" || route.status === "completed" ? "delivered" : route.status === "in-progress" || route.status === "delayed" ? "in-transit" : route.driverId ? "assigned" : "pending";
  return { ...d, status, driverId: route.driverId ?? "", vehicleId: route.vehicleId ?? "", date: route.date };
}

export function mergeAll(seed: Seed, changes: Changes, pickup: string): Seed {
  const out = {} as Record<Name, unknown>;
  (Object.keys(seed) as Name[]).forEach((k) => {
    const c = (k === "routes" ? currentChanges((changes.routes ?? {}) as Record<string, PlanRoute | null>) : changes[k]) as Record<string, { id: string } | null> | undefined;
    out[k] = merge(seed[k] as { id: string }[], c);
  });
  const db = out as unknown as Seed;
  const routes = new Map(db.routes.map((r) => [r.id, r]));
  // Stops added to routes later become deliveries too.
  const known = new Set(seed.deliveries.map((d) => d.id));
  const extra = deliveriesFrom(db.routes.filter((r) => r.date >= dayFrom(0) && changes.routes?.[r.id]), pickup).filter((d) => !known.has(d.id));
  // Today's demo routes reuse their ids daily, so edits to their deliveries expire with them.
  const edits = Object.fromEntries(Object.entries(changes.deliveries ?? {}).filter(([, d]) => !(d && /^RT-[A-Z]{3}-3\d\d$/.test(d.routeId) && d.date < dayFrom(0))));
  const linked = new Set(Object.values(edits).flatMap((d) => (d ? [d.stopId] : [])));
  const byStop = new Map(db.routes.flatMap((r) => r.stops.map((s) => [`${r.date}:${s.id}`, r] as const)));
  db.deliveries = merge([...seed.deliveries, ...extra.filter((d) => !linked.has(d.stopId))], edits).map((d) => reconcile(d, routes, byStop));
  return db;
}
