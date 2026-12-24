"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, CircleCheck, Users, UserRound } from "lucide-react";
import { button, Pick, primaryButton, TextLink } from "@/components/planning/ui";
import { RouteMap } from "@/components/planning/route-map";
import { DataTable, type Column } from "@/components/crud/data-table";
import { RecordForm, type FieldDef, type Values } from "@/components/crud/record-form";
import { AddLink, BackLink, Bars, dateText, Facts, IconStat, MonthCalendar, NotFound, options, Panel, rowButton, Rows, StatGrid, Status, words } from "@/components/crud/kit";
import { drop, put, type Db, type Patch } from "@/hooks/use-db";
import { formatClock } from "@/lib/format";
import { dayFrom } from "@/lib/db/seed";
import type { FieldActivity, Task, Territory, Visit } from "@/lib/db/types";
import { PRIORITIES } from "@/lib/planning/metrics";
import { byId, FormModal, nameOf, Page, saved, screen, useConfirm } from "./common";
import { pin } from "./customers";

const choose = (list: string[]) => list.map((v) => ({ value: v, label: v }));
const repOptions = (db: Db) => db.data.reps.map((r) => ({ value: r.id, label: r.name }));
const customerOptions = (db: Db) => db.data.customers.map((c) => ({ value: c.id, label: c.name }));
const customerName = (db: Db, id: string) => nameOf(db.data.customers, id, "Removed customer");

// ---------- Territories ----------

function statsOf(db: Db, t: Territory) {
  const customers = db.data.customers.filter((c) => c.territoryId === t.id);
  const ids = new Set(customers.map((c) => c.id));
  const visits = db.data.visits.filter((v) => ids.has(v.customerId) && v.date <= dayFrom(0) && v.status !== "cancelled");
  const done = visits.filter((v) => v.status === "completed").length;
  const deliveries = db.data.deliveries.filter((d) => ids.has(d.customerId));
  const delivered = deliveries.filter((d) => d.status === "delivered").length;
  const failed = deliveries.filter((d) => d.status === "failed").length;
  return { customers, visits: visits.length, done, visitPct: visits.length ? Math.round((done / visits.length) * 100) : 0, deliveries: deliveries.length, successPct: delivered + failed ? Math.round((delivered / (delivered + failed)) * 100) : null };
}
const areasFor = (list: Territory[], selected?: string) => list.map((t) => ({ id: t.id, name: t.name, lat: t.lat, lng: t.lng, radiusKm: t.radiusKm, selected: t.id === selected }));
const dots = (db: Db, ids: Territory["id"][]) => db.data.customers.filter((c) => ids.includes(c.territoryId)).map((c) => ({ id: c.id, kind: "customer" as const, name: c.name, address: c.address, contact: c.phone, lat: c.lat, lng: c.lng }));

function useDeleteTerritory(db: Db, after?: () => void) {
  const { ask, dialog } = useConfirm();
  const remove = (t: Territory) => {
    const customers = db.data.customers.filter((c) => c.territoryId === t.id);
    ask({ title: `Delete ${t.name}?`, description: `${customers.length} customer(s) will have no territory.`, action: "Delete territory", run: () => { db.commit([drop("territories", t.id), ...customers.map((c) => put("customers", { ...c, territoryId: "" }))]); saved(`${t.name} deleted`); after?.(); } });
  };
  return { remove, dialog };
}

