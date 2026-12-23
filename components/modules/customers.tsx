"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { button, Pick, primaryButton, TextLink } from "@/components/planning/ui";
import { RouteMap } from "@/components/planning/route-map";
import { DataTable, type Column } from "@/components/crud/data-table";
import { RecordForm, type FieldDef, type Values } from "@/components/crud/record-form";
import { AddLink, BackLink, dateText, Facts, NotFound, options, Panel, rowButton, Rows, Status, words } from "@/components/crud/kit";
import { drop, put, type Db, type Patch } from "@/hooks/use-db";
import { parseCsv } from "@/lib/db/csv";
import type { CustomerRec, LocationRec } from "@/lib/db/types";
import { legKm, PRIORITIES } from "@/lib/planning/metrics";
import type { LatLng } from "@/lib/types";
import { byId, nameOf, Page, saved, screen, useConfirm } from "./common";

export const CATEGORIES = ["Retail", "Pharmacy", "Grocery", "Electronics", "Services", "Manufacturing", "Other"];
export const TYPES = ["Regular", "Key account", "Prospect"];
const choose = (list: string[]) => list.map((v) => ({ value: v, label: v }));
const openDelivery = (s: string) => s === "pending" || s === "assigned" || s === "in-transit";

/** Demo place lookup: known depot, areas, customers and saved locations. No geocoding service is connected. */
export const knownPlaces = (db: Db) => [
  ...db.ops.areas.map((a) => ({ name: a.name, address: `${a.name}, city centre point`, lat: a.lat, lng: a.lng })),
  ...db.data.locations.map((l) => ({ name: l.name, address: l.address, lat: l.lat, lng: l.lng })),
];
/** Routes with a stop within 150 m of a point. */
export const routesNear = (db: Db, p: LatLng) => db.data.routes.filter((r) => r.stops.some((s) => legKm(s, p) < 0.15)).sort((a, b) => b.date.localeCompare(a.date));
export const pin = (id: string, name: string, p: LatLng) => ({ id, label: name, color: "#14213d", path: [] as [number, number][], start: { lat: p.lat, lng: p.lng, name }, end: null, stops: [] });

/** The territory whose centre is nearest. */
const nearestTerritory = (db: Db, p: LatLng) => [...db.data.territories].sort((a, b) => legKm(a, p) - legKm(b, p))[0]?.id ?? "";

function useDeleteCustomer(db: Db, after?: () => void) {
  const { ask, dialog } = useConfirm();
  const remove = (c: CustomerRec) => {
    const open = db.data.deliveries.filter((d) => d.customerId === c.id && openDelivery(d.status));
    if (open.length) return void toast.error(`${c.name} has ${open.length} open delivery(ies)`, { description: "Complete or cancel them before deleting the customer." });
    const visits = db.data.visits.filter((v) => v.customerId === c.id && v.status === "scheduled");
    ask({
      title: `Delete ${c.name}?`,
      description: `${visits.length} scheduled visit(s) will be cancelled. Past visits, routes and deliveries stay in history.`,
      action: "Delete customer",
      run: () => {
        db.commit(
          [drop("customers", c.id), ...visits.map((v) => put("visits", { ...v, status: "cancelled" as const })), ...db.data.locations.filter((l) => l.customerId === c.id).map((l) => put("locations", { ...l, customerId: "" }))],
          { category: "System", title: `Customer ${c.name} deleted`, detail: `${visits.length} visit(s) cancelled.`, href: "/customers" },
        );
        saved(`${c.name} deleted`);
        after?.();
      },
    });
  };
  return { remove, dialog };
}

