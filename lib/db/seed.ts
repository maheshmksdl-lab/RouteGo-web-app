/** Demo records derived from the seeded operations, so every module agrees. */
import { isoDate } from "@/lib/format";
import { capacityKg, legKm, routeMetrics } from "@/lib/planning/metrics";
import { seedCustomers, seedRoutes, seedTemplates } from "@/lib/planning/seed";
import type { PlanRoute } from "@/lib/planning/types";
import type { Operations } from "@/lib/types";
import { DEFAULT_SETTINGS } from "./settings";
import type { Collections, CustomerRec, Delivery, Name, Territory } from "./types";

export const dayFrom = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return isoDate(d);
};
const PEOPLE = ["Ravi Menon", "Asha Kulkarni", "Deepak Jain", "Shalini Rao", "Nitin Bose", "Farah Siddiqui", "George Mathew", "Kiran Shah"];
const pick = <T,>(list: T[], i: number) => list[i % list.length];
const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, ".");

export type Seed = { [K in Name]: Collections[K][] };

/** A delivery for every delivery or pickup stop; status follows the route. */
export function deliveriesFrom(routes: PlanRoute[], pickup: string): Delivery[] {
  const today = dayFrom(0);
  return routes.flatMap((r) => {
    if (r.status === "draft") return [];
    const arrivals = routeMetrics(r).arrivals;
    return r.stops.flatMap((s, i) => {
      if (s.type !== "delivery" && s.type !== "pickup") return [];
      const n = [...s.id].reduce((a, c) => a + c.charCodeAt(0), 0);
      const past = r.date < today;
      const failed = past && n % 11 === 0;
      const done = past || s.status === "completed";
      return [{
        id: `DLV-${s.id.startsWith("RT-") ? s.id.slice(3) : `${r.id.slice(3)}-${s.id}`}`, customerId: "", customerName: s.customer || s.name, pickup, address: s.address, lat: s.lat, lng: s.lng,
        driverId: r.driverId ?? "", vehicleId: r.vehicleId ?? "", routeId: r.id, stopId: s.id, date: r.date, expectedMin: arrivals[i], priority: s.priority,
        status: failed ? ("failed" as const) : done ? ("delivered" as const) : ("assigned" as const),
        completedMin: done ? arrivals[i] + ((n * 7) % 47) - 9 : null, recipient: done && !failed ? pick(PEOPLE, n) : "", signature: "", photo: "", notes: "",
        failureReason: failed ? pick(["Customer unavailable", "Incorrect address", "Damaged goods"], n) : "",
        exceptionType: failed ? pick(["Customer unavailable", "Incorrect address", "Damaged delivery"], n) : "", exceptionNote: "", exceptionOpen: failed && r.date >= dayFrom(-3),
        rating: done && !failed ? 3 + (n % 3) : 0, history: [],
      }];
    });
  });
}

