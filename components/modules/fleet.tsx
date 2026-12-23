"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Ban, CircleCheck, Gauge, Pencil, Route as RouteIcon, Trash2, Truck, Wrench } from "lucide-react";
import { toast } from "sonner";
import { button, Modal, Pick, primaryButton, TextLink } from "@/components/planning/ui";
import { DataTable, type Column } from "@/components/crud/data-table";
import { RecordForm, type FieldDef, type Values } from "@/components/crud/record-form";
import { AddLink, BackLink, Bars, dateText, Donut, Facts, IconStat, NotFound, options, Panel, rowButton, Rows, StatGrid, Status, words } from "@/components/crud/kit";
import { drop, put, type Db, type Patch } from "@/hooks/use-db";
import { dayFrom } from "@/lib/db/seed";
import { formatKm, formatMoney } from "@/lib/format";
import type { Doc, Maintenance, VehicleRec } from "@/lib/db/types";
import { routeMetrics } from "@/lib/planning/metrics";
import { byId, expiryState, FormModal, isRunning, isUpcoming, nameOf, Page, saved, screen, useConfirm, vehicleState } from "./common";

const driverOf = (db: Db, vehicleId: string) => db.data.drivers.find((d) => d.vehicleId === vehicleId);
const vehicleName = (v: VehicleRec) => `${v.name} · ${v.reg}`;

/** Service, insurance and registration dates that are due or overdue. */
export function vehicleAlerts(db: Db) {
  const warn = db.settings.expiryWarningDays;
  return db.data.vehicles.filter((v) => v.status !== "inactive").flatMap((v) =>
    ([["Service due", v.nextService], ["Insurance expires", v.insuranceExpiry], ["Registration expires", v.registrationExpiry]] as const).flatMap(([what, date]) => {
      const state = expiryState(date, warn);
      return state ? [{ key: `${v.id}-${what}`, vehicle: v, what, date, state }] : [];
    }),
  );
}

export function FleetDashboardScreen() {
  return screen((db) => {
    const list = db.data.vehicles.map((v) => ({ v, state: vehicleState(db, v) }));
    const count = (s: string) => list.filter((x) => x.state === s).length;
    const inService = count("available") + count("on-route");
    const usable = list.length - count("inactive");
    const alerts = vehicleAlerts(db);
    const week = db.data.routes.filter((r) => r.date > dayFrom(-7) && r.date <= dayFrom(0) && r.status !== "draft" && r.status !== "cancelled");
    return (
      <Page title="Fleet Dashboard" subtitle="Vehicle availability, utilisation and upkeep." actions={<AddLink href="/vehicles/new">Add vehicle</AddLink>}>
        <StatGrid>
          <IconStat icon={Truck} label="Total vehicles" value={list.length} href="/vehicles" />
          <IconStat icon={CircleCheck} label="Active (in service)" value={inService} />
          <IconStat icon={CircleCheck} label="Available" value={count("available")} />
          <IconStat icon={RouteIcon} label="On route" value={count("on-route")} />
          <IconStat icon={Wrench} label="Under maintenance" value={count("maintenance")} href="/vehicles/maintenance" />
          <IconStat icon={Ban} label="Inactive" value={count("inactive")} />
          <IconStat icon={Gauge} label="Utilisation now" value={`${usable ? Math.round((count("on-route") / usable) * 100) : 0}%`} hint="On route / not inactive" />
          <IconStat icon={AlertTriangle} label="Maintenance alerts" value={alerts.length} hint={`Due within ${db.settings.expiryWarningDays} days`} />
        </StatGrid>
        <div className="grid gap-4 lg:grid-cols-3">
          <Donut title="Vehicle status" data={[["Available", "available"], ["On route", "on-route"], ["Maintenance", "maintenance"], ["Inactive", "inactive"]].map(([name, s]) => ({ name, value: count(s) }))} />
          <div className="lg:col-span-2">
            <Bars title="Routes per vehicle, last 7 days" data={list.map(({ v }) => ({ name: v.name.replace("Van ", "V"), value: week.filter((r) => r.vehicleId === v.id).length }))} />
          </div>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Maintenance alerts">
            <Rows empty="Nothing due." rows={alerts.map((a) => ({ key: a.key, href: `/vehicles/${a.vehicle.id}`, title: vehicleName(a.vehicle), detail: `${a.what} ${dateText(a.date)}`, end: <Status value={a.state} label={a.state === "overdue" ? "Overdue" : "Due soon"} /> }))} />
          </Panel>
          <Panel title="Current status">
            <Rows empty="No vehicles." rows={list.map(({ v, state }) => ({ key: v.id, href: `/vehicles/${v.id}`, title: vehicleName(v), detail: driverOf(db, v.id)?.name ?? "No driver", end: <Status value={state} /> }))} />
          </Panel>
        </div>
      </Page>
    );
  });
}

