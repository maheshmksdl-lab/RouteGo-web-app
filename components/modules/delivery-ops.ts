/** Writes that keep a delivery and its route stop in step. */
import { put, type Db, type Patch } from "@/hooks/use-db";
import { isoDate } from "@/lib/format";
import type { Delivery } from "@/lib/db/types";
import type { PlanRoute, PlanStop, StopStatus } from "@/lib/planning/types";
import { byId } from "./common";

export const OPEN = ["pending", "assigned", "in-transit"];
export const isOpen = (d: Delivery) => OPEN.includes(d.status);
export const nowMin = () => new Date().getHours() * 60 + new Date().getMinutes();
export const logged = (d: Delivery, text: string): Delivery => ({ ...d, history: [...d.history, { at: new Date().toISOString(), text }] });

export function isLate(db: Db, d: Delivery) {
  if (!isOpen(d)) return false;
  const today = isoDate(new Date());
  return d.date < today || (d.date === today && (nowMin() > d.expectedMin + 30 || byId(db.data.routes, d.routeId)?.status === "delayed"));
}

export const stopFor = (d: Delivery, id: string): PlanStop => ({
  id, name: d.customerName, customer: d.customerName, address: d.address, contact: "", type: "delivery", priority: d.priority, serviceMin: 10, preferredMin: d.expectedMin, loadKg: 20, notes: "", lat: d.lat, lng: d.lng, status: "pending",
});

export const newStopId = (route: PlanRoute, n = 0) => `${route.id}-d${Date.now().toString(36)}${n}`;

/** A route is finished once every stop was delivered or attempted. */
function settle(db: Db, route: PlanRoute, stops: PlanStop[], attempted: string[]): PlanRoute {
  const failed = new Set([...db.data.deliveries.filter((x) => x.routeId === route.id && x.status === "failed").map((x) => x.stopId), ...attempted]);
  const finished = stops.length > 0 && stops.every((s) => s.status === "completed" || failed.has(s.id));
  return { ...route, stops, status: finished && (route.status === "in-progress" || route.status === "delayed") ? "completed" : route.status };
}

export function markStop(db: Db, d: Delivery, status: StopStatus, attempted = false): Patch[] {
  const route = byId(db.data.routes, d.routeId);
  if (!route?.stops.some((s) => s.id === d.stopId)) return [];
  return [put("routes", settle(db, route, route.stops.map((s) => (s.id === d.stopId ? { ...s, status } : s)), attempted ? [d.stopId] : []))];
}

export function removeStop(db: Db, d: Delivery): Patch[] {
  const route = byId(db.data.routes, d.routeId);
  if (!route?.stops.some((s) => s.id === d.stopId)) return [];
  return [put("routes", { ...route, stops: route.stops.filter((s) => s.id !== d.stopId) })];
}

export function cancelDelivery(db: Db, d: Delivery) {
  db.commit([put("deliveries", logged({ ...d, status: "cancelled", exceptionOpen: false }, "Cancelled")), ...removeStop(db, d)], { category: "Delivery", title: `${d.id} cancelled`, detail: d.customerName, href: `/deliveries/${d.id}` });
}

export function reschedule(db: Db, d: Delivery, date: string, expectedMin: number) {
  const next = logged({ ...d, date, expectedMin, status: "pending", driverId: "", vehicleId: "", routeId: "", stopId: "", completedMin: null, exceptionOpen: false }, `Rescheduled to ${date}`);
  db.commit([put("deliveries", next), ...removeStop(db, d)], { category: "Delivery", title: `${d.id} rescheduled`, detail: `${d.customerName} · ${date}`, href: `/deliveries/${d.id}` });
}