export function TerritoryListScreen() {
  return screen((db) => <TerritoryList db={db} />);
}
function TerritoryList({ db }: { db: Db }) {
  const router = useRouter();
  const { remove, dialog } = useDeleteTerritory(db);
  const rows = db.data.territories.map((t) => ({ t, s: statsOf(db, t) }));
  return (
    <Page title="Territories" subtitle="Coverage areas, owners and performance." actions={<AddLink href="/territories/new">Create territory</AddLink>}>
      <Panel title="Territory map" subtitle="Select a circle to open it.">
        <RouteMap className="h-[420px]" routes={[pin("depot", db.ops.depot.name, db.ops.depot)]} areas={areasFor(db.data.territories)} customers={dots(db, db.data.territories.map((t) => t.id))} onPickCustomer={(cid) => router.push(`/customers/${cid}`)} onSelect={(id) => db.data.territories.some((t) => t.id === id) && router.push(`/territories/${id}`)} />
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Bars title="Customer distribution" data={rows.map((r) => ({ name: r.t.name, value: r.s.customers.length }))} />
        <Bars title="Visit completion (%)" data={rows.map((r) => ({ name: r.t.name, value: r.s.visitPct }))} />
      </div>
      <DataTable
        name="territories" rows={rows} rowKey={(r) => r.t.id} onOpen={(r) => router.push(`/territories/${r.t.id}`)}
        columns={[
          { key: "name", label: "Territory", value: (r) => r.t.name },
          { key: "customers", label: "Customers", value: (r) => r.s.customers.length },
          { key: "drivers", label: "Drivers", value: (r) => r.t.driverIds.map((id) => nameOf(db.data.drivers, id, "")).filter(Boolean).join(", ") || "—" },
          { key: "reps", label: "Sales representatives", value: (r) => r.t.repIds.map((id) => nameOf(db.data.reps, id, "")).filter(Boolean).join(", ") || "—" },
          { key: "visits", label: "Visit completion", value: (r) => r.s.visitPct, cell: (r) => `${r.s.visitPct}%` },
          { key: "success", label: "Delivery success", value: (r) => r.s.successPct ?? -1, cell: (r) => (r.s.successPct === null ? "—" : `${r.s.successPct}%`) },
        ]}
        actions={(r) => (
          <>
            <button type="button" className={rowButton} aria-label={`Edit ${r.t.name}`} onClick={() => router.push(`/territories/${r.t.id}/edit`)}>Edit</button>
            <button type="button" className={rowButton} aria-label={`Delete ${r.t.name}`} onClick={() => remove(r.t)}>Delete</button>
          </>
        )}
      />
      {dialog}
    </Page>
  );
}

export function TerritoryFormScreen({ id }: { id?: string }) {
  return screen((db) => <TerritoryForm db={db} id={id} />);
}
function TerritoryForm({ db, id }: { db: Db; id?: string }) {
  const router = useRouter();
  const existing = id ? byId(db.data.territories, id) : undefined;
  if (id && !existing) return <NotFound noun="Territory" href="/territories" />;
  const fields: FieldDef[] = [
    { key: "name", label: "Territory name", required: true, validate: (v) => (db.data.territories.some((t) => t.id !== id && t.name.toLowerCase() === String(v).trim().toLowerCase()) ? "That name is already used" : undefined) },
    { key: "radiusKm", label: "Radius (km)", type: "number", required: true, min: 0.5, max: 100 },
    { key: "lat", label: "Centre", type: "point" },
    { key: "driverIds", label: "Drivers", type: "checks", options: db.data.drivers.map((d) => ({ value: d.id, label: d.name })) },
    { key: "repIds", label: "Sales representatives", type: "checks", options: repOptions(db) },
    { key: "customerIds", label: "Customers", type: "checks", options: customerOptions(db), hint: "A customer belongs to one territory; ticking one moves it here." },
    { key: "notes", label: "Notes", type: "textarea", wide: true },
  ];
  const mine = db.data.customers.filter((c) => c.territoryId === id).map((c) => c.id);
  const initial: Values = existing ? { ...existing, customerIds: mine } : { name: "", radiusKm: 4, lat: +db.ops.depot.lat.toFixed(5), lng: +db.ops.depot.lng.toFixed(5), driverIds: [], repIds: [], customerIds: [], notes: "" };
  const save = (values: Values) => {
    const { customerIds, ...rest } = values as unknown as Territory & { customerIds: string[] };
    const t: Territory = { ...rest, id: existing?.id ?? db.nextId("territories", "TER", db.data.territories) };
    const moved: Patch[] = db.data.customers.flatMap((c) => (customerIds.includes(c.id) && c.territoryId !== t.id ? [put("customers", { ...c, territoryId: t.id })] : !customerIds.includes(c.id) && c.territoryId === t.id ? [put("customers", { ...c, territoryId: "" })] : []));
    db.commit([put("territories", t), ...moved]);
    saved(`${t.name} saved`);
    router.push(`/territories/${t.id}`);
  };
  return (
    <Page title={existing ? `Edit ${existing.name}` : "Create territory"} subtitle="A circle around a centre point." actions={<BackLink href="/territories">Territories</BackLink>}>
      <RecordForm fields={fields} initial={initial} onSave={save} onCancel={() => router.back()} submit={existing ? "Save changes" : "Create territory"} />
    </Page>
  );
}