/** Deleting frees the driver and future routes; an active trip blocks it. */
function useDeleteVehicle(db: Db, after?: () => void) {
  const { ask, dialog } = useConfirm();
  const remove = (v: VehicleRec) => {
    const running = db.data.routes.filter((r) => r.vehicleId === v.id && isRunning(r));
    if (running.length) return void toast.error(`${v.reg} is on an active trip`, { description: `Finish or reassign ${running[0].name} before deleting it.` });
    const upcoming = db.data.routes.filter((r) => r.vehicleId === v.id && isUpcoming(r));
    const driver = driverOf(db, v.id);
    ask({
      title: `Delete ${v.reg}?`,
      description: `${upcoming.length} upcoming route(s) will be left without a vehicle${driver ? ` and ${driver.name} will be unassigned` : ""}. Its maintenance records and documents are removed.`,
      action: "Delete vehicle",
      run: () => {
        db.commit(
          [
            drop("vehicles", v.id),
            ...upcoming.map((r) => put("routes", { ...r, vehicleId: null })),
            ...(driver ? [put("drivers", { ...driver, vehicleId: "" })] : []),
            ...db.data.maintenance.filter((m) => m.vehicleId === v.id).map((m) => drop("maintenance", m.id)),
            ...db.data.documents.filter((d) => d.ownerId === v.id).map((d) => drop("documents", d.id)),
          ],
          { category: "Vehicle", title: `Vehicle ${v.reg} deleted`, detail: `${upcoming.length} route(s) need a vehicle.`, href: "/vehicles" },
        );
        saved(`${v.reg} deleted`);
        after?.();
      },
    });
  };
  return { remove, dialog };
}

export function VehicleListScreen() {
  return screen((db) => <VehicleList db={db} />);
}
function VehicleList({ db }: { db: Db }) {
  const router = useRouter();
  const { remove, dialog } = useDeleteVehicle(db);
  const columns: Column<VehicleRec>[] = [
    { key: "name", label: "Vehicle", value: vehicleName },
    { key: "type", label: "Type", value: (v) => v.type },
    { key: "model", label: "Make and model", value: (v) => v.model },
    { key: "fuel", label: "Fuel", value: (v) => v.fuel },
    { key: "driver", label: "Driver", value: (v) => driverOf(db, v.id)?.name ?? "Unassigned" },
    { key: "status", label: "Status", value: (v) => words(vehicleState(db, v)), cell: (v) => <Status value={vehicleState(db, v)} /> },
    { key: "next", label: "Next service", value: (v) => v.nextService, cell: (v) => <span className={expiryState(v.nextService, db.settings.expiryWarningDays) ? "font-semibold text-warning" : undefined}>{dateText(v.nextService)}</span> },
    { key: "reg", label: "Registration", value: (v) => v.reg, hidden: true },
    { key: "load", label: "Max load (kg)", value: (v) => v.maxLoadKg, hidden: true },
  ];
  return (
    <Page title="Vehicles" subtitle="The fleet register." actions={<AddLink href="/vehicles/new">Add vehicle</AddLink>}>
      <DataTable
        name="vehicles" rows={db.data.vehicles} columns={columns} rowKey={(v) => v.id} onOpen={(v) => router.push(`/vehicles/${v.id}`)}
        filters={[
          { key: "status", label: "Status", options: options(["available", "on-route", "maintenance", "inactive"]), match: (v, s) => vehicleState(db, v) === s },
          { key: "type", label: "Type", options: options([...new Set(db.data.vehicles.map((v) => v.type))]), match: (v, t) => v.type === t },
          { key: "fuel", label: "Fuel", options: options([...new Set(db.data.vehicles.map((v) => v.fuel))]), match: (v, t) => v.fuel === t },
        ]}
        actions={(v) => (
          <>
            <button type="button" className={rowButton} aria-label={`Edit ${v.reg}`} onClick={() => router.push(`/vehicles/${v.id}/edit`)}><Pencil size={13} aria-hidden /> Edit</button>
            <button type="button" className={rowButton} aria-label={`Delete ${v.reg}`} onClick={() => remove(v)}><Trash2 size={13} aria-hidden /> Delete</button>
          </>
        )}
      />
      {dialog}
    </Page>
  );
}