export function CustomerListScreen() {
  return screen((db) => <CustomerList db={db} />);
}
function CustomerList({ db }: { db: Db }) {
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const { remove, dialog } = useDeleteCustomer(db);
  const territory = (id: string) => nameOf(db.data.territories, id, "None");

  const importFile = async (f: File) => {
    const [head, ...rows] = parseCsv(await f.text());
    const at = (name: string) => head?.findIndex((h) => h.trim().toLowerCase() === name.toLowerCase()) ?? -1;
    if (!head || at("Name") < 0 || at("Latitude") < 0 || at("Longitude") < 0) return void toast.error("That CSV needs Name, Latitude and Longitude columns", { description: "Export first to see the layout." });
    const patches: Patch[] = [];
    const taken = [...db.data.customers];
    let skipped = 0;
    for (const row of rows) {
      const get = (n: string) => row[at(n)]?.trim() ?? "";
      const lat = Number(get("Latitude")), lng = Number(get("Longitude"));
      const name = get("Name");
      if (!name || !get("Latitude") || !(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180) || taken.some((c) => c.name.toLowerCase() === name.toLowerCase() && c.address === get("Address"))) { skipped++; continue; }
      const c: CustomerRec = { id: db.nextId("customers", "CUS", taken), name, company: get("Company"), contactPerson: get("Contact person"), phone: get("Phone"), email: get("Email"), address: get("Address"), lat, lng, category: get("Category") || "Other", type: get("Type") || "Regular", territoryId: nearestTerritory(db, { lat, lng }), priority: PRIORITIES.find((p) => p === get("Priority").toLowerCase()) ?? "normal", notes: "" };
      taken.push(c);
      patches.push(put("customers", c));
    }
    if (patches.length) db.commit(patches, { category: "System", title: `${patches.length} customers imported`, detail: f.name, href: "/customers" });
    saved(`${patches.length} imported`, skipped ? `${skipped} row(s) skipped: duplicate or invalid.` : undefined);
  };

  const columns: Column<CustomerRec>[] = [
    { key: "name", label: "Name", value: (c) => c.name },
    { key: "area", label: "Area", value: (c) => c.address.split(",").at(-1)!.trim() },
    { key: "company", label: "Company", value: (c) => c.company },
    { key: "contact", label: "Contact person", value: (c) => c.contactPerson },
    { key: "phone", label: "Phone", value: (c) => c.phone },
    { key: "email", label: "Email", value: (c) => c.email, hidden: true },
    { key: "address", label: "Address", value: (c) => c.address, hidden: true },
    { key: "lat", label: "Latitude", value: (c) => c.lat, hidden: true },
    { key: "lng", label: "Longitude", value: (c) => c.lng, hidden: true },
    { key: "category", label: "Category", value: (c) => c.category },
    { key: "type", label: "Type", value: (c) => c.type },
    { key: "priority", label: "Priority", value: (c) => c.priority, cell: (c) => <Status value={c.priority} /> },
    { key: "territory", label: "Territory", value: (c) => territory(c.territoryId) },
  ];
  return (
    <Page title="Customers" subtitle="Accounts and where to find them." actions={<AddLink href="/customers/new">Add customer</AddLink>}>
      <DataTable
        name="customers" rows={db.data.customers} columns={columns} rowKey={(c) => c.id} onOpen={(c) => router.push(`/customers/${c.id}`)}
        toolbar={<><input ref={file} type="file" accept=".csv,text/csv" aria-label="Import customers CSV" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importFile(f); e.target.value = ""; }} /><button type="button" className={button} onClick={() => file.current?.click()}><Upload size={14} aria-hidden /> Import</button></>}
        filters={[
          { key: "category", label: "Category", options: choose(CATEGORIES), match: (c, v) => c.category === v },
          { key: "type", label: "Type", options: choose(TYPES), match: (c, v) => c.type === v },
          { key: "territory", label: "Territory", options: db.data.territories.map((t) => ({ value: t.id, label: t.name })), match: (c, v) => c.territoryId === v },
          { key: "priority", label: "Priority", options: options(PRIORITIES), match: (c, v) => c.priority === v },
        ]}
        actions={(c) => (
          <>
            <button type="button" className={rowButton} aria-label={`Edit ${c.name}`} onClick={() => router.push(`/customers/${c.id}/edit`)}><Pencil size={13} aria-hidden /> Edit</button>
            <button type="button" className={rowButton} aria-label={`Delete ${c.name}`} onClick={() => remove(c)}><Trash2 size={13} aria-hidden /> Delete</button>
          </>
        )}
      />
      <Panel title="Customer locations" subtitle="Click a dot to open the customer.">
        <RouteMap className="h-96" routes={[pin("depot", db.ops.depot.name, db.ops.depot)]} customers={db.data.customers.map((c) => ({ id: c.id, kind: "customer" as const, name: c.name, address: c.address, contact: c.phone, lat: c.lat, lng: c.lng }))} onPickCustomer={(cid) => router.push(`/customers/${cid}`)} />
      </Panel>
      {dialog}
    </Page>
  );
}

const centreOf = (db: Db) => ({ lat: +db.ops.depot.lat.toFixed(5), lng: +db.ops.depot.lng.toFixed(5) });