export function TerritoryDetailsScreen({ id }: { id: string }) {
  return screen((db) => <TerritoryDetails db={db} id={id} />);
}
function TerritoryDetails({ db, id }: { db: Db; id: string }) {
  const router = useRouter();
  const { remove, dialog } = useDeleteTerritory(db, () => router.push("/territories"));
  const t = byId(db.data.territories, id);
  if (!t) return <>{dialog}<NotFound noun="Territory" href="/territories" /></>;
  const s = statsOf(db, t);
  const toggle = (key: "driverIds" | "repIds", value: string) => {
    if (!value) return;
    db.commit([put("territories", { ...t, [key]: t[key].includes(value) ? t[key].filter((x) => x !== value) : [...t[key], value] })]);
    saved("Assignment updated");
  };
  const people = (key: "driverIds" | "repIds", list: { id: string; name: string }[], label: string) => (
    <Panel title={label}>
      <div className="px-4 pb-3 sm:px-5">
        <Pick label={`Add to ${label.toLowerCase()}`} value="" onChange={(v) => toggle(key, v)} options={[{ value: "", label: "Assign…" }, ...list.filter((p) => !t[key].includes(p.id)).map((p) => ({ value: p.id, label: p.name }))]} />
      </div>
      <Rows empty="Nobody assigned." rows={t[key].map((pid) => ({ key: pid, title: nameOf(list, pid, "Removed"), end: <button type="button" className={rowButton} aria-label={`Remove ${nameOf(list, pid)}`} onClick={() => toggle(key, pid)}>Remove</button> }))} />
    </Panel>
  );
  return (
    <Page title={t.name} subtitle={t.notes || `${t.radiusKm} km radius`} actions={<><BackLink href="/territories">Territories</BackLink><button type="button" className={button} onClick={() => remove(t)}>Delete</button><button type="button" className={primaryButton} onClick={() => router.push(`/territories/${t.id}/edit`)}>Edit</button></>}>
      <StatGrid>
        <IconStat icon={Users} label="Customers" value={s.customers.length} />
        <IconStat icon={CalendarDays} label="Visits to date" value={s.visits} />
        <IconStat icon={CircleCheck} label="Visit completion" value={`${s.visitPct}%`} />
        <IconStat icon={CircleCheck} label="Delivery success" value={s.successPct === null ? "—" : `${s.successPct}%`} />
      </StatGrid>
      <Panel title="Map">
        <RouteMap className="h-96" routes={[pin("depot", db.ops.depot.name, db.ops.depot)]} areas={areasFor([t], t.id)} customers={dots(db, [t.id])} onPickCustomer={(cid) => router.push(`/customers/${cid}`)} />
      </Panel>
      <div className="grid gap-4 lg:grid-cols-3">
        {people("driverIds", db.data.drivers, "Drivers")}
        {people("repIds", db.data.reps, "Sales representatives")}
        <Panel title="Customers">
          <Rows empty="No customers here." rows={s.customers.map((c) => ({ key: c.id, href: `/customers/${c.id}`, title: c.name, detail: c.category }))} />
        </Panel>
      </div>
      {dialog}
    </Page>
  );
}

// ---------- Visits ----------

