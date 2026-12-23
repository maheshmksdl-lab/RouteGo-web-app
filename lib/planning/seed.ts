/** Demo plans built from the same seeded operations the Dashboard shows. */
import { isoDate } from "@/lib/format";
import type { Operations } from "@/lib/types";
import { pathKey } from "./metrics";
import type { Customer, PlanRoute, PlanStatus, PlanStop, Priority, RouteTemplate, StopType } from "./types";

const dayFrom = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return isoDate(d);
};

export function seedCustomers(ops: Operations): Customer[] {
  const seen = new Set<string>();
  const out: Customer[] = [];
  ops.routes.forEach((r) =>
    r.stops.forEach((s) => {
      const key = `${s.customer}|${s.area}`;
      if (seen.has(key)) return;
      seen.add(key);
      const n = out.length;
      out.push({ id: `CUS-${1001 + n}`, kind: "customer", name: s.customer, address: `${12 + ((n * 7) % 180)}, ${1 + (n % 9)}th Main Road, ${s.area}`, contact: `+91 98450 ${String(10000 + ((n * 379) % 89999))}`, lat: s.lat, lng: s.lng });
    }),
  );
  ops.areas.forEach((a, i) => out.push({ id: `LOC-${i + 1}`, kind: "area", name: a.name, address: `${a.name}, city centre point`, contact: "", lat: a.lat, lng: a.lng }));
  return out;
}

const STATUS: Record<Operations["routes"][number]["status"], PlanStatus> = { active: "in-progress", delayed: "delayed", completed: "completed", pending: "scheduled" };
const TYPES: StopType[] = ["delivery", "delivery", "pickup", "delivery", "service", "visit"];
const PRIO: Priority[] = ["normal", "normal", "high", "normal", "low", "normal", "urgent"];

export function seedRoutes(ops: Operations, customers: Customer[]): PlanRoute[] {
  const depot = { name: ops.depot.name, lat: ops.depot.lat, lng: ops.depot.lng };

  const today: PlanRoute[] = ops.routes.map((r, i) => {
    const stops: PlanStop[] = r.stops.map((s, j) => {
      // One directory entry per customer and area; their coordinates can differ slightly between routes.
      const c = customers.find((x) => x.name === s.customer && x.address.endsWith(`, ${s.area}`))!;
      const k = i + j;
      return {
        id: `${r.id}-${j + 1}`,
        name: `${s.customer}, ${s.area}`,
        customer: s.customer,
        address: c.address,
        contact: c.contact,
        type: TYPES[k % TYPES.length],
        priority: PRIO[k % PRIO.length],
        serviceMin: 18,
        preferredMin: j % 2 === 0 ? Math.round(s.eta / 15) * 15 : null,
        loadKg: 40 + ((k * 23) % 90),
        notes: k % 4 === 0 ? "Call before arrival" : "",
        lat: s.lat,
        lng: s.lng,
        status: r.progress >= (j + 1) / r.stops.length ? "completed" : r.status === "delayed" ? "delayed" : "pending",
      };
    });
    const route: PlanRoute = {
      id: r.id,
      name: r.name,
      description: `Daily round from ${ops.depot.name}`,
      date: dayFrom(0),
      start: depot,
      end: null,
      startMin: r.startMin,
      returnMin: null,
      driverId: r.driverId,
      vehicleId: r.vehicleId,
      priority: PRIO[i % PRIO.length],
      status: STATUS[r.status],
      stops,
    };
    route.road = { key: pathKey(route), path: r.path, km: r.distanceKm };
    return route;
  });

  const others: PlanRoute[] = [];
  for (let offset = -7; offset <= 21; offset++) {
    if (offset === 0) continue;
    const date = dayFrom(offset);
    if (new Date(`${date}T00:00`).getDay() === 0) continue;
    for (let k = 0; k < 3 + (Math.abs(offset) % 3); k++) {
      const src = today[(Math.abs(offset) * 5 + k) % today.length];
      const id = `RT-${ops.workspaceId.toUpperCase()}-${date.slice(5, 7)}${date.slice(8)}${k + 1}`;
      others.push({
        ...src,
        id,
        date,
        startMin: 8 * 60 + k * 45,
        status: offset < 0 ? "completed" : offset > 7 && k === 2 ? "draft" : "scheduled",
        driverId: offset > 2 && k === 2 ? null : ops.drivers[(k + Math.abs(offset)) % 12].id,
        vehicleId: offset > 2 && k === 2 ? null : ops.vehicles[(k + Math.abs(offset)) % 12].id,
        stops: src.stops.map((s, j) => ({ ...s, id: `${id}-${j + 1}`, status: offset < 0 ? "completed" : "pending", preferredMin: j === 1 ? 10 * 60 + k * 45 : null })),
      });
    }
  }
  return [...today, ...others];
}

export function seedTemplates(routes: PlanRoute[]): RouteTemplate[] {
  return [
    ["Morning pharmacy run", 0],
    ["Weekly grocery replenishment", 2],
    ["Electronics service round", 6],
  ].map(([name, i], n) => {
    const r = routes[i as number];
    return { id: `TPL-${101 + n}`, name: name as string, start: r.start, end: r.end, stops: r.stops.map((s) => ({ ...s, status: "pending" as const })), createdOn: dayFrom(-30 + n * 8) };
  });
}
