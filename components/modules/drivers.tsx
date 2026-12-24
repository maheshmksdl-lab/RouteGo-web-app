"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck, CircleCheck, Clock, MessageSquare, Package, Pencil, Route as RouteIcon, Trash2, Waypoints } from "lucide-react";
import { toast } from "sonner";
import { button, Pick, primaryButton } from "@/components/planning/ui";
import { DataTable, type Column } from "@/components/crud/data-table";
import { RecordForm, type FieldDef, type Values } from "@/components/crud/record-form";
import { AddLink, BackLink, Bars, dateText, Facts, IconStat, NotFound, options, Panel, rowButton, Rows, StatGrid, Status, words } from "@/components/crud/kit";
import { Card } from "@/components/shared/ui";
import { drop, put, type Db, type Patch } from "@/hooks/use-db";
import { formatClock, formatDuration, formatKm } from "@/lib/format";
import { dayFrom } from "@/lib/db/seed";
import type { Availability, DriverRec } from "@/lib/db/types";
import { routeMetrics } from "@/lib/planning/metrics";
import { byId, canDrive, driverState, expiryState, isRunning, isUpcoming, Page, regOf, saved, screen, useConfirm } from "./common";

const AVAILABILITY: Availability[] = ["available", "break", "off-duty", "leave"];

/** Every figure comes from this driver's routes and deliveries. */
export function performanceOf(db: Db, driverId: string, from = "", to = "") {
  const inRange = (d: string) => (!from || d >= from) && (!to || d <= to);
  const routes = db.data.routes.filter((r) => r.driverId === driverId && inRange(r.date) && r.status !== "draft" && r.status !== "cancelled" && r.date <= dayFrom(0));
  const done = routes.filter((r) => r.status === "completed").map((r) => routeMetrics(r));
  const deliveries = db.data.deliveries.filter((d) => d.driverId === driverId && inRange(d.date));
  const delivered = deliveries.filter((d) => d.status === "delivered");
  const failed = deliveries.filter((d) => d.status === "failed").length;
  const rated = delivered.filter((d) => d.rating > 0);
  const onTime = delivered.filter((d) => d.completedMin !== null && d.completedMin <= d.expectedMin + 30).length;
  return {
    total: routes.length,
    completed: done.length,
    onTimePct: delivered.length ? Math.round((onTime / delivered.length) * 100) : null,
    distanceKm: done.reduce((n, m) => n + m.distanceKm, 0),
    avgMin: done.length ? Math.round(done.reduce((n, m) => n + m.totalMin, 0) / done.length) : 0,
    rating: rated.length ? +(rated.reduce((n, d) => n + d.rating, 0) / rated.length).toFixed(1) : null,
    feedback: rated.length,
    successPct: delivered.length + failed ? Math.round((delivered.length / (delivered.length + failed)) * 100) : null,
    delivered: delivered.length,
    failed,
  };
}
const pct = (n: number | null) => (n === null ? "—" : `${n}%`);

function useDeleteDriver(db: Db, after?: () => void) {
  const { ask, dialog } = useConfirm();
  const remove = (d: DriverRec) => {
    const running = db.data.routes.find((r) => r.driverId === d.id && isRunning(r));
    if (running) return void toast.error(`${d.name} is on an active trip`, { description: `Finish or reassign ${running.name} before deleting.` });
    const upcoming = db.data.routes.filter((r) => r.driverId === d.id && isUpcoming(r));
    ask({
      title: `Delete ${d.name}?`,
      description: `${upcoming.length} upcoming route(s) will be left without a driver. Their documents are removed.`,
      action: "Delete driver",
      run: () => {
        db.commit(
          [drop("drivers", d.id), ...upcoming.map((r) => put("routes", { ...r, driverId: null })), ...db.data.documents.filter((x) => x.ownerId === d.id).map((x) => drop("documents", x.id))],
          { category: "Driver", title: `Driver ${d.name} deleted`, detail: `${upcoming.length} route(s) need a driver.`, href: "/drivers" },
        );
        saved(`${d.name} deleted`);
        after?.();
      },
    });
  };
  return { remove, dialog };
}