export function CustomerFormScreen({ id }: { id?: string }) {
  return screen((db) => <CustomerForm db={db} id={id} />);
}
function CustomerForm({ db, id }: { db: Db; id?: string }) {
  const router = useRouter();
  const existing = id ? byId(db.data.customers, id) : undefined;
  if (id && !existing) return <NotFound noun="Customer" href="/customers" />;
  const fields: FieldDef[] = [
    { key: "name", label: "Customer name", required: true, section: "Customer" },
    { key: "company", label: "Company name", section: "Customer" },
    { key: "contactPerson", label: "Contact person", required: true, section: "Customer" },
    { key: "phone", label: "Phone", type: "tel", required: true, section: "Customer" },
    { key: "email", label: "Email", type: "email", section: "Customer" },
    { key: "category", label: "Customer category", type: "select", options: choose(CATEGORIES), required: true, section: "Customer" },
    { key: "type", label: "Customer type", type: "select", options: choose(TYPES), required: true, section: "Customer" },
    { key: "priority", label: "Priority", type: "select", options: options(PRIORITIES), required: true, section: "Customer" },
    { key: "territoryId", label: "Territory", type: "select", options: [{ value: "", label: "Nearest territory" }, ...db.data.territories.map((t) => ({ value: t.id, label: t.name }))], section: "Customer" },
    { key: "notes", label: "Notes", type: "textarea", wide: true, section: "Customer" },
    { key: "lookup", label: "Search address (demo places)", type: "lookup", places: knownPlaces(db), section: "Location", hint: "No geocoding service is connected: pick a known place or click the map." },
    { key: "address", label: "Address", required: true, wide: true, section: "Location" },
    { key: "lat", label: "Location coordinates", type: "point", section: "Location" },
  ];
  const initial: Values = existing ? { ...existing, lookup: "" } : { name: "", company: "", contactPerson: "", phone: "", email: "", category: "Retail", type: "Regular", priority: "normal", territoryId: "", notes: "", lookup: "", address: "", ...centreOf(db) };
  const save = (values: Values) => {
    const { lookup: _lookup, ...rest } = values as unknown as CustomerRec & { lookup: string };
    void _lookup;
    const c: CustomerRec = { ...rest, id: existing?.id ?? db.nextId("customers", "CUS", db.data.customers), territoryId: rest.territoryId || nearestTerritory(db, rest) };
    db.commit([put("customers", c)], { category: "System", title: `Customer ${c.name} ${existing ? "updated" : "added"}`, detail: c.address, href: `/customers/${c.id}` });
    saved(`${c.name} saved`, existing ? undefined : "Available in route planning, visits and deliveries.");
    router.push(`/customers/${c.id}`);
  };
  return (
    <Page title={existing ? `Edit ${existing.name}` : "Add customer"} subtitle="Contact and location details." actions={<BackLink href="/customers">Customers</BackLink>}>
      <RecordForm fields={fields} initial={initial} onSave={save} onCancel={() => router.back()} submit={existing ? "Save changes" : "Add customer"} />
    </Page>
  );
}

/** Visits, deliveries, routes and field notes for one customer, newest first. */
function historyOf(db: Db, c: CustomerRec) {
  return [
    ...db.data.visits.filter((v) => v.customerId === c.id).map((v) => ({ key: v.id, date: v.date, kind: "Visit", title: v.objective, detail: `${nameOf(db.data.reps, v.repId)}`, status: v.status, href: `/visits/${v.id}` })),
    ...db.data.deliveries.filter((d) => d.customerId === c.id).map((d) => ({ key: d.id, date: d.date, kind: "Delivery", title: d.id, detail: d.address, status: d.status, href: `/deliveries/${d.id}` })),
    ...routesNear(db, c).map((r) => ({ key: r.id, date: r.date, kind: "Route", title: r.name, detail: nameOf(db.data.drivers, r.driverId), status: r.status, href: `/routes/${r.id}` })),
    ...db.data.fieldActivities.filter((a) => a.customerId === c.id).map((a) => ({ key: a.id, date: a.date, kind: a.type, title: a.summary, detail: nameOf(db.data.reps, a.repId), status: "completed", href: "/field-activities" })),
  ].sort((a, b) => b.date.localeCompare(a.date));
}

