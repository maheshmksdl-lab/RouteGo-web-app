/**
 * Demo operations for each workspace, built from a fixed seed so every load
 * shows the same figures. Nothing here is real tracking data.
 */
import type { Activity, DayStat, Driver, FieldRep, Operations, Route, RouteStatus, Task, Vehicle } from "@/lib/types";
import geography from "./geography.json";
import type { WorkspaceId } from "./workspaces";

const DRIVER_NAMES = [
  "Arjun Rao", "Priya Nair", "Imran Sheikh", "Kavya Reddy", "Rahul Verma", "Sneha Iyer", "Vikram Singh", "Divya Menon", "Farhan Ali",
  "Meera Pillai", "Karthik Raj", "Anita Das", "Suresh Kumar", "Neha Joshi", "Manoj Gowda", "Lakshmi Devi", "Rohit Shetty", "Pooja Bhat",
];
const REP_NAMES = ["Nisha Kapoor", "Aditya Sen", "Fatima Khan", "Sanjay Murthy"];
const CUSTOMERS = [
  "Metro Mart", "Sunrise Pharmacy", "GreenLeaf Grocers", "Orbit Electronics", "Blue Peak Traders", "City Care Clinic", "Fresh Basket",
  "Nova Stationers", "Silverline Hardware", "Urban Threads", "Kite Cafe", "Prime Auto Parts", "Lotus Home Store", "Quick Cart",
];
const MODELS = ["Tata Ace", "Mahindra Bolero Pik-Up", "Ashok Leyland Dost", "Tata Ace EV", "Eicher Pro 2049", "Maruti Super Carry"];
const PLATES: Record<WorkspaceId, string> = { blr: "KA 01", hyd: "TS 09", maa: "TN 22" };

/** Status of the 12 routes: 4 on track, 2 delayed, 3 completed, 3 pending. */
const STATUSES: RouteStatus[] = ["active", "completed", "active", "delayed", "pending", "completed", "active", "pending", "delayed", "completed", "active", "pending"];

function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

function buildHistory(rand: () => number, today: DayStat, weekday: number): DayStat[] {
  const days: DayStat[] = [today];
  for (let offset = 1; offset < 180; offset++) {
    const sunday = (((weekday - offset) % 7) + 7) % 7 === 0;
    // A gentle upward trend toward today.
    const growth = 1 - offset / 900;
    const totalRoutes = Math.max(4, Math.round((sunday ? 6 : 12) * growth + rand() * 3 - 1));
    const pending = rand() < 0.35 ? 1 : rand() < 0.1 ? 2 : 0;
    const completed = totalRoutes - pending;
    days.push({
      offset,
      totalRoutes,
      completed,
      pending,
      delayed: Math.min(completed, Math.floor(rand() * 2.6)),
      deliveries: completed * 5 - Math.floor(rand() * 4),
      onTimePct: +(86 + rand() * 10 - offset / 90).toFixed(1),
      avgDurationMin: Math.round(205 + rand() * 40 + offset / 12),
      avgDistanceKm: +(44 + rand() * 9).toFixed(1),
      efficiencyPct: +(84 + rand() * 9 - offset / 80).toFixed(1),
      activeRoutes: Math.max(3, Math.round(5 + rand() * 3 - 1)),
      activeDrivers: Math.max(3, Math.round(5 + rand() * 3 - 1)),
      totalDrivers: offset > 45 ? 16 : offset > 12 ? 17 : 18,
      totalVehicles: offset > 60 ? 12 : offset > 5 ? 13 : 14,
    });
  }
  return days;
}