/** Routes this change takes away from the driver. */
function freedRoutes(db: Db, d: DriverRec) {
  if (canDrive(d)) return [];
  return db.data.routes.filter((r) => r.driverId === d.id && isUpcoming(r) && (d.employment === "inactive" || r.date === dayFrom(0)));
}

function saveAvailability(db: Db, d: DriverRec, availability: Availability) {
  if (availability !== "available" && availability !== "break" && db.data.routes.some((r) => r.driverId === d.id && isRunning(r)))
    return void toast.error(`${d.name} is on an active trip`, { description: "Finish or reassign the trip first." });
  const next = { ...d, availability };
  const freed = freedRoutes(db, next);
  db.commit([put("drivers", next), ...freed.map((r) => put("routes", { ...r, driverId: null }))], { category: "Driver", title: `${d.name} is ${words(availability).toLowerCase()}`, detail: freed.length ? `Removed from ${freed.length} route(s) today.` : "Availability updated", href: `/drivers/${d.id}` });
  saved(`${d.name}: ${words(availability)}`, freed.length ? `Removed from ${freed.length} route(s) today.` : undefined);
}

function Avatar({ d, size = "size-7" }: { d: DriverRec; size?: string }) {
  return d.photo ? (
    // eslint-disable-next-line @next/next/no-img-element -- a local data URL, not a remote asset
    <img src={d.photo} alt="" className={`${size} shrink-0 rounded-full object-cover`} />
  ) : (
    <span aria-hidden className={`${size} inline-flex shrink-0 items-center justify-center rounded-full bg-brand-tint text-[11px] font-semibold text-brand-depth`}>{d.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
  );
}

export function DriverListScreen() {
  return screen((db) => <DriverList db={db} />);
}
function DriverList({ db }: { db: Db }) {
  const router = useRouter();
  const { remove, dialog } = useDeleteDriver(db);
  const columns: Column<DriverRec>[] = [
    { key: "name", label: "Driver", value: (d) => d.name, cell: (d) => <span className="inline-flex items-center gap-2"><Avatar d={d} />{d.name}</span> },
    { key: "emp", label: "Employee ID", value: (d) => d.employeeId },
    { key: "phone", label: "Phone", value: (d) => d.phone },
    { key: "vehicle", label: "Vehicle", value: (d) => regOf(db, d.vehicleId) },
    { key: "status", label: "Availability", value: (d) => words(driverState(db, d)), cell: (d) => <Status value={driverState(db, d)} /> },
    { key: "license", label: "Licence expiry", value: (d) => d.licenseExpiry, cell: (d) => <span className={expiryState(d.licenseExpiry, db.settings.expiryWarningDays) ? "font-semibold text-warning" : undefined}>{dateText(d.licenseExpiry)}</span> },
    { key: "rating", label: "Rating", value: (d) => d.rating },
    { key: "email", label: "Email", value: (d) => d.email, hidden: true },
    { key: "licenseNo", label: "Licence number", value: (d) => d.licenseNo, hidden: true },
  ];
  return (
    <Page title="Drivers" subtitle="Profiles, assignments and availability." actions={<AddLink href="/drivers/new">Add driver</AddLink>}>
      <DataTable
        name="drivers" rows={db.data.drivers} columns={columns} rowKey={(d) => d.id} onOpen={(d) => router.push(`/drivers/${d.id}`)}
        filters={[
          { key: "status", label: "Availability", options: options(["on-route", ...AVAILABILITY, "inactive"]), match: (d, s) => driverState(db, d) === s },
          { key: "employment", label: "Employment", options: options(["active", "inactive"]), match: (d, s) => d.employment === s },
          { key: "vehicle", label: "Vehicle", options: [{ value: "yes", label: "Has a vehicle" }, { value: "no", label: "No vehicle" }], match: (d, s) => Boolean(d.vehicleId) === (s === "yes") },
        ]}
        actions={(d) => (
          <>
            <button type="button" className={rowButton} aria-label={`Edit ${d.name}`} onClick={() => router.push(`/drivers/${d.id}/edit`)}><Pencil size={13} aria-hidden /> Edit</button>
            <button type="button" className={rowButton} aria-label={`Delete ${d.name}`} onClick={() => remove(d)}><Trash2 size={13} aria-hidden /> Delete</button>
          </>
        )}
      />
      {dialog}
    </Page>
  );
}

export function DriverFormScreen({ id }: { id?: string }) {
  return screen((db) => <DriverForm db={db} id={id} />);
}
function DriverForm({ db, id }: { db: Db; id?: string }) {
  const router = useRouter();
  const existing = id ? byId(db.data.drivers, id) : undefined;
  if (id && !existing) return <NotFound noun="Driver" href="/drivers" />;
  const running = existing && db.data.routes.some((r) => r.driverId === existing.id && isRunning(r));
  const unique = (key: "employeeId" | "email", label: string) => (v: unknown) => (db.data.drivers.some((d) => d.id !== id && d[key].toLowerCase() === String(v).trim().toLowerCase()) ? `Another driver has this ${label}` : undefined);
  const fields: FieldDef[] = [
    { key: "name", label: "Driver name", required: true, section: "Profile" },
    { key: "employeeId", label: "Employee ID", required: true, section: "Profile", validate: unique("employeeId", "ID") },
    { key: "phone", label: "Phone number", type: "tel", required: true, section: "Profile" },
    { key: "email", label: "Email", type: "email", required: true, section: "Profile", validate: unique("email", "email") },
    { key: "address", label: "Address", type: "textarea", wide: true, section: "Profile" },
    { key: "photo", label: "Profile photo", type: "photo", wide: true, section: "Profile" },
    { key: "licenseNo", label: "Licence number", required: true, section: "Licence and work" },
    { key: "licenseExpiry", label: "Licence expiry", type: "date", required: true, section: "Licence and work" },
    { key: "vehicleId", label: "Assigned vehicle", type: "select", section: "Licence and work", options: [{ value: "", label: "No vehicle" }, ...db.data.vehicles.map((v) => ({ value: v.id, label: v.status === "available" ? v.reg : `${v.reg} (${v.status})`, disabled: v.status !== "available" && v.id !== existing?.vehicleId }))] },
    { key: "employment", label: "Employment status", type: "select", required: true, options: options(["active", "inactive"]), section: "Licence and work", validate: (v) => (running && v === "inactive" ? "They are on an active trip" : undefined) },
    { key: "availability", label: "Availability", type: "select", required: true, options: options(AVAILABILITY), section: "Licence and work", validate: (v) => (running && (v === "off-duty" || v === "leave") ? "They are on an active trip" : undefined) },
    { key: "rating", label: "Performance rating (0–5)", type: "number", min: 0, max: 5, required: true, section: "Licence and work" },
  ];
  const initial: Values = existing ? { ...existing } : { name: "", employeeId: "", phone: "", email: "", address: "", photo: "", licenseNo: "", licenseExpiry: dayFrom(365), vehicleId: "", employment: "active", availability: "available", rating: 4 };
  const save = (values: Values) => {
    const driver = { ...(values as unknown as DriverRec), id: existing?.id ?? db.nextId("drivers", "DRV", db.data.drivers) };
    const freed = freedRoutes(db, driver);
    const patches: Patch[] = [put("drivers", driver), ...freed.map((r) => put("routes", { ...r, driverId: null }))];
    // One vehicle belongs to one driver.
    if (driver.vehicleId) patches.push(...db.data.drivers.filter((d) => d.id !== driver.id && d.vehicleId === driver.vehicleId).map((d) => put("drivers", { ...d, vehicleId: "" })));
    const licence = db.data.documents.find((d) => d.ownerId === driver.id && d.type === "Driving licence");
    patches.push(put("documents", { id: licence?.id ?? db.nextId("documents", "DOC", db.data.documents), ownerId: driver.id, type: "Driving licence", number: driver.licenseNo, expiry: driver.licenseExpiry, fileName: licence?.fileName ?? "" }));
    db.commit(patches, { category: "Driver", title: `Driver ${driver.name} ${existing ? "updated" : "added"}`, detail: freed.length ? `Removed from ${freed.length} upcoming route(s).` : words(driver.availability), href: `/drivers/${driver.id}` });
    saved(`${driver.name} saved`, freed.length ? `Removed from ${freed.length} upcoming route(s).` : undefined);
    router.push(`/drivers/${driver.id}`);
  };
  return (
    <Page title={existing ? `Edit ${existing.name}` : "Add driver"} subtitle="Profile, licence and assignment." actions={<BackLink href="/drivers">Drivers</BackLink>}>
      <RecordForm fields={fields} initial={initial} onSave={save} onCancel={() => router.back()} submit={existing ? "Save changes" : "Add driver"} />
    </Page>
  );
}

export function DriverProfileScreen({ id }: { id: string }) {
  return screen((db) => <DriverProfile db={db} id={id} />);
}
function DriverProfile({ db, id }: { db: Db; id: string }) {
  const router = useRouter();
  const { remove, dialog } = useDeleteDriver(db, () => router.push("/drivers"));
  const [routeId, setRouteId] = useState("");
  const d = byId(db.data.drivers, id);
  if (!d) return <>{dialog}<NotFound noun="Driver" href="/drivers" /></>;
  const p = performanceOf(db, d.id);
  const routes = db.data.routes.filter((r) => r.driverId === d.id).sort((a, b) => b.date.localeCompare(a.date));
  const assignable = db.data.routes.filter((r) => isUpcoming(r) && r.driverId !== d.id && (canDrive(d) || r.date > dayFrom(0))).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 40);
  const assign = () => {
    const r = byId(db.data.routes, routeId);
    if (!r) return;
    const vehicle = byId(db.data.vehicles, d.vehicleId);
    db.commit([put("routes", { ...r, driverId: d.id, vehicleId: r.vehicleId ?? (vehicle?.status === "available" ? vehicle.id : null) })], { category: "Route", title: `${r.name} assigned to ${d.name}`, detail: dateText(r.date), href: `/routes/${r.id}` });
    setRouteId("");
    saved("Route assigned");
  };
  const setVehicle = (vehicleId: string) => {
    db.commit(
      [put("drivers", { ...d, vehicleId }), ...db.data.drivers.filter((x) => x.id !== d.id && vehicleId && x.vehicleId === vehicleId).map((x) => put("drivers", { ...x, vehicleId: "" }))],
      { category: "Driver", title: vehicleId ? `${regOf(db, vehicleId)} assigned to ${d.name}` : `${d.name} has no vehicle`, detail: "Vehicle assignment", href: `/drivers/${d.id}` },
    );
    saved("Vehicle updated");
  };
  return (
    <Page
      title={<span className="inline-flex items-center gap-3"><Avatar d={d} size="size-10" />{d.name}</span>} subtitle={`${d.employeeId} · rated ${d.rating} of 5`}
      actions={<><BackLink href="/drivers">Drivers</BackLink><button type="button" className={button} onClick={() => remove(d)}>Delete</button><button type="button" className={primaryButton} onClick={() => router.push(`/drivers/${d.id}/edit`)}>Edit</button></>}
    >
      <StatGrid>
        <IconStat icon={RouteIcon} label="Total routes" value={p.total} />
        <IconStat icon={CircleCheck} label="Completed trips" value={p.completed} />
        <IconStat icon={Clock} label="On-time" value={pct(p.onTimePct)} />
        <IconStat icon={Package} label="Delivery success" value={pct(p.successPct)} />
      </StatGrid>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Profile" action={<Status value={driverState(db, d)} />}>
          <Facts items={[["Phone", d.phone], ["Email", d.email], ["Address", d.address], ["Licence", d.licenseNo], ["Licence expiry", dateText(d.licenseExpiry)], ["Employment", words(d.employment)]]} />
        </Panel>
        <Panel title="Assignment">
          <div className="space-y-3 px-4 pb-4 sm:px-5">
            <Pick label="Assigned vehicle" value={d.vehicleId} onChange={setVehicle} options={[{ value: "", label: "No vehicle" }, ...db.data.vehicles.map((v) => ({ value: v.id, label: v.status === "available" ? v.reg : `${v.reg} (${v.status})`, disabled: v.status !== "available" }))]} />
            <Pick label="Availability" value={d.availability} onChange={(v) => saveAvailability(db, d, v as Availability)} options={options(AVAILABILITY)} />
            <div className="flex gap-2">
              <Pick label="Route to assign" className="flex-1" value={routeId} onChange={setRouteId} options={[{ value: "", label: canDrive(d) ? "Choose a route to assign" : "Choose a later route" }, ...assignable.map((r) => ({ value: r.id, label: `${dateText(r.date)} · ${r.name}` }))]} />
              <button type="button" className={primaryButton} disabled={!routeId || d.employment === "inactive"} onClick={assign}>Assign</button>
            </div>
          </div>
        </Panel>
        <Panel title="Route history" subtitle={`${routes.length} routes`}>
          <Rows empty="No routes yet." rows={routes.map((r) => ({ key: r.id, href: `/routes/${r.id}`, title: r.name, detail: `${dateText(r.date)} · ${r.stops.length} stops`, end: <Status value={r.status} /> }))} />
        </Panel>
        <Panel title="Activity" subtitle="Deliveries, newest first">
          <Rows empty="No activity yet." rows={db.data.deliveries.filter((x) => x.driverId === d.id && x.date <= dayFrom(0)).sort((a, b) => b.date.localeCompare(a.date)).map((x) => ({ key: x.id, href: `/deliveries/${x.id}`, title: x.customerName, detail: `${dateText(x.date)} · ${x.completedMin !== null ? formatClock(x.completedMin) : `due ${formatClock(x.expectedMin)}`}`, end: <Status value={x.status} /> }))} />
        </Panel>
        <Panel title="Documents and licence">
          <Rows empty="No documents." rows={db.data.documents.filter((x) => x.ownerId === d.id).map((x) => ({ key: x.id, href: "/vehicles/documents", title: x.type, detail: x.number, end: `Expires ${dateText(x.expiry)}` }))} />
        </Panel>
      </div>
      {dialog}
    </Page>
  );
}