const visitFields = (db: Db): FieldDef[] => [
  { key: "customerId", label: "Customer", type: "select", required: true, options: customerOptions(db) },
  { key: "repId", label: "Field representative", type: "select", required: true, options: repOptions(db) },
  { key: "date", label: "Visit date", type: "date", required: true, validate: (v, all) => (all.status === "scheduled" && String(v) < dayFrom(0) ? "Pick today or a later date" : undefined) },
  { key: "startMin", label: "Visit time", type: "time", required: true, validate: (v, all) => (db.data.visits.some((x) => x.id !== all.id && x.repId === all.repId && x.date === all.date && x.status === "scheduled" && Math.abs(x.startMin - Number(v)) < 45) ? "This representative has another visit within 45 minutes" : undefined) },
  { key: "priority", label: "Priority", type: "select", required: true, options: options(PRIORITIES) },
  { key: "objective", label: "Visit objective", required: true, wide: true },
  { key: "notes", label: "Visit notes", type: "textarea", wide: true },
];

export function VisitFormScreen() {
  return screen((db) => <VisitForm db={db} />);
}
function VisitForm({ db }: { db: Db }) {
  const router = useRouter();
  const params = useSearchParams();
  const initial: Values = { customerId: params.get("customer") ?? "", repId: "", date: params.get("date") ?? dayFrom(1), startMin: 660, priority: "normal", objective: "", notes: "", status: "scheduled" };
  const save = (values: Values) => {
    const v: Visit = { ...(values as unknown as Visit), id: db.nextId("visits", "VIS", db.data.visits), feedback: "", rating: 0 };
    db.commit([put("visits", v)], { category: "Task", title: `Visit scheduled: ${customerName(db, v.customerId)}`, detail: `${dateText(v.date)} at ${formatClock(v.startMin)} with ${nameOf(db.data.reps, v.repId)}`, href: `/visits/${v.id}` });
    saved("Visit scheduled");
    router.push(`/visits/${v.id}`);
  };
  return (
    <Page title="Schedule visit" subtitle="Assign a representative, time and objective." actions={<BackLink href="/visits">Visits</BackLink>}>
      <RecordForm fields={visitFields(db)} initial={initial} onSave={save} onCancel={() => router.back()} submit="Schedule visit" />
    </Page>
  );
}

const visitColumns = (db: Db): Column<Visit>[] => [
  { key: "customer", label: "Customer", value: (v) => customerName(db, v.customerId) },
  { key: "date", label: "Date", value: (v) => `${v.date} ${String(v.startMin).padStart(4, "0")}`, cell: (v) => `${dateText(v.date)}, ${formatClock(v.startMin)}` },
  { key: "rep", label: "Representative", value: (v) => nameOf(db.data.reps, v.repId) },
  { key: "objective", label: "Objective", value: (v) => v.objective },
  { key: "priority", label: "Priority", value: (v) => v.priority, cell: (v) => <Status value={v.priority} /> },
  { key: "status", label: "Status", value: (v) => words(v.status), cell: (v) => <Status value={v.status} /> },
  { key: "feedback", label: "Feedback", value: (v) => v.feedback, hidden: true },
  { key: "notes", label: "Notes", value: (v) => v.notes, hidden: true },
];
const visitFilters = (db: Db) => [
  { key: "rep", label: "Representative", options: repOptions(db), match: (v: Visit, id: string) => v.repId === id },
  { key: "status", label: "Status", options: options(["scheduled", "in-progress", "completed", "cancelled"]), match: (v: Visit, s: string) => v.status === s },
  { key: "territory", label: "Territory", options: db.data.territories.map((t) => ({ value: t.id, label: t.name })), match: (v: Visit, id: string) => byId(db.data.customers, v.customerId)?.territoryId === id },
  { key: "priority", label: "Priority", options: options(PRIORITIES), match: (v: Visit, p: string) => v.priority === p },
];