export function buildOperations(workspaceId: WorkspaceId, weekday: number): Operations {
  const geo = geography[workspaceId];
  const seed = { blr: 11, hyd: 29, maa: 47 }[workspaceId];
  const rand = rng(seed * 7919);
  const shift = seed % DRIVER_NAMES.length;

  const drivers: Driver[] = DRIVER_NAMES.map((_, i) => ({
    id: `DRV-${101 + i}`,
    name: DRIVER_NAMES[(i + shift) % DRIVER_NAMES.length],
    status: "available",
    vehicleId: null,
    routeId: null,
  }));
  const vehicles: Vehicle[] = Array.from({ length: 14 }, (_, i) => ({
    id: `VEH-${201 + i}`,
    reg: `${PLATES[workspaceId]} ${"ABCDEFGHJK"[i % 10]}${"MNPQRSTUVW"[(i * 3) % 10]} ${1200 + ((i * 431 + seed * 17) % 8000)}`,
    model: MODELS[(i + seed) % MODELS.length],
    status: "available",
    driverId: null,
  }));
  vehicles[12] = { ...vehicles[12], status: "maintenance", note: "Brake service · due back tomorrow" };
  vehicles[13] = { ...vehicles[13], status: "maintenance", note: "Scheduled 40,000 km service" };

  let nextCrew = 0;
  const routes: Route[] = geo.routes.map((g, i) => {
    const status = STATUSES[i];
    const running = status === "active" || status === "delayed";
    // The last pending route has no driver yet.
    const unassigned = i === 11;
    const crew = unassigned ? null : nextCrew++;
    const startMin = status === "pending" ? 14 * 60 + i * 10 : 7 * 60 + 30 + (i % 5) * 15;
    const durationMin = Math.round(g.distanceKm * 2.6 + g.stops.length * 18);
    const progress = status === "completed" ? 1 : status === "pending" ? 0 : +(0.25 + rand() * 0.55).toFixed(2);
    const route: Route = {
      id: `RT-${workspaceId.toUpperCase()}-${301 + i}`,
      name: `${g.stops[0].area} – ${g.stops[g.stops.length - 1].area}`,
      status,
      driverId: crew === null ? null : drivers[crew].id,
      vehicleId: crew === null ? null : vehicles[crew].id,
      stops: g.stops.map((s, j) => ({
        id: `${i}-${j}`,
        customer: CUSTOMERS[(i * 5 + j + seed) % CUSTOMERS.length],
        area: s.area,
        lat: s.lat,
        lng: s.lng,
        eta: startMin + Math.round((durationMin * (j + 1)) / (g.stops.length + 0.5)),
      })),
      path: g.path as [number, number][],
      distanceKm: g.distanceKm,
      durationMin,
      startMin,
      progress,
      delayMin: status === "delayed" ? 18 + Math.round(rand() * 30) : 0,
    };
    if (running && crew !== null) {
      drivers[crew] = { ...drivers[crew], status: "on-route", vehicleId: vehicles[crew].id, routeId: route.id };
      vehicles[crew] = { ...vehicles[crew], status: "in-use", driverId: drivers[crew].id };
    } else if (status === "pending" && crew !== null) {
      drivers[crew] = { ...drivers[crew], vehicleId: vehicles[crew].id, routeId: route.id };
    }
    return route;
  });

  for (const [i, status] of [[13, "break"], [14, "break"], [15, "offline"], [16, "offline"], [17, "offline"]] as const) {
    drivers[i] = { ...drivers[i], status };
  }

  const reps: FieldRep[] = REP_NAMES.map((name, i) => {
    const area = geo.areas[(i * 4 + 2) % geo.areas.length];
    return { id: `REP-${i + 1}`, name, lat: area.lat + 0.006, lng: area.lng - 0.006, activity: `Visiting ${CUSTOMERS[(i * 3 + seed) % CUSTOMERS.length]}, ${area.name}`, visitsDone: 2 + i, visitsPlanned: 7 };
  });

  const driverName = (id: string | null) => drivers.find((d) => d.id === id)?.name ?? "Unassigned";
  const delayed = routes.filter((r) => r.status === "delayed");
  const done = routes.filter((r) => r.status === "completed");
  const active = routes.filter((r) => r.status === "active");
  const pending = routes.filter((r) => r.status === "pending");

  const activities: Activity[] = [
    { id: "a1", kind: "delay", title: "Delivery delayed", detail: `${delayed[0].stops.at(-1)!.customer} on ${delayed[0].id} is running ${delayed[0].delayMin} min late`, minutesAgo: 4 },
    { id: "a2", kind: "delivery", title: "Delivery completed", detail: `${active[0].stops[0].customer} signed for · delivered by ${driverName(active[0].driverId)}`, minutesAgo: 11 },
    { id: "a3", kind: "assignment", title: "Driver assigned to a route", detail: `${driverName(pending[0].driverId)} → ${pending[0].id}`, minutesAgo: 26 },
    { id: "a4", kind: "optimization", title: "Route optimization completed", detail: `${pending[1].id} re-sequenced, 6.4 km saved`, minutesAgo: 47 },
    { id: "a5", kind: "vehicle", title: "Vehicle status updated", detail: `${vehicles[12].reg} moved to maintenance`, minutesAgo: 72 },
    { id: "a6", kind: "route", title: "New route created", detail: `${pending[2].id} · ${pending[2].name}`, minutesAgo: 95 },
    { id: "a7", kind: "delivery", title: "Route completed", detail: `${done[0].id} finished by ${driverName(done[0].driverId)}`, minutesAgo: 128 },
    { id: "a8", kind: "delay", title: "Traffic delay detected", detail: `${delayed[1].id} held near ${delayed[1].stops[1].area}`, minutesAgo: 156 },
  ];

  const tasks: Task[] = [
    { id: "T-1", title: `Assign a driver to ${pending[2].id}`, detail: pending[2].name, priority: "high", due: "Before departure" },
    { id: "T-2", title: `Notify ${delayed[0].stops.at(-1)!.customer} about the delay`, detail: `New ETA needed for ${delayed[0].id}`, priority: "high", due: "Now" },
    { id: "T-3", title: "Verify 3 proof-of-delivery photos", detail: `From ${done[1].id}`, priority: "medium", due: "Today" },
    { id: "T-4", title: `Renew permit for ${vehicles[3].reg}`, detail: "Expires in 9 days", priority: "low", due: "This week" },
  ];

  const completedStops = routes.reduce((n, r) => n + r.stops.filter((_, j) => r.progress >= (j + 1) / r.stops.length).length, 0);
  const avg = (f: (r: Route) => number) => routes.reduce((n, r) => n + f(r), 0) / routes.length;
  const today: DayStat = {
    offset: 0,
    totalRoutes: routes.length,
    completed: done.length,
    pending: pending.length,
    delayed: delayed.length,
    deliveries: completedStops,
    onTimePct: +(100 - (delayed.length / (active.length + delayed.length + done.length)) * 45).toFixed(1),
    avgDurationMin: Math.round(avg((r) => r.durationMin)),
    avgDistanceKm: +avg((r) => r.distanceKm).toFixed(1),
    efficiencyPct: { blr: 89.4, hyd: 91.2, maa: 87.8 }[workspaceId],
    activeRoutes: active.length + delayed.length,
    activeDrivers: drivers.filter((d) => d.status === "on-route").length,
    totalDrivers: drivers.length,
    totalVehicles: vehicles.length,
  };

  return {
    workspaceId,
    depot: geo.depot,
    areas: geo.areas,
    routes,
    drivers,
    vehicles,
    reps,
    activities,
    tasks,
    history: buildHistory(rand, today, weekday),
  };
}
