/** Lays driver, vehicle and customer edits over the fetched operations. */
import type { Customer } from "@/lib/planning/types";
import type { Driver, Operations, Vehicle } from "@/lib/types";
import type { Changes, DriverRec, VehicleRec } from "./types";

export function applyFleet(ops: Operations, changes: Changes): Operations {
  const dc = changes.drivers ?? {};
  const vc = changes.vehicles ?? {};
  if (!Object.keys(dc).length && !Object.keys(vc).length) return ops;

  const driver = (rec: DriverRec, base?: Driver): Driver => {
    const off = rec.employment === "inactive" || rec.availability === "off-duty" || rec.availability === "leave";
    return { id: rec.id, name: rec.name, routeId: base?.routeId ?? null, vehicleId: rec.vehicleId || null, status: off ? "offline" : base?.status === "on-route" ? "on-route" : rec.availability === "break" ? "break" : "available" };
  };
  const vehicle = (rec: VehicleRec, base?: Vehicle): Vehicle => ({
    id: rec.id, reg: rec.reg, model: rec.model, capacityKg: rec.maxLoadKg, driverId: base?.driverId ?? null,
    status: rec.status === "available" ? (base?.status === "in-use" ? "in-use" : "available") : "maintenance",
    note: rec.status === "inactive" ? "Marked inactive" : rec.status === "maintenance" ? (base?.note ?? "In the workshop") : undefined,
  });
  const lay = <T extends { id: string }, R>(list: T[], c: Record<string, R | null>, make: (r: R, base?: T) => T) => {
    const ids = new Set(list.map((x) => x.id));
    return [
      ...list.flatMap((x) => (x.id in c ? (c[x.id] ? [make(c[x.id]!, x)] : []) : [x])),
      ...Object.entries(c).flatMap(([id, r]) => (r && !ids.has(id) ? [make(r)] : [])),
    ];
  };
  const drivers = lay(ops.drivers, dc, driver);
  // A driver's record is the single source of who has which vehicle.
  const vehicles = lay(ops.vehicles, vc, vehicle).map((v) => (Object.keys(dc).length ? { ...v, driverId: drivers.find((d) => d.vehicleId === v.id)?.id ?? null } : v));
  const history = [{ ...ops.history[0], totalDrivers: drivers.length, totalVehicles: vehicles.length, activeDrivers: drivers.filter((d) => d.status === "on-route").length }, ...ops.history.slice(1)];
  return { ...ops, drivers, vehicles, history };
}

/** The planner's customer and location search, including records added elsewhere. */
export function plannerPlaces(seeded: Customer[], changes: Changes): Customer[] {
  const cc = changes.customers ?? {};
  const lc = changes.locations ?? {};
  const own: Customer[] = [
    ...Object.values(cc).flatMap((c) => (c ? [{ id: c.id, kind: "customer" as const, name: c.name, address: c.address, contact: c.phone, lat: c.lat, lng: c.lng }] : [])),
    ...Object.values(lc).flatMap((l) => (l ? [{ id: l.id, kind: "area" as const, name: l.name, address: l.address, contact: "", lat: l.lat, lng: l.lng }] : [])),
  ];
  return [...own, ...seeded.filter((c) => !(c.id in cc) && !(c.id in lc))];
}