export function CustomerDetailsScreen({ id }: { id: string }) {
  return screen((db) => <CustomerDetails db={db} id={id} />);
}
function CustomerDetails({ db, id }: { db: Db; id: string }) {
  const router = useRouter();
  const { remove, dialog } = useDeleteCustomer(db, () => router.push("/customers"));
  const c = byId(db.data.customers, id);
  if (!c) return <>{dialog}<NotFound noun="Customer" href="/customers" /></>;
  const history = historyOf(db, c);
  const rows = (kinds: string[]) => history.filter((h) => kinds.includes(h.kind)).map((h) => ({ key: h.key, href: h.href, title: h.title, detail: `${dateText(h.date)} · ${h.detail}`, end: <Status value={h.status} /> }));
  return (
    <Page
      title={c.name} subtitle={`${c.category} · ${c.type}`}
      actions={<><BackLink href="/customers">Customers</BackLink><button type="button" className={button} onClick={() => remove(c)}>Delete</button><button type="button" className={button} onClick={() => router.push(`/visits/new?customer=${c.id}`)}>Schedule visit</button><button type="button" className={primaryButton} onClick={() => router.push(`/customers/${c.id}/edit`)}>Edit</button></>}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Details" action={<Status value={c.priority} />}>
          <Facts items={[["Company", c.company], ["Contact person", c.contactPerson], ["Phone", c.phone], ["Email", c.email], ["Address", c.address], ["Coordinates", `${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}`], ["Territory", nameOf(db.data.territories, c.territoryId, "None")], ["Notes", c.notes]]} />
        </Panel>
        <Panel title="Location">
          <RouteMap className="h-72" routes={[pin(c.id, c.name, c)]} />
        </Panel>
        <Panel title="Visit history" action={<TextLink href={`/customers/${c.id}/history`} className="text-[12.5px]">Full activity history</TextLink>}>
          <Rows empty="No visits yet." max={6} rows={rows(["Visit"])} />
        </Panel>
        <Panel title="Routes and deliveries">
          <Rows empty="No routes or deliveries yet." max={6} rows={rows(["Route", "Delivery"])} />
        </Panel>
      </div>
      {dialog}
    </Page>
  );
}

export function CustomerHistoryScreen({ id }: { id: string }) {
  return screen((db) => <CustomerHistory db={db} id={id} />);
}
function CustomerHistory({ db, id }: { db: Db; id: string }) {
  const router = useRouter();
  const c = byId(db.data.customers, id);
  if (!c) return <NotFound noun="Customer" href="/customers" />;
  const history = historyOf(db, c);
  return (
    <Page title={`${c.name} · activity`} subtitle="Visits, deliveries, routes and field notes." actions={<BackLink href={`/customers/${c.id}`}>Customer</BackLink>}>
      <DataTable
        name="activity entries" rows={history} rowKey={(h) => h.key} date={(h) => h.date} initialSort={{ key: "date", dir: -1 }} onOpen={(h) => router.push(h.href)}
        columns={[
          { key: "title", label: "Activity", value: (h) => h.title },
          { key: "date", label: "Date", value: (h) => h.date, cell: (h) => dateText(h.date) },
          { key: "kind", label: "Type", value: (h) => h.kind },
          { key: "detail", label: "Detail", value: (h) => h.detail },
          { key: "status", label: "Status", value: (h) => words(h.status), cell: (h) => <Status value={h.status} /> },
        ]}
        filters={[{ key: "kind", label: "Type", options: choose([...new Set(history.map((h) => h.kind))]), match: (h, v) => h.kind === v }]}
      />
    </Page>
  );
}

// ---------- Locations ----------

const LOCATION_CATEGORIES = ["Customer site", "Depot", "Warehouse", "Area", "Service point", "Other"];

function useDeleteLocation(db: Db, after?: () => void) {
  const { ask, dialog } = useConfirm();
  const remove = (l: LocationRec) =>
    ask({ title: `Delete ${l.name}?`, description: "Routes that already use this address keep their stops.", action: "Delete location", run: () => { db.commit([drop("locations", l.id)]); saved(`${l.name} deleted`); after?.(); } });
  return { remove, dialog };
}

export function LocationListScreen() {
  return screen((db) => <LocationList db={db} />);
}
function LocationList({ db }: { db: Db }) {
  const router = useRouter();
  const { remove, dialog } = useDeleteLocation(db);
  const columns: Column<LocationRec>[] = [
    { key: "name", label: "Location", value: (l) => l.name },
    { key: "address", label: "Address", value: (l) => l.address },
    { key: "category", label: "Category", value: (l) => l.category },
    { key: "customer", label: "Customer", value: (l) => nameOf(db.data.customers, l.customerId, "—") },
    { key: "routes", label: "Routes", value: (l) => routesNear(db, l).length },
    { key: "notes", label: "Notes", value: (l) => l.notes, hidden: true },
  ];
  return (
    <Page title="Locations" subtitle="Saved places for planning." actions={<AddLink href="/locations/new">Add location</AddLink>}>
      <DataTable
        name="locations" rows={db.data.locations} columns={columns} rowKey={(l) => l.id} onOpen={(l) => router.push(`/locations/${l.id}`)}
        filters={[
          { key: "category", label: "Category", options: choose(LOCATION_CATEGORIES), match: (l, v) => l.category === v },
          { key: "linked", label: "Customer", options: [{ value: "yes", label: "Linked to a customer" }, { value: "no", label: "Not linked" }], match: (l, v) => Boolean(l.customerId) === (v === "yes") },
        ]}
        actions={(l) => (
          <>
            <button type="button" className={rowButton} aria-label={`Edit ${l.name}`} onClick={() => router.push(`/locations/${l.id}/edit`)}>Edit</button>
            <button type="button" className={rowButton} aria-label={`Delete ${l.name}`} onClick={() => remove(l)}>Delete</button>
          </>
        )}
      />
      {dialog}
    </Page>
  );
}