export function VisitListScreen({ history }: { history?: boolean }) {
  return screen((db) => <VisitList db={db} history={history} />);
}
function VisitList({ db, history }: { db: Db; history?: boolean }) {
  const router = useRouter();
  const rows = db.data.visits.filter((v) => (history ? v.status === "completed" || v.status === "cancelled" : true));
  const upcoming = db.data.visits.filter((v) => v.status === "scheduled" && v.date >= dayFrom(0)).length;
  return (
    <Page
      title={history ? "Visit history" : "Field visits"} subtitle={history ? "Completed and cancelled visits." : "Plan and track customer visits."}
      actions={<><TextLink href={history ? "/visits" : "/visits/history"} className={button}>{history ? "All visits" : "History"}</TextLink><TextLink href="/visits/calendar" className={button}>Calendar</TextLink><AddLink href="/visits/new">Schedule visit</AddLink></>}
    >
      {!history && (
        <StatGrid>
          <IconStat icon={CalendarDays} label="Today" value={db.data.visits.filter((v) => v.date === dayFrom(0) && v.status !== "cancelled").length} />
          <IconStat icon={CalendarDays} label="Upcoming" value={upcoming} />
          <IconStat icon={CircleCheck} label="Completed" value={db.data.visits.filter((v) => v.status === "completed").length} />
          <IconStat icon={UserRound} label="Representatives" value={db.data.reps.length} />
        </StatGrid>
      )}
      <DataTable name="visits" rows={rows} columns={visitColumns(db)} filters={visitFilters(db)} date={(v) => v.date} rowKey={(v) => v.id} initialSort={{ key: "date", dir: history ? -1 : 1 }} initialFilters={history ? {} : { status: "scheduled" }} onOpen={(v) => router.push(`/visits/${v.id}`)} />
    </Page>
  );
}

export function VisitCalendarScreen() {
  return screen((db) => <VisitCalendar db={db} />);
}
function VisitCalendar({ db }: { db: Db }) {
  const router = useRouter();
  const [day, setDay] = useState(dayFrom(0));
  const [rep, setRep] = useState("");
  const visits = db.data.visits.filter((v) => (!rep || v.repId === rep) && v.status !== "cancelled");
  const list = visits.filter((v) => v.date === day).sort((a, b) => a.startMin - b.startMin);
  return (
    <Page title="Visit calendar" subtitle="Choose a day to see its visits." actions={<><Pick label="Representative" className="w-48" value={rep} onChange={setRep} options={[{ value: "", label: "All representatives" }, ...repOptions(db)]} /><BackLink href="/visits">Visits</BackLink><AddLink href={`/visits/new?date=${day < dayFrom(0) ? dayFrom(1) : day}`}>Schedule visit</AddLink></>}>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <MonthCalendar selected={day} onDay={setDay} events={visits.map((v) => ({ date: v.date, label: customerName(db, v.customerId) }))} />
        <Panel title={dateText(day)} subtitle={`${list.length} visit(s)`}>
          <Rows empty="No visits this day." max={20} rows={list.map((v) => ({ key: v.id, href: `/visits/${v.id}`, title: `${formatClock(v.startMin)} · ${customerName(db, v.customerId)}`, detail: nameOf(db.data.reps, v.repId), end: <Status value={v.status} /> }))} />
        </Panel>
      </div>
      <button type="button" className={button} onClick={() => router.push("/visits")}>Back to the list</button>
    </Page>
  );
}