export function buildSeed(ops: Operations): Seed {
  const depot = ops.depot;
  const stopCustomers = seedCustomers(ops);
  const routes = seedRoutes(ops, stopCustomers);
  const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => legKm(a, b);

  // Four territories by compass sector around the depot's service area.
  const mid = { lat: ops.areas.reduce((n, a) => n + a.lat, 0) / ops.areas.length, lng: ops.areas.reduce((n, a) => n + a.lng, 0) / ops.areas.length };
  const sectors = ["North", "East", "South", "West"];
  const sector = (p: { lat: number; lng: number }) => {
    const y = p.lat - mid.lat, x = p.lng - mid.lng;
    return Math.abs(y) >= Math.abs(x) ? (y >= 0 ? 0 : 2) : x >= 0 ? 1 : 3;
  };
  const reps = [...ops.reps.map((r) => ({ name: r.name, lat: r.lat, lng: r.lng })), { name: "Ritu Agarwal", lat: mid.lat + 0.02, lng: mid.lng }, { name: "Joseph D'Souza", lat: mid.lat - 0.02, lng: mid.lng }]
    .map((r, i) => ({ id: `REP-${i + 1}`, name: r.name, lat: r.lat, lng: r.lng, phone: `+91 99000 ${10200 + i * 37}`, email: `${slug(r.name)}@example.com`, status: "active" as const }));
  const territories: Territory[] = sectors.map((name, i) => {
    const areas = ops.areas.filter((a) => sector(a) === i);
    const centre = areas.length ? { lat: areas.reduce((n, a) => n + a.lat, 0) / areas.length, lng: areas.reduce((n, a) => n + a.lng, 0) / areas.length } : mid;
    return { id: `TER-${i + 1}`, name: `${name} zone`, ...centre, radiusKm: +Math.max(3, ...areas.map((a) => km(a, centre) / 1.35)).toFixed(1), driverIds: ops.drivers.filter((_, j) => j % 4 === i).map((d) => d.id), repIds: reps.filter((_, j) => j % 4 === i).map((r) => r.id), notes: areas.map((a) => a.name).join(", ") };
  });

  const customers: CustomerRec[] = stopCustomers.filter((c) => c.kind === "customer").map((c, i) => ({
    id: c.id, name: c.name, company: `${c.name} ${pick(["Pvt Ltd", "& Co", "Enterprises", "LLP"], i)}`, contactPerson: pick(PEOPLE, i), phone: c.contact, email: `${slug(c.name)}@example.com`,
    address: c.address, lat: c.lat, lng: c.lng, category: pick(["Retail", "Pharmacy", "Grocery", "Electronics", "Services"], i), type: pick(["Regular", "Regular", "Key account", "Prospect"], i),
    territoryId: `TER-${sector(c) + 1}`, priority: pick(["normal", "normal", "high", "low"] as const, i), notes: "",
  }));
  const locations = [
    { id: "LOC-DEPOT", name: depot.name, address: depot.name, lat: depot.lat, lng: depot.lng, category: "Depot", customerId: "", notes: "Start point for demo routes" },
    ...ops.areas.map((a, i) => ({ id: `LOC-${i + 1}`, name: a.name, address: `${a.name}, city centre point`, lat: a.lat, lng: a.lng, category: "Area", customerId: "", notes: "" })),
    ...customers.map((c, i) => ({ id: `LOC-${101 + i}`, name: `${c.name} site`, address: c.address, lat: c.lat, lng: c.lng, category: "Customer site", customerId: c.id, notes: "" })),
  ];

  const vehicles = ops.vehicles.map((v, i) => {
    const two = v.model.split(" ");
    return { id: v.id, name: `Van ${String(i + 1).padStart(2, "0")}`, reg: v.reg, type: v.model.includes("Eicher") ? "Truck" : v.model.includes("EV") ? "Electric van" : "Mini truck", make: two.slice(0, v.model.startsWith("Ashok") ? 2 : 1).join(" "), model: v.model, year: 2020 + (i % 6), fuel: v.model.includes("EV") ? "Electric" : pick(["Diesel", "Diesel", "CNG"], i), capacityM3: Math.round(capacityKg(v.model) / 200), maxLoadKg: capacityKg(v.model), status: v.status === "maintenance" ? ("maintenance" as const) : ("available" as const), lastService: dayFrom(-20 - ((i * 11) % 70)), nextService: dayFrom(i % 5 === 0 ? 4 : 25 + ((i * 13) % 60)), insuranceExpiry: dayFrom(i === 3 ? 9 : 90 + i * 17), registrationExpiry: dayFrom(200 + i * 41) };
  });
  const drivers = ops.drivers.map((d, i) => ({
    id: d.id, name: d.name, photo: "", employeeId: `EMP-${2001 + i}`, phone: `+91 98860 ${20100 + i * 113}`, email: `${slug(d.name)}@example.com`, address: `${pick(ops.areas, i * 3).name}`,
    licenseNo: `DL-${String(10000000 + i * 733911).slice(0, 8)}`, licenseExpiry: dayFrom(i === 4 ? 12 : 120 + i * 29), vehicleId: d.vehicleId ?? "",
    employment: "active" as const, availability: d.status === "break" ? ("break" as const) : d.status === "offline" ? ("off-duty" as const) : ("available" as const), rating: +(3.8 + ((i * 7) % 12) / 10).toFixed(1),
  }));
  const maintenance = vehicles.flatMap((v, i) => [
    { id: `MNT-${301 + i}`, vehicleId: v.id, type: pick(["Periodic service", "Tyre replacement", "Brake service", "Battery check"], i), date: v.lastService, status: "completed" as const, cost: 1800 + ((i * 677) % 5200), vendor: "Demo service centre", notes: "" },
    ...(v.status === "maintenance" ? [{ id: `MNT-${401 + i}`, vehicleId: v.id, type: "Brake service", date: dayFrom(0), status: "in-progress" as const, cost: 4200, vendor: "Demo service centre", notes: "Due back tomorrow" }] : i % 5 === 0 ? [{ id: `MNT-${401 + i}`, vehicleId: v.id, type: "Periodic service", date: v.nextService, status: "scheduled" as const, cost: 2500, vendor: "Demo service centre", notes: "" }] : []),
  ]);
  const documents = [
    ...vehicles.flatMap((v, i) => [{ id: `DOC-${1000 + i * 2}`, ownerId: v.id, type: "Insurance", number: `POL-${44000 + i}`, expiry: v.insuranceExpiry, fileName: "insurance.pdf" }, { id: `DOC-${1001 + i * 2}`, ownerId: v.id, type: "Registration certificate", number: v.reg, expiry: v.registrationExpiry, fileName: "rc.pdf" }]),
    ...drivers.map((d, i) => ({ id: `DOC-${2000 + i}`, ownerId: d.id, type: "Driving licence", number: d.licenseNo, expiry: d.licenseExpiry, fileName: "licence.jpg" })),
  ];

  const objectives = ["Collect the next order", "Review stock levels", "Resolve a billing query", "Introduce new products", "Renew the service contract"];
  const visits = [];
  for (let offset = -14, n = 0; offset <= 10; offset++) {
    if (new Date(`${dayFrom(offset)}T00:00`).getDay() === 0) continue;
    for (let k = 0; k < 3; k++, n++) {
      const c = pick(customers, n * 7 + k);
      const status = offset < 0 ? (n % 9 === 0 ? ("cancelled" as const) : ("completed" as const)) : ("scheduled" as const);
      visits.push({ id: `VIS-${date4(offset)}${k + 1}`, customerId: c.id, repId: pick(reps, n).id, date: dayFrom(offset), startMin: 600 + k * 120, priority: c.priority, objective: pick(objectives, n), status, notes: status === "completed" ? "Met the contact; follow-up agreed." : "", feedback: status === "completed" && n % 3 === 0 ? "Happy with delivery timing" : "", rating: status === "completed" ? 3 + (n % 3) : 0 });
    }
  }
  const fieldActivities = visits.filter((v) => v.status === "completed").map((v, i) => ({ id: `ACT-${v.id.slice(4)}`, type: pick(["Customer meeting", "Site visit", "Sales activity", "Follow-up"], i), customerId: v.customerId, repId: v.repId, date: v.date, summary: `${v.objective}. ${v.notes}` }));
  const tasks = [
    ...ops.tasks.map((t, i) => ({ id: t.id, title: t.title, description: t.detail, assignee: pick(["Operations desk", "Alex Morgan"], i), priority: t.priority === "medium" ? ("normal" as const) : t.priority, due: dayFrom(t.priority === "low" ? 6 : 0), status: "todo" as const, notes: "", attachments: [], customerId: "" })),
    ...["Confirm tomorrow's loading slots", "Follow up on a pending quote", "Collect signed delivery note", "Update customer address"].map((title, i) => ({ id: `T-${11 + i}`, title, description: "", assignee: pick(reps, i).name, priority: pick(["normal", "high", "low"] as const, i), due: dayFrom(i - 1), status: pick(["todo", "in-progress", "done"] as const, i), notes: "", attachments: [], customerId: pick(customers, i * 3).id })),
  ];

  const roles = [
    { id: "ROLE-ADMIN", name: "Administrator", description: "Everything, including settings", permissions: ["View", "Create", "Edit", "Delete", "Dispatch", "Manage users", "Manage settings"] },
    { id: "ROLE-DISPATCH", name: "Dispatcher", description: "Plans and dispatches work", permissions: ["View", "Create", "Edit", "Dispatch"] },
    { id: "ROLE-FIELD", name: "Field representative", description: "Visits and customer notes", permissions: ["View", "Create", "Edit"] },
    { id: "ROLE-VIEW", name: "Viewer", description: "Read only", permissions: ["View"] },
  ];
  const users = [
    { id: "USR-1", name: "Alex Morgan", email: "alex.morgan@example.com", roleId: "ROLE-ADMIN", status: "active" as const },
    { id: "USR-2", name: "Priya Nair", email: "priya.nair@example.com", roleId: "ROLE-DISPATCH", status: "active" as const },
    { id: "USR-3", name: reps[0].name, email: reps[0].email, roleId: "ROLE-FIELD", status: "active" as const },
    { id: "USR-4", name: "Audit Guest", email: "audit@example.com", roleId: "ROLE-VIEW", status: "invited" as const },
  ];

  const deliveries = deliveriesFrom(routes, depot.name).map((d) => ({ ...d, customerId: customers.find((c) => c.name === d.customerName && km(c, d) < 1)?.id ?? customers.find((c) => c.name === d.customerName)?.id ?? "" }));

  // Orders waiting for dispatch.
  for (let i = 0; i < 8; i++) {
    const c = pick(customers, i * 5 + 2);
    deliveries.push({ id: `DLV-U${date4(0)}${i + 1}`, customerId: c.id, customerName: c.name, pickup: depot.name, address: c.address, lat: c.lat, lng: c.lng, driverId: "", vehicleId: "", routeId: "", stopId: "", date: dayFrom(i < 6 ? 0 : 1), expectedMin: 720 + i * 40, priority: pick(["normal", "high", "normal", "urgent"] as const, i), status: "pending", completedMin: null, recipient: "", signature: "", photo: "", notes: "", failureReason: "", exceptionType: "", exceptionNote: "", exceptionOpen: false, rating: 0, history: [] });
  }

  return {
    routes, templates: seedTemplates(routes), vehicles, drivers, reps, customers, locations, territories, visits, fieldActivities, tasks, maintenance, documents, deliveries,
    users, roles, integrations: [], logs: [], events: [], settings: [DEFAULT_SETTINGS], read: [],
  };
}

/** Month and day of a relative date, used in ids so they stay stable across days. */
function date4(offset: number) {
  const d = dayFrom(offset);
  return d.slice(5, 7) + d.slice(8);
}