export function LocationFormScreen({ id }: { id?: string }) {
  return screen((db) => <LocationForm db={db} id={id} />);
}
function LocationForm({ db, id }: { db: Db; id?: string }) {
  const router = useRouter();
  const existing = id ? byId(db.data.locations, id) : undefined;
  if (id && !existing) return <NotFound noun="Location" href="/locations" />;
  const fields: FieldDef[] = [
    { key: "name", label: "Location name", required: true },
    { key: "category", label: "Category", type: "select", options: choose(LOCATION_CATEGORIES), required: true },
    { key: "customerId", label: "Customer", type: "select", options: [{ value: "", label: "Not linked" }, ...db.data.customers.map((c) => ({ value: c.id, label: c.name }))] },
    { key: "lookup", label: "Search address (demo places)", type: "lookup", places: knownPlaces(db), hint: "No geocoding service is connected: pick a known place or click the map." },
    { key: "address", label: "Address", required: true, wide: true },
    { key: "lat", label: "Select on map", type: "point" },
    { key: "notes", label: "Location notes", type: "textarea", wide: true },
  ];
  const initial: Values = existing ? { ...existing, lookup: "" } : { name: "", category: "Customer site", customerId: "", lookup: "", address: "", notes: "", ...centreOf(db) };
  const save = (values: Values) => {
    const { lookup: _lookup, ...rest } = values as unknown as LocationRec & { lookup: string };
    void _lookup;
    const l: LocationRec = { ...rest, id: existing?.id ?? db.nextId("locations", "LOC", db.data.locations) };
    db.commit([put("locations", l)]);
    saved(`${l.name} saved`);
    router.push(`/locations/${l.id}`);
  };
  return (
    <Page title={existing ? `Edit ${existing.name}` : "Add location"} subtitle="Save a place and put it on the map." actions={<BackLink href="/locations">Locations</BackLink>}>
      <RecordForm fields={fields} initial={initial} onSave={save} onCancel={() => router.back()} submit={existing ? "Save changes" : "Add location"} />
    </Page>
  );
}

export function LocationDetailsScreen({ id }: { id: string }) {
  return screen((db) => <LocationDetails db={db} id={id} />);
}
function LocationDetails({ db, id }: { db: Db; id: string }) {
  const router = useRouter();
  const { remove, dialog } = useDeleteLocation(db, () => router.push("/locations"));
  const l = byId(db.data.locations, id);
  if (!l) return <>{dialog}<NotFound noun="Location" href="/locations" /></>;
  const customer = byId(db.data.customers, l.customerId);
  return (
    <Page title={l.name} subtitle={l.category} actions={<><BackLink href="/locations">Locations</BackLink><button type="button" className={button} onClick={() => remove(l)}>Delete</button><button type="button" className={primaryButton} onClick={() => router.push(`/locations/${l.id}/edit`)}>Edit</button></>}>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Details">
          <Facts items={[["Address", l.address], ["Coordinates", `${l.lat.toFixed(5)}, ${l.lng.toFixed(5)}`], ["Customer", customer ? <TextLink key="c" href={`/customers/${customer.id}`}>{customer.name}</TextLink> : "Not linked"], ["Notes", l.notes]]} />
          <div className="px-4 pb-4 sm:px-5">
            <Pick label="Linked customer" value={l.customerId} onChange={(v) => { db.commit([put("locations", { ...l, customerId: v })]); saved("Customer link updated"); }} options={[{ value: "", label: "Not linked" }, ...db.data.customers.map((c) => ({ value: c.id, label: c.name }))]} />
          </div>
        </Panel>
        <Panel title="Map"><RouteMap className="h-72" routes={[pin(l.id, l.name, l)]} /></Panel>
        <Panel title="Associated routes" subtitle="Routes with a stop within 150 m" className="lg:col-span-2">
          <Rows empty="No routes stop here." rows={routesNear(db, l).map((r) => ({ key: r.id, href: `/routes/${r.id}`, title: r.name, detail: dateText(r.date), end: <Status value={r.status} /> }))} />
        </Panel>
      </div>
      {dialog}
    </Page>
  );
}