export function VehicleFormScreen({ id }: { id?: string }) {
  return screen((db) => <VehicleForm db={db} id={id} />);
}
function VehicleForm({ db, id }: { db: Db; id?: string }) {
  const router = useRouter();
  const existing = id ? byId(db.data.vehicles, id) : undefined;
  if (id && !existing) return <NotFound noun="Vehicle" href="/vehicles" />;
  const running = existing && db.data.routes.some((r) => r.vehicleId === existing.id && isRunning(r));
  const year = new Date().getFullYear();
  const fields: FieldDef[] = [
    { key: "name", label: "Vehicle name", required: true, section: "Vehicle" },
    { key: "reg", label: "Registration number", required: true, section: "Vehicle", validate: (v) => (db.data.vehicles.some((x) => x.id !== id && x.reg.toLowerCase() === String(v).trim().toLowerCase()) ? "Another vehicle has this registration" : undefined) },
    { key: "type", label: "Vehicle type", type: "select", options: ["Mini truck", "Truck", "Electric van", "Van", "Two-wheeler"].map((v) => ({ value: v, label: v })), required: true, section: "Vehicle" },
    { key: "fuel", label: "Fuel type", type: "select", options: ["Diesel", "Petrol", "CNG", "Electric"].map((v) => ({ value: v, label: v })), required: true, section: "Vehicle" },
    { key: "make", label: "Make", required: true, section: "Vehicle" },
    { key: "model", label: "Model", required: true, section: "Vehicle" },
    { key: "year", label: "Manufacturing year", type: "number", required: true, min: 1990, max: year + 1, section: "Vehicle" },
    { key: "status", label: "Current status", type: "select", options: options(["available", "maintenance", "inactive"]), required: true, section: "Vehicle", validate: (v) => (running && v !== "available" ? "It is on an active trip. Finish or reassign the trip first." : undefined) },
    { key: "capacityM3", label: "Capacity (m³)", type: "number", required: true, min: 0.1, max: 200, section: "Capacity" },
    { key: "maxLoadKg", label: "Maximum load (kg)", type: "number", required: true, min: 1, max: 60000, section: "Capacity" },
    { key: "driverId", label: "Assigned driver", type: "select", section: "Capacity", options: [{ value: "", label: "Unassigned" }, ...db.data.drivers.filter((d) => d.employment === "active").map((d) => ({ value: d.id, label: d.vehicleId && d.vehicleId !== id ? `${d.name} (has a vehicle)` : d.name }))] },
    { key: "lastService", label: "Last service date", type: "date", section: "Dates" },
    { key: "nextService", label: "Next service date", type: "date", required: true, section: "Dates", validate: (v, all) => (v && all.lastService && String(v) < String(all.lastService) ? "Must be after the last service" : undefined) },
    { key: "insuranceExpiry", label: "Insurance expiry", type: "date", required: true, section: "Dates" },
    { key: "registrationExpiry", label: "Registration expiry", type: "date", required: true, section: "Dates" },
  ];
  const initial: Values = existing
    ? { ...existing, driverId: driverOf(db, existing.id)?.id ?? "" }
    : { name: "", reg: "", type: "Mini truck", fuel: "Diesel", make: "", model: "", year, status: "available", capacityM3: 4, maxLoadKg: 750, driverId: "", lastService: "", nextService: dayFrom(db.settings.serviceIntervalDays), insuranceExpiry: dayFrom(365), registrationExpiry: dayFrom(365) };

  const save = (values: Values) => {
    const { driverId, ...rest } = values as unknown as VehicleRec & { driverId: string };
    const vehicle: VehicleRec = { ...rest, id: existing?.id ?? db.nextId("vehicles", "VEH", db.data.vehicles), reg: rest.reg.trim() };
    const patches: Patch[] = [put("vehicles", vehicle)];
    for (const d of db.data.drivers) {
      if (d.id === driverId && d.vehicleId !== vehicle.id) patches.push(put("drivers", { ...d, vehicleId: vehicle.id }));
      else if (d.id !== driverId && d.vehicleId === vehicle.id) patches.push(put("drivers", { ...d, vehicleId: "" }));
    }
    // An unavailable vehicle cannot keep future work.
    const freed = vehicle.status === "available" ? [] : db.data.routes.filter((r) => r.vehicleId === vehicle.id && isUpcoming(r));
    patches.push(...freed.map((r) => put("routes", { ...r, vehicleId: null })));
    for (const doc of db.data.documents.filter((d) => d.ownerId === vehicle.id)) {
      if (doc.type === "Insurance") patches.push(put("documents", { ...doc, expiry: vehicle.insuranceExpiry }));
      if (doc.type === "Registration certificate") patches.push(put("documents", { ...doc, expiry: vehicle.registrationExpiry, number: vehicle.reg }));
    }
    db.commit(patches, { category: "Vehicle", title: `Vehicle ${vehicle.reg} ${existing ? "updated" : "added"}`, detail: freed.length ? `Removed from ${freed.length} upcoming route(s).` : words(vehicle.status), href: `/vehicles/${vehicle.id}` });
    saved(`${vehicle.reg} saved`, freed.length ? `Removed from ${freed.length} upcoming route(s).` : undefined);
    router.push(`/vehicles/${vehicle.id}`);
  };
  return (
    <Page title={existing ? `Edit ${existing.reg}` : "Add vehicle"} subtitle="Fields marked by an error are required." actions={<BackLink href="/vehicles">Vehicles</BackLink>}>
      <RecordForm fields={fields} initial={initial} onSave={save} onCancel={() => router.back()} submit={existing ? "Save changes" : "Add vehicle"} />
    </Page>
  );
}