export function VisitDetailsScreen({ id }: { id: string }) {
  return screen((db) => <VisitDetails db={db} id={id} />);
}
function VisitDetails({ db, id }: { db: Db; id: string }) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const [editing, setEditing] = useState<Values | null>(null);
  const [completing, setCompleting] = useState<Values | null>(null);
  const v = byId(db.data.visits, id);
  if (!v) return <>{dialog}<NotFound noun="Visit" href="/visits" /></>;
  const open = v.status === "scheduled" || v.status === "in-progress";
  const name = customerName(db, v.customerId);
  const set = (patch: Partial<Visit>, title: string, extra: Patch[] = []) => {
    db.commit([put("visits", { ...v, ...patch }), ...extra], { category: "Task", title: `${title}: ${name}`, detail: nameOf(db.data.reps, v.repId), href: `/visits/${v.id}` });
    saved(title);
  };
  const complete = (values: Values) => {
    const done = values as unknown as { notes: string; feedback: string; rating: number; type: string };
    const activity: FieldActivity = { id: db.nextId("fieldActivities", "ACT", db.data.fieldActivities), type: done.type, customerId: v.customerId, repId: v.repId, date: dayFrom(0), summary: `${v.objective}. ${done.notes}` };
    set({ status: "completed", notes: done.notes, feedback: done.feedback, rating: Number(done.rating) }, "Visit completed", [put("fieldActivities", activity)]);
  };
  return (
    <Page
      title={name} subtitle={`${dateText(v.date)} at ${formatClock(v.startMin)}`}
      actions={
        <>
          <BackLink href="/visits">Visits</BackLink>
          {open && <button type="button" className={button} onClick={() => setEditing({ ...v })}>Edit</button>}
          {open && <button type="button" className={button} onClick={() => ask({ title: "Cancel this visit?", description: `${name} on ${dateText(v.date)}.`, action: "Cancel visit", run: () => set({ status: "cancelled" }, "Visit cancelled") })}>Cancel visit</button>}
          {v.status === "scheduled" && <button type="button" className={button} onClick={() => set({ status: "in-progress" }, "Visit started")}>Start</button>}
          {open && <button type="button" className={primaryButton} onClick={() => setCompleting({ notes: v.notes, feedback: v.feedback, rating: 4, type: "Customer meeting" })}>Mark completed</button>}
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Visit" action={<Status value={v.status} />}>
          <Facts items={[["Customer", <TextLink key="c" href={`/customers/${v.customerId}`}>{name}</TextLink>], ["Representative", nameOf(db.data.reps, v.repId)], ["Priority", <Status key="p" value={v.priority} />], ["Objective", v.objective], ["Notes", v.notes], ["Customer feedback", v.feedback], ["Rating", v.rating ? `${v.rating} of 5` : ""]]} />
        </Panel>
        {byId(db.data.customers, v.customerId) && <Panel title="Location"><RouteMap className="h-72" routes={[pin(v.customerId, name, byId(db.data.customers, v.customerId)!)]} /></Panel>}
      </div>
      <FormModal title="Edit visit" description="Change the time, representative or objective." fields={visitFields(db)} initial={editing} onClose={() => setEditing(null)} onSave={(values) => { db.commit([put("visits", values as unknown as Visit)]); saved("Visit updated"); router.refresh(); }} />
      <FormModal title="Complete visit" description="Record what happened." submit="Complete visit" initial={completing} onClose={() => setCompleting(null)} onSave={complete}
        fields={[
          { key: "type", label: "Activity type", type: "select", required: true, options: choose(ACTIVITY_TYPES) },
          { key: "rating", label: "Customer rating (1–5)", type: "number", required: true, min: 1, max: 5 },
          { key: "notes", label: "Visit notes", type: "textarea", required: true, wide: true },
          { key: "feedback", label: "Customer feedback", type: "textarea", wide: true },
        ]} />
      {dialog}
    </Page>
  );
}

// ---------- Activities ----------

const ACTIVITY_TYPES = ["Customer meeting", "Site visit", "Sales activity", "Follow-up", "Visit note"];

