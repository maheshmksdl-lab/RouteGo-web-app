/**
 * Lays the user's plan edits over today's operations, so the Dashboard, header
 * search and notifications agree with the planning pages. With no edits the
 * operations are returned untouched.
 */
import { isoDate } from "@/lib/format";
import type { LatLng, Operations, Route, RouteStatus } from "@/lib/types";
import { legKm, pathKey, routeMetrics, routePath } from "./metrics";
import type { PlanRoute, PlanStatus } from "./types";

/** Drafts and cancelled routes are not operations. */
const STATUS: Partial<Record<PlanStatus, RouteStatus>> = { scheduled: "pending", "in-progress": "active", delayed: "delayed", completed: "completed" };

/** Today's demo routes (…-3NN) reuse their ids every day, so an edit dated before today has expired. */
export function currentChanges(changes: Record<string, PlanRoute | null>) {
  const today = isoDate(new Date());
  return Object.fromEntries(Object.entries(changes).filter(([id, r]) => !(r && /-3\d\d$/.test(id) && r.date < today)));
}

const areaOf = (ops: Operations, p: LatLng) => [...ops.areas].sort((a, b) => legKm(a, p) - legKm(b, p))[0].name;

function toRoute(ops: Operations, plan: PlanRoute, status: RouteStatus, base: Route | undefined): Route {
  const sameStops = base !== undefined && base.stops.map((s) => s.id).join() === plan.stops.map((_, i) => base.stops[i]?.id).join() && base.stops.length === plan.stops.length;
  // Unchanged shape and start: keep the figures the Dashboard already shows.
  const done = plan.stops.filter((s) => s.status === "completed").length;
  // A delivery completed since the seed moves the progress on.
  const moved = base !== undefined && done !== Math.floor(base.progress * base.stops.length + 1e-9);
  const untouched = sameStops && !moved && plan.startMin === base.startMin && plan.road !== undefined && plan.road.key === pathKey(plan);
  const m = routeMetrics(plan);
  return {
    id: plan.id,
    name: plan.name,
    status,
    driverId: plan.driverId,
    vehicleId: plan.vehicleId,
    stops: untouched ? base.stops : plan.stops.map((s, i) => ({ id: s.id, customer: s.customer || s.name, area: areaOf(ops, s), lat: s.lat, lng: s.lng, eta: m.arrivals[i] })),
    path: routePath(plan),
    distanceKm: untouched ? base.distanceKm : m.distanceKm,
    durationMin: untouched ? base.durationMin : m.totalMin,
    startMin: plan.startMin,
    progress: status === "completed" ? 1 : untouched ? base.progress : status === "pending" ? 0 : done / plan.stops.length,
    delayMin: status === "delayed" ? (base?.delayMin ?? 0) : 0,
  };
}

export function applyPlan(ops: Operations, stored: Record<string, PlanRoute | null>): Operations {
  const changes = currentChanges(stored);
  const today = isoDate(new Date());
  const known = new Set(ops.routes.map((r) => r.id));

  const convert = (plan: PlanRoute | null, base?: Route) => {
    const status = plan && STATUS[plan.status];
    // A route with no stops has nothing to show on a map or count.
    return plan && status && plan.date === today && plan.stops.length ? toRoute(ops, plan, status, base) : null;
  };
  const added = Object.entries(changes).flatMap(([id, plan]) => (known.has(id) ? [] : (convert(plan) ?? [])));
  if (!added.length && !ops.routes.some((r) => r.id in changes)) return ops;

  const routes = [...ops.routes.flatMap((r) => (r.id in changes ? (convert(changes[r.id], r) ?? []) : [r])), ...added];
  const running = (r: Route) => r.status === "active" || r.status === "delayed";

  // Only drivers and vehicles on an edited route are recalculated.
  const touched = new Set<string>();
  [...ops.routes.filter((r) => r.id in changes), ...routes.filter((r) => r.id in changes)].forEach((r) => {
    if (r.driverId) touched.add(r.driverId);
    if (r.vehicleId) touched.add(r.vehicleId);
  });
  const current = (match: (r: Route) => boolean) => routes.find((r) => match(r) && running(r)) ?? routes.find((r) => match(r) && r.status === "pending");

  const drivers = ops.drivers.map((d) => {
    if (!touched.has(d.id)) return d;
    const r = current((x) => x.driverId === d.id);
    const status = r && running(r) ? ("on-route" as const) : d.status === "on-route" ? ("available" as const) : d.status;
    return { ...d, status, routeId: r?.id ?? null, vehicleId: r?.vehicleId ?? null };
  });
  const vehicles = ops.vehicles.map((v) => {
    if (!touched.has(v.id) || v.status === "maintenance") return v;
    const r = current((x) => x.vehicleId === v.id);
    const inUse = r !== undefined && running(r);
    return { ...v, status: inUse ? ("in-use" as const) : ("available" as const), driverId: inUse ? r.driverId : null };
  });

  // Drop alerts and tasks that no longer describe their route.
  const stillTrue = (text: string, late: boolean, unassigned: boolean) => {
    const id = text.match(/RT-[A-Z]{3}-\d+/)?.[0];
    if (!id || !(id in changes)) return true;
    const r = routes.find((x) => x.id === id);
    return r !== undefined && (!late || r.status === "delayed") && (!unassigned || r.driverId === null);
  };

  const count = (s: RouteStatus) => routes.filter((r) => r.status === s).length;
  const mean = (f: (r: Route) => number) => (routes.length ? routes.reduce((n, r) => n + f(r), 0) / routes.length : 0);
  const started = count("active") + count("delayed") + count("completed");
  const history = [
    {
      ...ops.history[0],
      totalRoutes: routes.length,
      completed: count("completed"),
      pending: count("pending"),
      delayed: count("delayed"),
      deliveries: routes.reduce((n, r) => n + r.stops.filter((_, j) => r.progress >= (j + 1) / r.stops.length).length, 0),
      onTimePct: started ? +(100 - (count("delayed") / started) * 45).toFixed(1) : 100,
      avgDurationMin: Math.round(mean((r) => r.durationMin)),
      avgDistanceKm: +mean((r) => r.distanceKm).toFixed(1),
      activeRoutes: count("active") + count("delayed"),
      activeDrivers: drivers.filter((d) => d.status === "on-route").length,
    },
    ...ops.history.slice(1),
  ];

  return {
    ...ops,
    routes,
    drivers,
    vehicles,
    history,
    activities: ops.activities.filter((a) => stillTrue(a.detail, a.kind === "delay", false)),
    tasks: ops.tasks.filter((t) => stillTrue(`${t.title} ${t.detail}`, t.title.includes("delay"), t.title.startsWith("Assign a driver"))),
  };
}
