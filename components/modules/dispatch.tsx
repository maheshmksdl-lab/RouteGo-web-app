"use client";

import { useState } from "react";
import { CircleCheck, Package, Route as RouteIcon, Truck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { input, Pick, primaryButton, TextLink } from "@/components/planning/ui";
import { RouteMap } from "@/components/planning/route-map";
import { dateText, IconStat, Panel, rowButton, Rows, StatGrid, Status } from "@/components/crud/kit";
import { Empty } from "@/components/shared/ui";
import { put, type Db, type Patch } from "@/hooks/use-db";
import { formatClock } from "@/lib/format";
import { dayFrom } from "@/lib/db/seed";
import type { Delivery } from "@/lib/db/types";
import { PLAN_META, routePath } from "@/lib/planning/metrics";
import type { PlanRoute } from "@/lib/planning/types";
import { byId, canDrive, isRunning, nameOf, Page, regOf, saved, screen, useConfirm } from "./common";
import { logged, newStopId, stopFor } from "./delivery-ops";

export function DispatchScreen() {
  return screen((db) => <Dispatch db={db} />);
}

/** Why a route cannot leave yet; empty when it can. */
function blocker(db: Db, r: PlanRoute) {
  const d = byId(db.data.drivers, r.driverId ?? "");
  const v = byId(db.data.vehicles, r.vehicleId ?? "");
  if (!r.stops.length) return "Add stops";
  if (!d) return "Assign a driver";
  if (!v) return "Assign a vehicle";
  if (!canDrive(d)) return `${d.name} is unavailable`;
  if (v.status !== "available") return `${v.reg} is unavailable`;
  if (db.data.routes.some((x) => x.id !== r.id && x.driverId === d.id && isRunning(x))) return `${d.name} is already on a route`;
  if (db.data.routes.some((x) => x.id !== r.id && x.vehicleId === v.id && isRunning(x))) return `${v.reg} is already on a route`;
  return "";
}

function Dispatch({ db }: { db: Db }) {
  const [date, setDate] = useState(dayFrom(0));
  const [picked, setPicked] = useState<string[]>([]);
  const [target, setTarget] = useState("");
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const today = date === dayFrom(0);
  const { ask, dialog } = useConfirm();

  const routes = db.data.routes.filter((r) => r.date === date && r.status !== "cancelled" && r.status !== "draft");
  const waiting = routes.filter((r) => r.status === "scheduled");
  const active = routes.filter((r) => r.status === "in-progress" || r.status === "delayed");
  const done = db.data.routes.filter((r) => r.status === "completed").sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
  const unassigned = db.data.deliveries.filter((d) => d.status === "pending" && !d.routeId && d.date === date);
  const chosen = unassigned.filter((d) => picked.includes(d.id));
  const booked = new Set(routes.filter((r) => r.status !== "completed").flatMap((r) => [r.driverId, r.vehicleId]));
  const drivers = db.data.drivers.filter((d) => canDrive(d) && !booked.has(d.id));
  const vehicles = db.data.vehicles.filter((v) => v.status === "available" && !booked.has(v.id));

  const update = (r: PlanRoute, patch: Partial<PlanRoute>, title: string, extra: Patch[] = []) => {
    db.commit([put("routes", { ...r, ...patch }), ...extra], { category: "Route", title: `${r.name}: ${title}`, detail: dateText(r.date), href: `/routes/${r.id}` });
    saved(title);
  };
  const assignDriver = (r: PlanRoute, driverId: string) => {
    const d = byId(db.data.drivers, driverId);
    const own = d && byId(db.data.vehicles, d.vehicleId);
    update(r, { driverId: driverId || null, vehicleId: r.vehicleId ?? (own?.status === "available" && !booked.has(own.id) ? own.id : null) }, driverId ? `${d!.name} assigned` : "Driver removed");
  };

  /** Puts the ticked deliveries on a route, creating it if asked. */
  const group = () => {
    if (!chosen.length) return void toast.error("Tick one or more deliveries first");
    let route = byId(db.data.routes, target);
    if (!route) {
      if (!name.trim()) return void toast.error("Name the new route, or choose an existing one");
      let n = 901;
      while (db.changes.routes && `RT-${db.workspaceId.toUpperCase()}-${n}` in db.changes.routes) n++;
      route = { id: `RT-${db.workspaceId.toUpperCase()}-${n}`, name: name.trim(), description: "Built in dispatch", date, start: db.ops.depot, end: db.ops.depot, startMin: db.settings.routeStartMin, returnMin: null, driverId: null, vehicleId: null, priority: "normal", status: "scheduled", stops: [] };
    }
    const r = route;
    const moved = chosen.map((d, i) => ({ d, stopId: newStopId(r, i) }));
    const stops = [...r.stops, ...moved.map(({ d, stopId }) => stopFor(d, stopId))];
    db.commit(
      [put("routes", { ...r, stops }), ...moved.map(({ d, stopId }) => put("deliveries", logged({ ...d, routeId: r.id, stopId, driverId: r.driverId ?? "", vehicleId: r.vehicleId ?? "", status: r.driverId ? "assigned" : "pending" }, `Added to ${r.name}`)))],
      { category: "Delivery", title: `${moved.length} deliveries added to ${r.name}`, detail: dateText(date), href: "/dispatch" },
    );
    saved(`${moved.length} added to ${r.name}`, r.driverId ? undefined : "Assign a driver to the route next.");
    setPicked([]);
    setName("");
    setTarget(r.id);
  };

  /** Assign loose deliveries straight to a driver, without a route. */
  const giveTo = (driverId: string) => {
    const d = byId(db.data.drivers, driverId);
    if (!d || !chosen.length) return void toast.error("Tick deliveries, then choose a driver");
    db.commit(chosen.map((x: Delivery) => put("deliveries", logged({ ...x, driverId, vehicleId: d.vehicleId, status: "assigned" }, `Assigned to ${d.name}`))), { category: "Delivery", title: `${chosen.length} deliveries assigned to ${d.name}`, detail: dateText(date), href: "/dispatch" });
    saved(`Assigned to ${d.name}`);
    setPicked([]);
  };

  const dispatch = (r: PlanRoute) => update(r, { status: "in-progress" }, "Dispatched");
  const mapRoutes = routes.map((r) => ({ id: r.id, label: r.name, color: PLAN_META[r.status].color, dash: PLAN_META[r.status].dash, path: routePath(r), start: r.start, end: r.end, stops: r.stops.map((s) => ({ lat: s.lat, lng: s.lng, label: s.name })) }));

  const card = (r: PlanRoute) => {
    const why = blocker(db, r);
    return (
      <li key={r.id} className="space-y-2 border-t border-line px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <button type="button" className="min-w-0 truncate text-left text-[13px] font-semibold text-ink hover:underline" aria-pressed={selected === r.id} onClick={() => setSelected(selected === r.id ? null : r.id)}>{r.name}</button>
          <Status value={r.status} />
        </div>
        <p className="text-[12px] text-ink-muted">{r.stops.length} stops · starts {formatClock(r.startMin)} · <TextLink href={`/routes/${r.id}`}>open</TextLink></p>
        <div className="grid gap-2 sm:grid-cols-2">
          <Pick label={`Driver for ${r.name}`} value={r.driverId ?? ""} onChange={(v) => assignDriver(r, v)} options={[{ value: "", label: "No driver" }, ...db.data.drivers.filter((d) => drivers.includes(d) || d.id === r.driverId).map((d) => ({ value: d.id, label: d.name }))]} />
          <Pick label={`Vehicle for ${r.name}`} value={r.vehicleId ?? ""} onChange={(v) => update(r, { vehicleId: v || null }, v ? "Vehicle assigned" : "Vehicle removed")} options={[{ value: "", label: "No vehicle" }, ...db.data.vehicles.filter((v) => vehicles.includes(v) || v.id === r.vehicleId).map((v) => ({ value: v.id, label: v.reg }))]} />
        </div>
        {r.status === "scheduled" ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] text-warning">{!today ? "Dispatch on the day" : why}</span>
            <button type="button" className={primaryButton} disabled={!today || Boolean(why)} onClick={() => dispatch(r)}>Dispatch</button>
          </div>
        ) : (
          <div className="flex justify-end gap-1">
            {r.status === "in-progress" && <button type="button" className={rowButton} onClick={() => update(r, { status: "delayed" }, "Marked delayed")}>Mark delayed</button>}
            {r.status === "delayed" && <button type="button" className={rowButton} onClick={() => update(r, { status: "in-progress" }, "Back on time")}>Back on time</button>}
            {(r.status === "in-progress" || r.status === "delayed") && <button type="button" className={rowButton} onClick={() => update(r, { status: "scheduled" }, "Recalled")}>Recall</button>}
            {(r.status === "in-progress" || r.status === "delayed") && <button type="button" className={rowButton} onClick={() => ask({ title: `Complete ${r.name}?`, description: "Every open stop and its delivery is marked done, without proof of delivery.", action: "Complete route", run: () => update(r, { status: "completed", stops: r.stops.map((s) => ({ ...s, status: "completed" as const })) }, "Completed") })}>Complete</button>}
          </div>
        )}
      </li>
    );
  };

  return (
    <Page title="Dispatch" subtitle="Group orders, assign people and send routes out." actions={<input type="date" aria-label="Dispatch date" className={`${input} w-44`} value={date} onChange={(e) => { setDate(e.target.value || dayFrom(0)); setPicked([]); setTarget(""); }} />}>
      <StatGrid>
        <IconStat icon={Package} label="Unassigned deliveries" value={unassigned.length} />
        <IconStat icon={UserRound} label="Available drivers" value={drivers.length} />
        <IconStat icon={Truck} label="Available vehicles" value={vehicles.length} />
        <IconStat icon={RouteIcon} label="Active dispatches" value={active.length} />
      </StatGrid>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel title="Unassigned deliveries" subtitle={`${chosen.length} selected`}>
          <div className="space-y-2 px-4 pb-3">
            <div className="flex flex-wrap gap-2">
              <Pick label="Route for selected deliveries" className="w-full sm:flex-1" value={target} onChange={setTarget} options={[{ value: "", label: "New route" }, ...routes.filter((r) => r.status !== "completed").map((r) => ({ value: r.id, label: r.name }))]} />
              {!target && <input aria-label="New route name" placeholder="New route name" className={`${input} sm:w-52`} value={name} onChange={(e) => setName(e.target.value)} />}
              <button type="button" className={primaryButton} onClick={group}>Group into route</button>
            </div>
            <Pick label="Assign selected to driver" value="" onChange={giveTo} options={[{ value: "", label: "Or assign selected straight to a driver…" }, ...db.data.drivers.filter(canDrive).map((d) => ({ value: d.id, label: d.name }))]} />
          </div>
          {unassigned.length ? (
            <ul className="max-h-96 overflow-y-auto border-t border-line scrollbar-thin">
              <li className="px-4 py-1.5">
                <label className="flex items-center gap-2 text-[12px] font-semibold text-ink-body"><input type="checkbox" className="size-4 accent-[var(--brand)]" checked={chosen.length === unassigned.length} onChange={(e) => setPicked(e.target.checked ? unassigned.map((d) => d.id) : [])} /> Select all</label>
              </li>
              {unassigned.map((d) => (
                <li key={d.id} className="border-t border-line-soft px-4 py-2">
                  <label className="flex cursor-pointer items-center gap-2.5">
                    <input type="checkbox" className="size-4 shrink-0 accent-[var(--brand)]" checked={picked.includes(d.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, d.id] : picked.filter((x) => x !== d.id))} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-semibold text-ink">{d.customerName}</span>
                      <span className="block truncate text-[12px] text-ink-muted">{d.id} · {formatClock(d.expectedMin)} · {d.address}</span>
                    </span>
                    <Status value={d.priority} />
                  </label>
                </li>
              ))}
            </ul>
          ) : <Empty>Every delivery for this day is assigned.</Empty>}
        </Panel>
        <Panel title="Dispatch map" subtitle="Routes for the day; purple dots are unassigned.">
          <RouteMap className="h-[470px]" routes={mapRoutes.length ? mapRoutes : [{ id: "depot", label: db.ops.depot.name, color: "#1a73e8", path: [], start: db.ops.depot, end: null, stops: [] }]} selectedId={selected} onSelect={setSelected} customers={unassigned.map((d) => ({ id: d.id, kind: "customer" as const, name: d.customerName, address: d.address, contact: "", lat: d.lat, lng: d.lng }))} onPickCustomer={(id) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id])} />
        </Panel>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title="Dispatch schedule" subtitle={`${waiting.length} waiting to leave`}>
          {waiting.length ? <ul>{waiting.map(card)}</ul> : <Empty>No routes waiting.</Empty>}
        </Panel>
        <Panel title="Active dispatches" subtitle={`${active.length} on the road`}>
          {active.length ? <ul>{active.map(card)}</ul> : <Empty>Nothing on the road for this day.</Empty>}
        </Panel>
        <Panel title="Available drivers"><Rows empty="No free drivers." max={6} rows={drivers.map((d) => ({ key: d.id, href: `/drivers/${d.id}`, title: d.name, detail: regOf(db, d.vehicleId) }))} /></Panel>
        <Panel title="Available vehicles"><Rows empty="No free vehicles." max={6} rows={vehicles.map((v) => ({ key: v.id, href: `/vehicles/${v.id}`, title: v.reg, detail: `${v.model} · ${v.maxLoadKg} kg` }))} /></Panel>
        <Panel title="Dispatch history" subtitle="Recently completed routes" className="lg:col-span-2">
          <Rows empty="No completed routes yet." max={6} rows={done.map((r) => ({ key: r.id, href: `/routes/${r.id}`, title: r.name, detail: `${dateText(r.date)} · ${nameOf(db.data.drivers, r.driverId)} · ${r.stops.length} stops`, end: <CircleCheck size={15} className="text-success" aria-label="Completed" /> }))} />
        </Panel>
      </div>
      {dialog}
    </Page>
  );
}