export function DriverPerformanceScreen() {
  return screen((db) => <Performance db={db} />);
}
function Performance({ db }: { db: Db }) {
  const router = useRouter();
  const [days, setDays] = useState("30");
  const from = days ? dayFrom(-Number(days)) : "";
  const rows = db.data.drivers.map((d) => ({ d, p: performanceOf(db, d.id, from, dayFrom(0)) }));
  type Row = (typeof rows)[number];
  const sum = (f: (r: Row) => number) => rows.reduce((n, r) => n + f(r), 0);
  const delivered = sum((r) => r.p.delivered), failed = sum((r) => r.p.failed);
  const onTime = rows.filter((r) => r.p.onTimePct !== null);
  const columns: Column<Row>[] = [
    { key: "name", label: "Driver", value: (r) => r.d.name },
    { key: "total", label: "Routes", value: (r) => r.p.total },
    { key: "done", label: "Completed", value: (r) => r.p.completed },
    { key: "ontime", label: "On-time", value: (r) => r.p.onTimePct ?? -1, cell: (r) => pct(r.p.onTimePct) },
    { key: "km", label: "Distance", value: (r) => +r.p.distanceKm.toFixed(1), cell: (r) => formatKm(r.p.distanceKm) },
    { key: "avg", label: "Avg. completion", value: (r) => r.p.avgMin, cell: (r) => (r.p.avgMin ? formatDuration(r.p.avgMin) : "—") },
    { key: "feedback", label: "Feedback", value: (r) => r.p.rating ?? -1, cell: (r) => (r.p.rating ? `${r.p.rating}/5 (${r.p.feedback})` : "—") },
    { key: "success", label: "Delivery success", value: (r) => r.p.successPct ?? -1, cell: (r) => pct(r.p.successPct) },
  ];
  return (
    <Page title="Driver performance" subtitle="Calculated from routes and deliveries." actions={<><BackLink href="/drivers">Drivers</BackLink><Pick label="Period" className="w-40" value={days} onChange={setDays} options={[{ value: "7", label: "Last 7 days" }, { value: "30", label: "Last 30 days" }, { value: "", label: "All time" }]} /></>}>
      <StatGrid>
        <IconStat icon={RouteIcon} label="Total routes" value={sum((r) => r.p.total)} />
        <IconStat icon={CircleCheck} label="Completed routes" value={sum((r) => r.p.completed)} />
        <IconStat icon={Clock} label="On-time performance" value={onTime.length ? `${Math.round(onTime.reduce((n, r) => n + r.p.onTimePct!, 0) / onTime.length)}%` : "—"} />
        <IconStat icon={Waypoints} label="Total distance" value={formatKm(sum((r) => r.p.distanceKm))} />
        <IconStat icon={CalendarCheck} label="Avg. completion time" value={formatDuration(Math.round(sum((r) => r.p.avgMin * r.p.completed) / Math.max(1, sum((r) => r.p.completed))))} />
        <IconStat icon={MessageSquare} label="Customer ratings" value={sum((r) => r.p.feedback)} />
        <IconStat icon={Package} label="Delivery success" value={delivered + failed ? `${Math.round((delivered / (delivered + failed)) * 100)}%` : "—"} />
      </StatGrid>
      <Bars title="Completed routes by driver" data={rows.map((r) => ({ name: r.d.name.split(" ")[0], value: r.p.completed }))} />
      <DataTable name="driver performance rows" rows={rows} columns={columns} rowKey={(r) => r.d.id} initialSort={{ key: "done", dir: -1 }} onOpen={(r) => router.push(`/drivers/${r.d.id}`)} />
    </Page>
  );
}