export function VehicleDetailsScreen({ id }: { id: string }) {
  return screen((db) => <VehicleDetails db={db} id={id} />);
}
function VehicleDetails({ db, id }: { db: Db; id: string }) {
  const router = useRouter();
  const { remove, dialog } = useDeleteVehicle(db, () => router.push("/vehicles"));
  const v = byId(db.data.vehicles, id);
  if (!v) return <>{dialog}<NotFound noun="Vehicle" href="/vehicles" /></>;
  const driver = driverOf(db, v.id);
  const routes = db.data.routes.filter((r) => r.vehicleId === v.id).sort((a, b) => b.date.localeCompare(a.date));
  const assign = (driverId: string) => {
    const next = byId(db.data.drivers, driverId);
    db.commit(
      [...(driver ? [put("drivers", { ...driver, vehicleId: "" })] : []), ...(next ? [put("drivers", { ...next, vehicleId: v.id })] : [])],
      { category: "Vehicle", title: next ? `${next.name} assigned to ${v.reg}` : `${v.reg} has no driver`, detail: v.name, href: `/vehicles/${v.id}` },
    );
    saved(next ? `${next.name} assigned` : "Driver unassigned");
  };
  return (
    <Page
      title={vehicleName(v)} subtitle={`${v.type} · ${v.model}`}
      actions={<><BackLink href="/vehicles">Vehicles</BackLink><button type="button" className={button} onClick={() => remove(v)}>Delete</button><button type="button" className={primaryButton} onClick={() => router.push(`/vehicles/${v.id}/edit`)}>Edit</button></>}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Details" action={<Status value={vehicleState(db, v)} />}>
          <Facts items={[["Registration", v.reg], ["Make and model", `${v.make} · ${v.model}`], ["Year", v.year], ["Fuel", v.fuel], ["Capacity", `${v.capacityM3} m³`], ["Maximum load", `${v.maxLoadKg} kg`], ["Last service", dateText(v.lastService)], ["Next service", dateText(v.nextService)], ["Insurance expiry", dateText(v.insuranceExpiry)], ["Registration expiry", dateText(v.registrationExpiry)]]} />
        </Panel>
        <Panel title="Driver" subtitle="Choosing a driver moves them off any other vehicle.">
          <div className="space-y-2 px-4 pb-4 sm:px-5">
            <Pick label="Assigned driver" value={driver?.id ?? ""} onChange={assign} options={[{ value: "", label: "Unassigned" }, ...db.data.drivers.filter((d) => d.employment === "active").map((d) => ({ value: d.id, label: d.name }))]} />
            {driver && <p className="text-[12.5px]"><TextLink href={`/drivers/${driver.id}`}>Open {driver.name}&apos;s profile</TextLink></p>}
          </div>
        </Panel>
        <Panel title="Vehicle history" subtitle={`${routes.length} routes`}>
          <Rows empty="No routes yet." rows={routes.map((r) => ({ key: r.id, href: `/routes/${r.id}`, title: r.name, detail: `${dateText(r.date)} · ${formatKm(routeMetrics(r).distanceKm)} · ${nameOf(db.data.drivers, r.driverId)}`, end: <Status value={r.status} /> }))} />
        </Panel>
        <Panel title="Maintenance" action={<TextLink href="/vehicles/maintenance" className="text-[12.5px]">Manage</TextLink>}>
          <Rows empty="No maintenance records." rows={db.data.maintenance.filter((m) => m.vehicleId === v.id).map((m) => ({ key: m.id, title: m.type, detail: `${dateText(m.date)} · ${formatMoney(m.cost)}`, end: <Status value={m.status} /> }))} />
        </Panel>
        <Panel title="Documents" action={<TextLink href="/vehicles/documents" className="text-[12.5px]">Manage</TextLink>}>
          <Rows empty="No documents." rows={db.data.documents.filter((d) => d.ownerId === v.id).map((d) => ({ key: d.id, title: d.type, detail: `${d.number} · ${d.fileName || "no file"}`, end: `Expires ${dateText(d.expiry)}` }))} />
        </Panel>
      </div>
      {dialog}
    </Page>
  );
}