export function FieldActivitiesScreen() {
  return screen((db) => <Activities db={db} />);
}
function Activities({ db }: { db: Db }) {
  const [type, setType] = useState("");
  const [rep, setRep] = useState("");
  const [shown, setShown] = useState(20);
  const [adding, setAdding] = useState<Values | null>(null);
  const list = db.data.fieldActivities.filter((a) => (!type || a.type === type) && (!rep || a.repId === rep)).sort((a, b) => b.date.localeCompare(a.date));
  const save = (values: Values) => {
    const a: FieldActivity = { ...(values as unknown as FieldActivity), id: db.nextId("fieldActivities", "ACT", db.data.fieldActivities) };
    db.commit([put("fieldActivities", a)]);
    saved("Activity logged");
  };
  return (
    <Page title="Field activities" subtitle="Meetings, site visits, sales and follow-ups." actions={<button type="button" className={primaryButton} onClick={() => setAdding({ type: "Visit note", customerId: "", repId: "", date: dayFrom(0), summary: "" })}>Log activity</button>}>
      <div className="flex flex-wrap gap-2">
        <Pick label="Activity type" className="w-full sm:w-48" value={type} onChange={setType} options={[{ value: "", label: "All types" }, ...choose(ACTIVITY_TYPES)]} />
        <Pick label="Representative" className="w-full sm:w-48" value={rep} onChange={setRep} options={[{ value: "", label: "All representatives" }, ...repOptions(db)]} />
      </div>
      <Panel title="Activity timeline" subtitle={`${list.length} entries`}>
        <ol className="space-y-0 px-4 pb-3 sm:px-5">
          {list.slice(0, shown).map((a) => (
            <li key={a.id} className="relative border-l border-line pb-4 pl-4 last:pb-1">
              <span aria-hidden className="absolute top-1.5 -left-[5px] size-2.5 rounded-full bg-brand" />
              <p className="text-[11.5px] text-ink-muted">{dateText(a.date)} · {a.type} · {nameOf(db.data.reps, a.repId)}</p>
              <p className="text-[13px] font-semibold text-ink"><TextLink href={`/customers/${a.customerId}`}>{customerName(db, a.customerId)}</TextLink></p>
              <p className="text-[12.5px] text-ink-body">{a.summary}</p>
            </li>
          ))}
          {!list.length && <li className="py-6 text-center text-[13px] text-ink-muted">No activity matches.</li>}
        </ol>
        {list.length > shown && <button type="button" className="px-5 pb-4 text-[12px] font-semibold text-brand-depth" onClick={() => setShown(shown + 20)}>Show more</button>}
      </Panel>
      <FormModal title="Log activity" description="Add a meeting, visit note or follow-up." initial={adding} onClose={() => setAdding(null)} onSave={save}
        fields={[
          { key: "type", label: "Activity type", type: "select", required: true, options: choose(ACTIVITY_TYPES) },
          { key: "date", label: "Date", type: "date", required: true },
          { key: "customerId", label: "Customer", type: "select", required: true, options: customerOptions(db) },
          { key: "repId", label: "Representative", type: "select", required: true, options: repOptions(db) },
          { key: "summary", label: "Summary", type: "textarea", required: true, wide: true },
        ]} />
    </Page>
  );
}

// ---------- Tasks ----------

const assignees = (db: Db) => [...new Set([...db.data.users.map((u) => u.name), ...db.data.reps.map((r) => r.name), ...db.data.drivers.map((d) => d.name), "Operations desk"])];
const taskFields = (db: Db): FieldDef[] => [
  { key: "title", label: "Task title", required: true, wide: true },
  { key: "description", label: "Description", type: "textarea", wide: true },
  { key: "assignee", label: "Assign to", type: "select", required: true, options: choose(assignees(db)) },
  { key: "priority", label: "Priority", type: "select", required: true, options: options(PRIORITIES) },
  { key: "due", label: "Due date", type: "date", required: true },
  { key: "status", label: "Status", type: "select", required: true, options: options(["todo", "in-progress", "done"]) },
  { key: "customerId", label: "Customer", type: "select", options: [{ value: "", label: "None" }, ...customerOptions(db)] },
  { key: "notes", label: "Notes", type: "textarea", wide: true },
  { key: "attachments", label: "Attachments", type: "files", wide: true },
];
const overdue = (t: Task) => t.status !== "done" && t.due < dayFrom(0);
const newTask = () => ({ title: "", description: "", assignee: "", priority: "normal", due: dayFrom(1), status: "todo", customerId: "", notes: "", attachments: [] });

function saveTask(db: Db, values: Values) {
  const t = { ...(values as unknown as Task), id: (values.id as string) || db.nextId("tasks", "T", db.data.tasks) };
  db.commit([put("tasks", t)], { category: "Task", title: `${values.id ? "Task updated" : "New task"}: ${t.title}`, detail: `Assigned to ${t.assignee}, due ${dateText(t.due)}`, href: `/tasks/${t.id}` });
  saved("Task saved");
}

