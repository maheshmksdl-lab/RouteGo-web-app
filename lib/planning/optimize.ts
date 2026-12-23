/**
 * Demo optimiser: a greedy local search that moves and reverses stops while the
 * chosen score improves. It runs in the browser on straight-line distance
 * estimates. It is not a routing engine and does not guarantee the best answer.
 */
import { capacityKg, legKm, operatingCost, points, routeMetrics, type MetricOptions } from "./metrics";
import type { PlanRoute, PlanStop } from "./types";

export type Objective = "distance" | "time" | "cost" | "ontime" | "balance";

export const OBJECTIVES: { value: Objective; label: string; hint: string }[] = [
  { value: "distance", label: "Minimize total distance", hint: "Shortest combined distance" },
  { value: "time", label: "Minimize total travel time", hint: "Least driving and waiting" },
  { value: "cost", label: "Minimize operating cost", hint: "Fuel, driver time and vehicles used" },
  { value: "ontime", label: "Maximize on-time arrivals", hint: "Respect preferred arrival times" },
  { value: "balance", label: "Balance workload across drivers", hint: "Even out route durations (2+ routes)" },
];

export interface Constraints {
  capacity: boolean;
  maxDuration: boolean;
  maxDurationMin: number;
  maxDistance: boolean;
  maxDistanceKm: number;
  workingHours: boolean;
  shiftEndMin: number;
  breaks: boolean;
  windows: boolean;
  service: boolean;
  priority: boolean;
  availability: boolean;
}

export const DEFAULT_CONSTRAINTS: Constraints = {
  capacity: true,
  maxDuration: true,
  maxDurationMin: 600,
  maxDistance: false,
  maxDistanceKm: 120,
  workingHours: true,
  shiftEndMin: 19 * 60,
  breaks: false,
  windows: true,
  service: true,
  priority: true,
  availability: true,
};

export const metricOptions = (c: Constraints, minPerKm: number): MetricOptions => ({ road: false, minPerKm, windows: c.windows, breaks: c.breaks, service: c.service });

export function violations(routes: PlanRoute[], c: Constraints, minPerKm: number, vehicleModel: (id: string | null) => string | undefined) {
  return routes.flatMap((r) => {
    const m = routeMetrics(r, metricOptions(c, minPerKm));
    const model = vehicleModel(r.vehicleId);
    const out: { route: string; text: string; amount: number }[] = [];
    const add = (amount: number, text: string) => amount > 0 && out.push({ route: r.name, text, amount });
    if (c.capacity && model) add(m.loadKg - capacityKg(model), `Load ${m.loadKg} kg exceeds capacity ${capacityKg(model)} kg`);
    if (c.maxDuration) add(m.totalMin - c.maxDurationMin, "Exceeds maximum route duration");
    if (c.maxDistance) add(m.distanceKm - c.maxDistanceKm, "Exceeds maximum distance");
    if (c.workingHours) add(m.endMin - c.shiftEndMin, "Finishes after driver working hours");
    if (c.windows) add(m.lateMin, `${m.lateMin} min total lateness against preferred times`);
    return out;
  });
}

function score(routes: PlanRoute[], objective: Objective, c: Constraints, minPerKm: number, model: (id: string | null) => string | undefined) {
  const ms = routes.map((r) => routeMetrics(r, metricOptions(c, minPerKm)));
  const sum = (f: (m: (typeof ms)[number]) => number) => ms.reduce((n, m) => n + f(m), 0);
  const km = sum((m) => m.distanceKm);
  let total = 0;
  if (objective === "distance") total = km;
  if (objective === "time") total = sum((m) => m.travelMin + m.waitMin) + km * 0.01;
  if (objective === "cost") total = operatingCost(km, sum((m) => m.totalMin)) / 14 + routes.filter((r) => r.stops.length).length * 25;
  // Lateness first; idle waiting still counts, so punctuality does not come from padding the day.
  if (objective === "ontime") total = sum((m) => m.lateMin) * 4 + sum((m) => m.waitMin) * 0.3 + km;
  if (objective === "balance") {
    const mean = sum((m) => m.totalMin) / ms.length;
    total = sum((m) => Math.abs(m.totalMin - mean)) + km * 0.5;
  }
  // Priority stops score better the earlier they are served.
  if (c.priority) routes.forEach((r) => r.stops.forEach((s, i) => (total += i * (s.priority === "urgent" ? 1.5 : s.priority === "high" ? 0.6 : 0))));
  for (const v of violations(routes, c, minPerKm, model)) total += 100 + v.amount * 3;
  return total;
}

export function optimize(input: PlanRoute[], objective: Objective, c: Constraints, minPerKm: number, model: (id: string | null) => string | undefined): PlanRoute[] {
  const routes = input.map((r) => ({ ...r, stops: [...r.stops] }));
  // Completed stops stay where they are; only open stops move.
  const locked = (s: PlanStop) => s.status === "completed";
  let best = score(routes, objective, c, minPerKm, model);
  const attempt = (changes: [number, PlanStop[]][]) => {
    const before = changes.map(([i]) => routes[i].stops);
    changes.forEach(([i, stops]) => (routes[i] = { ...routes[i], stops }));
    const next = score(routes, objective, c, minPerKm, model);
    if (next < best - 0.01) {
      best = next;
      return true;
    }
    changes.forEach(([i], k) => (routes[i] = { ...routes[i], stops: before[k] }));
    return false;
  };

  for (let pass = 0, improved = true; improved && pass < 40; pass++) {
    improved = false;
    // Move one stop to any other position, on any selected route.
    for (let a = 0; a < routes.length; a++) {
      for (let i = 0; i < routes[a].stops.length; i++) {
        const stop = routes[a].stops[i];
        if (locked(stop)) continue;
        search: for (let b = 0; b < routes.length; b++) {
          const from = routes[a].stops.filter((_, k) => k !== i);
          const target = a === b ? from : routes[b].stops;
          for (let j = target.filter(locked).length; j <= target.length; j++) {
            const to = [...target.slice(0, j), stop, ...target.slice(j)];
            if (attempt(a === b ? [[a, to]] : [[a, from], [b, to]])) {
              improved = true;
              break search;
            }
          }
        }
      }
      // Reverse a segment (2-opt).
      for (let i = routes[a].stops.filter(locked).length; i < routes[a].stops.length - 1; i++) {
        for (let j = i + 1; j < routes[a].stops.length; j++) {
          const s = routes[a].stops;
          if (attempt([[a, [...s.slice(0, i), ...s.slice(i, j + 1).reverse(), ...s.slice(j + 1)]]])) improved = true;
        }
      }
    }
  }
  return routes;
}

/** Straight-line length, for tests and summaries. */
export const straightKm = (r: PlanRoute) => points(r).slice(1).reduce((n, p, i) => n + legKm(points(r)[i], p), 0);