export function MaintenanceScreen() {
  return screen((db) => <MaintenanceList db={db} />);
}
function MaintenanceList({ db }: { db: Db }) {
  const [editing, setEditing] = useState<Values | null>(null);
  const { ask, dialog } = useConfirm();
  const vehicleLabel = (id: string) => byId(db.data.vehicles, id)?.reg ?? "Removed vehicle";
  const fields: FieldDef[] = [
    { key: "vehicleId", label: "Vehicle", type: "select", required: true, options: db.data.vehicles.map((v) => ({ value: v.id, label: vehicleName(v) })) },
    { key: "type", label: "Work type", type: "select", required: true, options: ["Periodic service", "Tyre replacement", "Brake service", "Battery check", "Engine repair", "Body repair"].map((v) => ({ value: v, label: v })) },
    { key: "date", label: "Date", type: "date", required: true },
    { key: "status", label: "Status", type: "select", required: true, options: options(["scheduled", "in-progress", "completed"]), validate: (v, all) => (v === "in-progress" && db.data.routes.some((r) => r.vehicleId === all.vehicleId && isRunning(r)) ? "That vehicle is on an active trip" : undefined) },
    { key: "cost", label: "Cost", type: "number", required: true, min: 0 },
    { key: "vendor", label: "Workshop" },
    { key: "notes", label: "Notes", type: "textarea", wide: true },
  ];

  /** The record drives the vehicle's availability and service dates. */
  const save = (values: Values) => {
    const m = { ...(values as unknown as Maintenance), id: (values.id as string) || db.nextId("maintenance", "MNT", db.data.maintenance) };
    const patches: Patch[] = [put("maintenance", m)];
    const v = byId(db.data.vehicles, m.vehicleId);
    const othersOpen = db.data.maintenance.some((x) => x.id !== m.id && x.vehicleId === m.vehicleId && x.status === "in-progress");
    let freed = 0;
    if (v && v.status !== "inactive") {
      const status = m.status === "in-progress" || othersOpen ? "maintenance" : m.status === "completed" || byId(db.data.maintenance, m.id)?.status === "in-progress" ? "available" : v.status;
      const done = m.status === "completed" && m.date >= v.lastService;
      const next = new Date(`${m.date}T00:00`);
      next.setDate(next.getDate() + db.settings.serviceIntervalDays);
      patches.push(put("vehicles", { ...v, status, ...(done ? { lastService: m.date, nextService: next.toLocaleDateString("en-CA") } : m.status === "scheduled" && m.date >= dayFrom(0) ? { nextService: m.date } : {}) }));
      if (status === "maintenance") {
        const routes = db.data.routes.filter((r) => r.vehicleId === v.id && isUpcoming(r) && r.date === dayFrom(0));
        freed = routes.length;
        patches.push(...routes.map((r) => put("routes", { ...r, vehicleId: null })));
      }
    }
    db.commit(patches, { category: "Maintenance", title: `${m.type} ${words(m.status).toLowerCase()} for ${vehicleLabel(m.vehicleId)}`, detail: freed ? `Removed from ${freed} route(s) today.` : dateText(m.date), href: "/vehicles/maintenance" });
    saved("Maintenance record saved", freed ? `Removed from ${freed} route(s) today.` : undefined);
  };

  const columns: Column<Maintenance>[] = [
    { key: "vehicle", label: "Vehicle", value: (m) => vehicleLabel(m.vehicleId) },
    { key: "type", label: "Work", value: (m) => m.type },
    { key: "date", label: "Date", value: (m) => m.date, cell: (m) => dateText(m.date) },
    { key: "status", label: "Status", value: (m) => words(m.status), cell: (m) => <Status value={m.status} /> },
    { key: "cost", label: "Cost", value: (m) => m.cost, cell: (m) => formatMoney(m.cost) },
    { key: "vendor", label: "Workshop", value: (m) => m.vendor || "—" },
  ];
  return (
    <Page title="Vehicle Maintenance" subtitle="Work in progress takes the vehicle off the road." actions={<><BackLink href="/vehicles">Vehicles</BackLink><button type="button" className={primaryButton} onClick={() => setEditing({ vehicleId: "", type: "Periodic service", date: dayFrom(0), status: "scheduled", cost: 0, vendor: "", notes: "" })}>Add record</button></>}>
      <DataTable
        name="maintenance records" rows={db.data.maintenance} columns={columns} rowKey={(m) => m.id} date={(m) => m.date} initialSort={{ key: "date", dir: -1 }} onOpen={(m) => setEditing({ ...m })}
        filters={[
          { key: "vehicle", label: "Vehicle", options: db.data.vehicles.map((v) => ({ value: v.id, label: v.reg })), match: (m, id) => m.vehicleId === id },
          { key: "status", label: "Status", options: options(["scheduled", "in-progress", "completed"]), match: (m, s) => m.status === s },
        ]}
        actions={(m) => (
          <>
            {m.status !== "completed" && <button type="button" className={rowButton} onClick={() => save({ ...m, status: "completed", date: dayFrom(0) })}>Complete</button>}
            <button type="button" className={rowButton} onClick={() => setEditing({ ...m })}>Edit</button>
            <button type="button" className={rowButton} onClick={() => ask({ title: "Delete this record?", description: `${m.type} for ${vehicleLabel(m.vehicleId)}.`, action: "Delete record", run: () => { const v = byId(db.data.vehicles, m.vehicleId); db.commit([drop("maintenance", m.id), ...(v && m.status === "in-progress" && v.status === "maintenance" ? [put("vehicles", { ...v, status: "available" as const })] : [])]); saved("Record deleted"); } })}>Delete</button>
          </>
        )}
      />
      <FormModal title={editing?.id ? "Edit maintenance record" : "Add maintenance record"} description="Completing work moves the next service date forward." fields={fields} initial={editing} onSave={save} onClose={() => setEditing(null)} />
      {dialog}
    </Page>
  );
}