export function DriverAvailabilityScreen() {
  return screen((db) => <AvailabilityBoard db={db} />);
}
function AvailabilityBoard({ db }: { db: Db }) {
  const router = useRouter();
  const days = Array.from({ length: 7 }, (_, i) => dayFrom(i));
  return (
    <Page title="Driver availability" subtitle="Today's status and routes booked for the week." actions={<BackLink href="/drivers">Drivers</BackLink>}>
      <StatGrid>
        {["on-route", "available", "break", "off-duty"].map((s) => (
          <IconStat key={s} icon={CircleCheck} label={words(s)} value={db.data.drivers.filter((d) => driverState(db, d) === s).length} />
        ))}
      </StatGrid>
      <Card label="Weekly availability" className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[760px] text-left text-[12.5px]">
          <thead className="border-b border-line text-[11.5px] text-ink-muted">
            <tr>
              <th className="px-3 py-2 font-semibold">Driver</th>
              <th className="px-3 py-2 font-semibold">Availability today</th>
              {days.map((d) => <th key={d} className="px-2 py-2 text-center font-semibold">{new Date(`${d}T00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric" })}</th>)}
            </tr>
          </thead>
          <tbody>
            {db.data.drivers.filter((d) => d.employment === "active").map((d) => (
              <tr key={d.id} className="border-b border-line-soft last:border-0">
                <td className="px-3 py-2 font-semibold whitespace-nowrap text-ink"><button type="button" className="hover:underline" onClick={() => router.push(`/drivers/${d.id}`)}>{d.name}</button></td>
                <td className="px-3 py-1.5"><Pick label={`Availability of ${d.name}`} className="w-36" value={d.availability} onChange={(v) => saveAvailability(db, d, v as Availability)} options={options(AVAILABILITY)} /></td>
                {days.map((day) => {
                  const n = db.data.routes.filter((r) => r.driverId === d.id && r.date === day && r.status !== "cancelled").length;
                  return <td key={day} className="px-2 py-2 text-center">{n ? <span className="inline-block min-w-6 rounded bg-brand-10 px-1.5 font-semibold text-brand-depth">{n}</span> : <span className="text-ink-muted">–</span>}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </Page>
  );
}