export function TaskListScreen() {
  return screen((db) => <TaskList db={db} />);
}
function TaskList({ db }: { db: Db }) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const [editing, setEditing] = useState<Values | null>(null);
  return (
    <Page title="Tasks" subtitle="Assign and follow up operational work." actions={<button type="button" className={primaryButton} onClick={() => setEditing(newTask())}>Create task</button>}>
      <DataTable
        name="tasks" rows={db.data.tasks} rowKey={(t) => t.id} date={(t) => t.due} initialSort={{ key: "due", dir: 1 }} onOpen={(t) => router.push(`/tasks/${t.id}`)}
        columns={[
          { key: "title", label: "Task", value: (t) => t.title },
          { key: "assignee", label: "Assigned to", value: (t) => t.assignee },
          { key: "priority", label: "Priority", value: (t) => PRIORITIES.indexOf(t.priority), cell: (t) => <Status value={t.priority} /> },
          { key: "due", label: "Due", value: (t) => t.due, cell: (t) => <span className={overdue(t) ? "font-semibold text-danger" : undefined}>{dateText(t.due)}{overdue(t) ? " · overdue" : ""}</span> },
          { key: "status", label: "Status", value: (t) => words(t.status), cell: (t) => <Status value={t.status} label={t.status === "todo" ? "To do" : undefined} /> },
          { key: "description", label: "Description", value: (t) => t.description, hidden: true },
        ]}
        filters={[
          { key: "status", label: "Status", options: [{ value: "todo", label: "To do" }, { value: "in-progress", label: "In progress" }, { value: "done", label: "Done" }, { value: "overdue", label: "Overdue" }], match: (t, s) => (s === "overdue" ? overdue(t) : t.status === s) },
          { key: "priority", label: "Priority", options: options(PRIORITIES), match: (t, p) => t.priority === p },
          { key: "assignee", label: "Assignee", options: choose([...new Set(db.data.tasks.map((t) => t.assignee))]), match: (t, a) => t.assignee === a },
        ]}
        actions={(t) => (
          <>
            {t.status !== "done" && <button type="button" className={rowButton} aria-label={`Complete ${t.title}`} onClick={() => saveTask(db, { ...t, status: "done" })}>Done</button>}
            <button type="button" className={rowButton} aria-label={`Edit ${t.title}`} onClick={() => setEditing({ ...t })}>Edit</button>
            <button type="button" className={rowButton} aria-label={`Delete ${t.title}`} onClick={() => ask({ title: "Delete this task?", description: t.title, action: "Delete task", run: () => { db.commit([drop("tasks", t.id)]); saved("Task deleted"); } })}>Delete</button>
          </>
        )}
      />
      <FormModal title={editing?.id ? "Edit task" : "Create task"} description="Who does what, by when." fields={taskFields(db)} initial={editing} onClose={() => setEditing(null)} onSave={(v) => saveTask(db, v)} />
      {dialog}
    </Page>
  );
}

export function TaskDetailsScreen({ id }: { id: string }) {
  return screen((db) => <TaskDetails db={db} id={id} />);
}
function TaskDetails({ db, id }: { db: Db; id: string }) {
  const [editing, setEditing] = useState<Values | null>(null);
  const t = byId(db.data.tasks, id);
  if (!t) return <NotFound noun="Task" href="/tasks" />;
  return (
    <Page title={t.title} subtitle={`Due ${dateText(t.due)}`} actions={<><BackLink href="/tasks">Tasks</BackLink><button type="button" className={button} onClick={() => setEditing({ ...t })}>Edit</button>{t.status !== "done" && <button type="button" className={primaryButton} onClick={() => saveTask(db, { ...t, status: "done" })}>Mark done</button>}</>}>
      <Panel title="Task" action={<Status value={overdue(t) ? "overdue" : t.status} label={overdue(t) ? "Overdue" : t.status === "todo" ? "To do" : undefined} />} className="max-w-3xl">
        <Facts items={[["Assigned to", t.assignee], ["Priority", <Status key="p" value={t.priority} />], ["Due date", dateText(t.due)], ["Customer", t.customerId ? <TextLink key="c" href={`/customers/${t.customerId}`}>{customerName(db, t.customerId)}</TextLink> : ""], ["Description", t.description], ["Notes", t.notes], ["Attachments", t.attachments.join(", ")]]} />
      </Panel>
      <FormModal title="Edit task" description="Who does what, by when." fields={taskFields(db)} initial={editing} onClose={() => setEditing(null)} onSave={(v) => saveTask(db, v)} />
    </Page>
  );
}