export function DocumentsScreen() {
  return screen((db) => <DocumentList db={db} />);
}
function DocumentList({ db }: { db: Db }) {
  const [editing, setEditing] = useState<Values | null>(null);
  const [viewing, setViewing] = useState<Doc | null>(null);
  const { ask, dialog } = useConfirm();
  const owners = [...db.data.vehicles.map((v) => ({ value: v.id, label: v.reg })), ...db.data.drivers.map((d) => ({ value: d.id, label: d.name }))];
  const ownerName = (id: string) => owners.find((o) => o.value === id)?.label ?? "Removed";
  const isVehicle = (id: string) => db.data.vehicles.some((v) => v.id === id);
  const fields: FieldDef[] = [
    { key: "ownerId", label: "Vehicle or driver", type: "select", required: true, options: owners },
    { key: "type", label: "Document type", type: "select", required: true, options: ["Insurance", "Registration certificate", "Pollution certificate", "Permit", "Driving licence", "ID proof"].map((v) => ({ value: v, label: v })) },
    { key: "number", label: "Document number", required: true },
    { key: "expiry", label: "Expiry date", type: "date", required: true },
    { key: "files", label: "File", type: "files", wide: true },
  ];
  const save = (values: Values) => {
    const { files, ...rest } = values as unknown as Doc & { files: string[] };
    const doc: Doc = { ...rest, id: rest.id || db.nextId("documents", "DOC", db.data.documents), fileName: files.at(-1) ?? "" };
    const patches: Patch[] = [put("documents", doc)];
    const v = byId(db.data.vehicles, doc.ownerId);
    const d = byId(db.data.drivers, doc.ownerId);
    if (v && doc.type === "Insurance") patches.push(put("vehicles", { ...v, insuranceExpiry: doc.expiry }));
    if (v && doc.type === "Registration certificate") patches.push(put("vehicles", { ...v, registrationExpiry: doc.expiry }));
    if (d && doc.type === "Driving licence") patches.push(put("drivers", { ...d, licenseExpiry: doc.expiry, licenseNo: doc.number }));
    db.commit(patches);
    saved("Document saved");
  };
  const columns: Column<Doc>[] = [
    { key: "owner", label: "Belongs to", value: (d) => ownerName(d.ownerId) },
    { key: "kind", label: "Record", value: (d) => (isVehicle(d.ownerId) ? "Vehicle" : "Driver") },
    { key: "type", label: "Document", value: (d) => d.type },
    { key: "number", label: "Number", value: (d) => d.number },
    { key: "expiry", label: "Expiry", value: (d) => d.expiry, cell: (d) => dateText(d.expiry) },
    { key: "state", label: "State", value: (d) => (expiryState(d.expiry, db.settings.expiryWarningDays) === "overdue" ? "Expired" : expiryState(d.expiry, db.settings.expiryWarningDays) ? "Expiring" : "Valid"), cell: (d) => { const s = expiryState(d.expiry, db.settings.expiryWarningDays); return <Status value={s || "available"} label={s === "overdue" ? "Expired" : s ? "Expiring" : "Valid"} />; } },
  ];
  return (
    <Page title="Documents" subtitle="Vehicle papers and driver licences." actions={<><BackLink href="/vehicles">Vehicles</BackLink><button type="button" className={primaryButton} onClick={() => setEditing({ ownerId: "", type: "Insurance", number: "", expiry: dayFrom(365), files: [] })}>Add document</button></>}>
      <DataTable
        name="documents" rows={db.data.documents} columns={columns} rowKey={(d) => d.id} date={(d) => d.expiry} initialSort={{ key: "expiry", dir: 1 }} onOpen={setViewing}
        filters={[
          { key: "record", label: "Record", options: [{ value: "Vehicle", label: "Vehicles" }, { value: "Driver", label: "Drivers" }], match: (d, k) => (isVehicle(d.ownerId) ? "Vehicle" : "Driver") === k },
          { key: "state", label: "State", options: options(["Valid", "Expiring", "Expired"]), match: (d, s) => columns[5].value(d) === s },
        ]}
        actions={(d) => (
          <>
            <button type="button" className={rowButton} onClick={() => setEditing({ ...d, files: d.fileName ? [d.fileName] : [] })}>Edit</button>
            <button type="button" className={rowButton} onClick={() => ask({ title: "Delete this document?", description: `${d.type} for ${ownerName(d.ownerId)}.`, action: "Delete document", run: () => { db.commit([drop("documents", d.id)]); saved("Document deleted"); } })}>Delete</button>
          </>
        )}
      />
      <FormModal title={editing?.id ? "Edit document" : "Add document"} description="Only the file name is stored in this prototype." fields={fields} initial={editing} onSave={save} onClose={() => setEditing(null)} />
      <Modal open={viewing !== null} onClose={() => setViewing(null)} title={viewing?.type ?? ""} description="Document record. File contents are not stored in this prototype.">
        {viewing && <Facts items={[["Belongs to", ownerName(viewing.ownerId)], ["Number", viewing.number], ["Expiry", dateText(viewing.expiry)], ["File", viewing.fileName]]} />}
      </Modal>
      {dialog}
    </Page>
  );
}
