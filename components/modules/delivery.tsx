"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CircleCheck, Clock, Package, Timer, Truck, XCircle } from "lucide-react";
import { button, Field, input, Pick, primaryButton, TextLink } from "@/components/planning/ui";
import { RouteMap } from "@/components/planning/route-map";
import { DataTable, type Column } from "@/components/crud/data-table";
import { RecordForm, shrinkImage, type FieldDef, type Values } from "@/components/crud/record-form";
import { SignaturePad } from "@/components/crud/signature";
import { AddLink, BackLink, Bars, dateText, Donut, Facts, IconStat, NotFound, options, Panel, rowButton, Rows, StatGrid, Status, words } from "@/components/crud/kit";
import { Card } from "@/components/shared/ui";
import { put, type Db, type Patch } from "@/hooks/use-db";
import { formatClock, formatDuration } from "@/lib/format";
import { dayFrom } from "@/lib/db/seed";
import type { Delivery } from "@/lib/db/types";
import { PRIORITIES } from "@/lib/planning/metrics";
import { byId, canDrive, FormModal, nameOf, Page, regOf, saved, screen, useConfirm } from "./common";
import { knownPlaces, pin } from "./customers";
import { cancelDelivery, isLate, isOpen, logged, markStop, newStopId, nowMin, removeStop, reschedule, stopFor } from "./delivery-ops";

const EXCEPTIONS = ["Failed delivery", "Customer unavailable", "Incorrect address", "Delayed delivery", "Damaged delivery"];
const choose = (list: string[]) => list.map((v) => ({ value: v, label: v }));
const STATUSES = ["pending", "assigned", "in-transit", "delivered", "failed", "cancelled"];
const finished = (d: Delivery) => d.status === "delivered" || d.status === "cancelled";

const columns = (db: Db): Column<Delivery>[] => [
  { key: "id", label: "Delivery ID", value: (d) => d.id },
  { key: "customer", label: "Customer", value: (d) => d.customerName },
  { key: "date", label: "Scheduled", value: (d) => `${d.date} ${String(d.expectedMin).padStart(4, "0")}`, cell: (d) => `${dateText(d.date)}, ${formatClock(d.expectedMin)}` },
  { key: "driver", label: "Driver", value: (d) => nameOf(db.data.drivers, d.driverId) },
  { key: "route", label: "Route", value: (d) => byId(db.data.routes, d.routeId)?.name ?? "—" },
  { key: "priority", label: "Priority", value: (d) => PRIORITIES.indexOf(d.priority), cell: (d) => <Status value={d.priority} /> },
  { key: "status", label: "Status", value: (d) => words(d.status), cell: (d) => <span className="inline-flex gap-1"><Status value={d.status} />{isLate(db, d) && <Status value="delayed" />}</span> },
  { key: "address", label: "Delivery address", value: (d) => d.address, hidden: true },
  { key: "pickup", label: "Pickup", value: (d) => d.pickup, hidden: true },
  { key: "vehicle", label: "Vehicle", value: (d) => regOf(db, d.vehicleId), hidden: true },
];
const filters = (db: Db) => [
  { key: "when", label: "When", options: [{ value: "today", label: "Today" }, { value: "upcoming", label: "Today and later" }, { value: "past", label: "Before today" }], match: (d: Delivery, w: string) => (w === "today" ? d.date === dayFrom(0) : w === "past" ? d.date < dayFrom(0) : d.date >= dayFrom(0)) },
  { key: "status", label: "Status", options: [...options(STATUSES), { value: "delayed", label: "Delayed" }], match: (d: Delivery, s: string) => (s === "delayed" ? isLate(db, d) : d.status === s) },
  { key: "driver", label: "Driver", options: db.data.drivers.map((x) => ({ value: x.id, label: x.name })), match: (d: Delivery, id: string) => d.driverId === id },
  { key: "vehicle", label: "Vehicle", options: db.data.vehicles.map((x) => ({ value: x.id, label: x.reg })), match: (d: Delivery, id: string) => d.vehicleId === id },
  { key: "customer", label: "Customer", options: db.data.customers.map((x) => ({ value: x.id, label: x.name })), match: (d: Delivery, id: string) => d.customerId === id },
  { key: "territory", label: "Territory", options: db.data.territories.map((x) => ({ value: x.id, label: x.name })), match: (d: Delivery, id: string) => byId(db.data.customers, d.customerId)?.territoryId === id },
  { key: "priority", label: "Priority", options: options(PRIORITIES), match: (d: Delivery, p: string) => d.priority === p },
];

export function deliveryStats(list: Delivery[], db: Db) {
  const count = (s: string) => list.filter((d) => d.status === s).length;
  const delivered = count("delivered"), failed = count("failed");
  const timed = list.filter((d) => d.status === "delivered" && d.completedMin !== null);
  const times = timed.map((d) => d.completedMin! - (byId(db.data.routes, d.routeId)?.startMin ?? db.settings.routeStartMin)).filter((m) => m > 0);
  return {
    total: list.length, pending: count("pending"), assigned: count("assigned"), active: count("in-transit"), delivered, failed, cancelled: count("cancelled"),
    delayed: list.filter((d) => isLate(db, d)).length,
    successPct: delivered + failed ? Math.round((delivered / (delivered + failed)) * 100) : null,
    avgMin: times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0,
  };
}

export function DeliveryDashboardScreen() {
  return screen((db) => <DeliveryDashboard db={db} />);
}
function DeliveryDashboard({ db }: { db: Db }) {
  const [days, setDays] = useState("7");
  const list = db.data.deliveries.filter((d) => d.date <= dayFrom(0) && (!days || d.date > dayFrom(-Number(days))));
  const s = deliveryStats(list, db);
  const perDay = Array.from({ length: 7 }, (_, i) => dayFrom(i - 6)).map((day) => {
    const on = db.data.deliveries.filter((d) => d.date === day);
    return { name: new Date(`${day}T00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric" }), Delivered: on.filter((d) => d.status === "delivered").length, Failed: on.filter((d) => d.status === "failed").length };
  });
  return (
    <Page title="Delivery Dashboard" subtitle="Volume, progress and success." actions={<><Pick label="Period" className="w-40" value={days} onChange={setDays} options={[{ value: "1", label: "Today" }, { value: "7", label: "Last 7 days" }, { value: "30", label: "Last 30 days" }, { value: "", label: "All to date" }]} /><AddLink href="/deliveries/new">Create delivery</AddLink></>}>
      <StatGrid>
        <IconStat icon={Package} label="Total deliveries" value={s.total} href="/deliveries" />
        <IconStat icon={Clock} label="Pending" value={s.pending} hint={`${s.assigned} assigned`} href="/dispatch" />
        <IconStat icon={Truck} label="Active (in transit)" value={s.active} />
        <IconStat icon={CircleCheck} label="Completed" value={s.delivered} />
        <IconStat icon={XCircle} label="Failed" value={s.failed} href="/delivery-exceptions" />
        <IconStat icon={AlertTriangle} label="Delayed" value={s.delayed} />
        <IconStat icon={CircleCheck} label="Success rate" value={s.successPct === null ? "—" : `${s.successPct}%`} />
        <IconStat icon={Timer} label="Avg. delivery time" value={s.avgMin ? formatDuration(s.avgMin) : "—"} hint="From route start" />
      </StatGrid>
      <div className="grid gap-4 lg:grid-cols-3">
        <Donut title="Status" data={STATUSES.map((st) => ({ name: words(st), value: list.filter((d) => d.status === st).length })).filter((x) => x.value)} />
        <div className="lg:col-span-2"><Bars title="Last 7 days" data={perDay} series={["Delivered", "Failed"]} /></div>
      </div>
      <Panel title="Needs attention" subtitle="Delayed or with an open exception">
        <Rows empty="Nothing needs attention." rows={db.data.deliveries.filter((d) => isLate(db, d) || d.exceptionOpen).map((d) => ({ key: d.id, href: `/deliveries/${d.id}`, title: `${d.id} · ${d.customerName}`, detail: d.exceptionOpen ? d.exceptionType : `Due ${dateText(d.date)} ${formatClock(d.expectedMin)}`, end: <Status value={d.status} /> }))} />
      </Panel>
    </Page>
  );
}

export function DeliveryListScreen({ history }: { history?: boolean }) {
  return screen((db) => <DeliveryList db={db} history={history} />);
}
function DeliveryList({ db, history }: { db: Db; history?: boolean }) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  return (
    <Page
      title={history ? "Delivery History" : "Deliveries"} subtitle={history ? "Delivered, failed and cancelled." : "Every order and where it stands."}
      actions={<><TextLink href={history ? "/deliveries" : "/deliveries/history"} className={button}>{history ? "All deliveries" : "History"}</TextLink><AddLink href="/deliveries/new">Create delivery</AddLink></>}
    >
      <DataTable
        name="deliveries" rows={history ? db.data.deliveries.filter((d) => !isOpen(d)) : db.data.deliveries} columns={columns(db)} filters={filters(db)} date={(d) => d.date} rowKey={(d) => d.id}
        initialSort={{ key: "date", dir: history ? -1 : 1 }} initialFilters={history ? {} : { when: "upcoming" }} onOpen={(d) => router.push(`/deliveries/${d.id}`)}
        actions={history ? undefined : (d) => (
          <>
            {!finished(d) && <button type="button" className={rowButton} aria-label={`Edit ${d.id}`} onClick={() => router.push(`/deliveries/${d.id}/edit`)}>Edit</button>}
            {isOpen(d) && <button type="button" className={rowButton} aria-label={`Cancel ${d.id}`} onClick={() => ask({ title: `Cancel ${d.id}?`, description: `${d.customerName}. It is removed from its route.`, action: "Cancel delivery", run: () => { cancelDelivery(db, d); saved("Delivery cancelled"); } })}>Cancel</button>}
          </>
        )}
      />
      {dialog}
    </Page>
  );
}

export function DeliveryFormScreen({ id }: { id?: string }) {
  return screen((db) => <DeliveryForm db={db} id={id} />);
}
function DeliveryForm({ db, id }: { db: Db; id?: string }) {
  const router = useRouter();
  const d = id ? byId(db.data.deliveries, id) : undefined;
  if (id && !d) return <NotFound noun="Delivery" href="/deliveries" />;
  if (d && finished(d)) return <Page title={`${d.id} is ${d.status}`} subtitle="Finished deliveries can't be edited." actions={<BackLink href={`/deliveries/${d.id}`}>Delivery</BackLink>}><span /></Page>;
  const routes = db.data.routes.filter((r) => (r.date >= dayFrom(0) && r.status !== "completed" && r.status !== "cancelled") || r.id === d?.routeId);
  const fields: FieldDef[] = [
    { key: "customerId", label: "Customer", type: "select", required: true, options: db.data.customers.map((c) => ({ value: c.id, label: c.name })), section: "Order" },
    { key: "priority", label: "Priority", type: "select", options: options(PRIORITIES), required: true, section: "Order" },
    { key: "pickup", label: "Pickup location", type: "select", required: true, options: [...new Set([db.ops.depot.name, d?.pickup ?? "", ...db.data.locations.filter((l) => l.category === "Depot" || l.category === "Warehouse").map((l) => l.name)])].filter(Boolean).map((n) => ({ value: n, label: n })), section: "Order" },
    { key: "date", label: "Scheduled date", type: "date", required: true, section: "Order", validate: (v) => (!d && String(v) < dayFrom(0) ? "Pick today or a later date" : undefined) },
    { key: "expectedMin", label: "Expected delivery time", type: "time", required: true, section: "Order" },
    { key: "routeId", label: "Route", type: "select", section: "Assignment", options: [{ value: "", label: "Not on a route" }, ...routes.map((r) => ({ value: r.id, label: `${dateText(r.date)} · ${r.name}` }))], hint: "On a route, its date, driver and vehicle apply.", validate: (v, all) => { const r = byId(db.data.routes, String(v)); return r && r.date !== all.date ? `That route runs on ${dateText(r.date)}` : undefined; } },
    { key: "driverId", label: "Assigned driver", type: "select", section: "Assignment", options: [{ value: "", label: "Unassigned" }, ...db.data.drivers.map((x) => ({ value: x.id, label: canDrive(x) ? x.name : `${x.name} (unavailable)`, disabled: !canDrive(x) && x.id !== d?.driverId }))] },
    { key: "vehicleId", label: "Assigned vehicle", type: "select", section: "Assignment", options: [{ value: "", label: "No vehicle" }, ...db.data.vehicles.map((x) => ({ value: x.id, label: x.status === "available" ? x.reg : `${x.reg} (${x.status})`, disabled: x.status !== "available" && x.id !== d?.vehicleId }))] },
    { key: "lookup", label: "Search address (demo places)", type: "lookup", places: knownPlaces(db), section: "Delivery location", hint: "Leave the address empty to use the customer's." },
    { key: "address", label: "Delivery address", wide: true, section: "Delivery location" },
    { key: "notes", label: "Delivery notes", type: "textarea", wide: true, section: "Delivery location" },
  ];
  const initial: Values = d ? { ...d, lookup: "" } : { customerId: "", priority: "normal", pickup: db.ops.depot.name, date: dayFrom(0), expectedMin: 900, routeId: "", driverId: "", vehicleId: "", lookup: "", address: "", notes: "", lat: 0, lng: 0 };

  const save = (values: Values) => {
    const { lookup: _lookup, ...v } = values as unknown as Delivery & { lookup: string };
    void _lookup;
    const c = byId(db.data.customers, v.customerId)!;
    const changedPlace = !v.address || (d && v.customerId !== d.customerId && v.address === d.address);
    let next: Delivery = {
      ...(d ?? { id: db.nextId("deliveries", "DLV", db.data.deliveries), status: "pending", completedMin: null, recipient: "", signature: "", photo: "", failureReason: "", exceptionType: "", exceptionNote: "", exceptionOpen: false, rating: 0, history: [], stopId: "" }),
      ...v, customerName: c.name, address: changedPlace ? c.address : v.address, lat: changedPlace || !v.lat ? c.lat : v.lat, lng: changedPlace || !v.lng ? c.lng : v.lng,
    };
    // A failed delivery that is edited goes back into the queue.
    if (next.status === "failed") next = { ...next, status: "pending", exceptionOpen: false };
    let patches: Patch[] = [];
    const route = byId(db.data.routes, next.routeId);
    if (route) {
      const stopId = d && d.routeId === route.id && d.stopId ? d.stopId : newStopId(route);
      const stop = stopFor(next, stopId);
      const stops = route.stops.some((s) => s.id === stopId) ? route.stops.map((s) => (s.id === stopId ? { ...s, ...stop, status: s.status, loadKg: s.loadKg } : s)) : [...route.stops, stop];
      patches.push(put("routes", { ...route, stops }));
      next = { ...next, stopId, driverId: route.driverId ?? "", vehicleId: route.vehicleId ?? "", status: route.driverId ? "assigned" : "pending" };
      if (d && d.routeId !== route.id) patches = [...removeStop(db, d), ...patches];
    } else {
      next = { ...next, stopId: "", status: next.driverId ? "assigned" : "pending" };
      if (d?.routeId) patches = removeStop(db, d);
    }
    next = logged(next, d ? "Updated" : "Created");
    db.commit([put("deliveries", next), ...patches], { category: "Delivery", title: `${next.id} ${d ? "updated" : "created"}`, detail: `${c.name} · ${dateText(next.date)}`, href: `/deliveries/${next.id}` });
    saved(`${next.id} saved`);
    router.push(`/deliveries/${next.id}`);
  };
  return (
    <Page title={d ? `Edit ${d.id}` : "Create delivery"} subtitle="Who, where and when." actions={<BackLink href="/deliveries">Deliveries</BackLink>}>
      <RecordForm fields={fields} initial={initial} onSave={save} onCancel={() => router.back()} submit={d ? "Save changes" : "Create delivery"} />
    </Page>
  );
}

const exceptionFields: FieldDef[] = [
  { key: "exceptionType", label: "Exception type", type: "select", required: true, options: choose(EXCEPTIONS), wide: true },
  { key: "exceptionNote", label: "What happened", type: "textarea", required: true, wide: true },
];
const rescheduleFields: FieldDef[] = [
  { key: "date", label: "New date", type: "date", required: true, validate: (v) => (String(v) < dayFrom(0) ? "Pick today or a later date" : undefined) },
  { key: "expectedMin", label: "New time", type: "time", required: true },
];
function saveException(db: Db, d: Delivery, v: Values) {
  const next = logged({ ...d, exceptionType: String(v.exceptionType), exceptionNote: String(v.exceptionNote), exceptionOpen: true }, `Exception: ${v.exceptionType}`);
  db.commit([put("deliveries", next)], { category: "Delivery", title: `${v.exceptionType}: ${d.id}`, detail: d.customerName, href: `/deliveries/${d.id}` });
  saved("Exception recorded");
}

export function DeliveryDetailsScreen({ id }: { id: string }) {
  return screen((db) => <DeliveryDetails db={db} id={id} />);
}
function DeliveryDetails({ db, id }: { db: Db; id: string }) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const [exception, setException] = useState<Values | null>(null);
  const [later, setLater] = useState<Values | null>(null);
  const d = byId(db.data.deliveries, id);
  if (!d) return <>{dialog}<NotFound noun="Delivery" href="/deliveries" /></>;
  const route = byId(db.data.routes, d.routeId);
  return (
    <Page
      title={`${d.id} · ${d.customerName}`} subtitle={`${dateText(d.date)}, expected ${formatClock(d.expectedMin)}`}
      actions={
        <>
          <BackLink href="/deliveries">Deliveries</BackLink>
          {!finished(d) && <button type="button" className={button} onClick={() => router.push(`/deliveries/${d.id}/edit`)}>Edit</button>}
          {isOpen(d) && <button type="button" className={button} onClick={() => ask({ title: `Cancel ${d.id}?`, description: "It is removed from its route.", action: "Cancel delivery", run: () => { cancelDelivery(db, d); saved("Delivery cancelled"); } })}>Cancel delivery</button>}
          {!finished(d) && <button type="button" className={button} onClick={() => setException({ exceptionType: d.exceptionType, exceptionNote: d.exceptionNote })}>Record exception</button>}
          {!finished(d) && <button type="button" className={button} onClick={() => setLater({ date: dayFrom(1), expectedMin: d.expectedMin })}>Reschedule</button>}
          {isOpen(d) && <button type="button" className={primaryButton} onClick={() => router.push(`/deliveries/${d.id}/proof`)}>Proof of delivery</button>}
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Delivery" action={<span className="flex gap-1"><Status value={d.status} />{isLate(db, d) && <Status value="delayed" />}</span>}>
          <Facts items={[["Customer", d.customerId && byId(db.data.customers, d.customerId) ? <TextLink key="c" href={`/customers/${d.customerId}`}>{d.customerName}</TextLink> : d.customerName], ["Priority", <Status key="p" value={d.priority} />], ["Pickup location", d.pickup], ["Delivery location", d.address], ["Driver", nameOf(db.data.drivers, d.driverId)], ["Vehicle", regOf(db, d.vehicleId)], ["Route", route ? <TextLink key="r" href={`/routes/${route.id}`}>{route.name}</TextLink> : "Not on a route"], ["Notes", d.notes]]} />
        </Panel>
        <Panel title="Map"><RouteMap className="h-72" routes={[pin(d.id, d.customerName, d)]} /></Panel>
        {(d.status === "delivered" || d.status === "failed") && (
          <Panel title="Proof of delivery">
            <Facts items={[["Recipient", d.recipient], ["Time", d.completedMin === null ? "" : `${dateText(d.date)} ${formatClock(d.completedMin)}`], ["Failure reason", d.failureReason], ["Customer rating", d.rating ? `${d.rating} of 5` : ""]]} />
            <div className="flex flex-wrap gap-3 px-4 pb-4 sm:px-5">
              {/* eslint-disable @next/next/no-img-element -- local data URLs */}
              {d.signature && <figure><img src={d.signature} alt="Recipient signature" className="h-20 rounded-lg border border-line bg-white" /><figcaption className="text-[11.5px] text-ink-muted">Signature</figcaption></figure>}
              {d.photo && <figure><img src={d.photo} alt="Delivery photo" className="h-20 rounded-lg border border-line" /><figcaption className="text-[11.5px] text-ink-muted">Photo</figcaption></figure>}
              {/* eslint-enable @next/next/no-img-element */}
              {!d.signature && !d.photo && <p className="text-[12px] text-ink-muted">No signature or photo on this record.</p>}
            </div>
          </Panel>
        )}
        {d.exceptionType && (
          <Panel title="Exception" action={<Status value={d.exceptionOpen ? "high" : "resolved"} label={d.exceptionOpen ? "Open" : "Resolved"} />}>
            <Facts items={[["Type", d.exceptionType], ["Details", d.exceptionNote || d.failureReason]]} />
          </Panel>
        )}
        <Panel title="History">
          <Rows empty="No changes recorded in this browser yet." rows={[...d.history].reverse().map((h, i) => ({ key: String(i), title: h.text, detail: new Date(h.at).toLocaleString("en-GB") }))} />
        </Panel>
      </div>
      <FormModal title="Record exception" description={d.id} fields={exceptionFields} initial={exception} onClose={() => setException(null)} onSave={(v) => saveException(db, d, v)} />
      <FormModal title="Reschedule delivery" description="It leaves its current route and returns to dispatch." submit="Reschedule" fields={rescheduleFields} initial={later} onClose={() => setLater(null)} onSave={(v) => { reschedule(db, d, String(v.date), Number(v.expectedMin)); saved("Delivery rescheduled"); }} />
      {dialog}
    </Page>
  );
}

export function ProofFormScreen({ id }: { id: string }) {
  return screen((db) => <ProofForm db={db} id={id} />);
}
function ProofForm({ db, id }: { db: Db; id: string }) {
  const router = useRouter();
  const d = byId(db.data.deliveries, id);
  const reasons = db.settings.failureReasons.split(",").map((r) => r.trim()).filter(Boolean);
  const [outcome, setOutcome] = useState<"delivered" | "failed">("delivered");
  const [recipient, setRecipient] = useState("");
  const [signature, setSignature] = useState("");
  const [photo, setPhoto] = useState("");
  const [notes, setNotes] = useState("");
  const [reason, setReason] = useState("");
  const [rating, setRating] = useState("");
  const [tried, setTried] = useState(false);
  if (!d) return <NotFound noun="Delivery" href="/proof-of-delivery" />;
  if (!isOpen(d)) return <Page title={`${d.id} is already ${d.status}`} subtitle="A finished delivery keeps its record." actions={<BackLink href={`/deliveries/${d.id}`}>Delivery</BackLink>}><span /></Page>;

  const errors = {
    recipient: outcome === "delivered" && !recipient.trim() ? "Recipient name is required" : "",
    signature: outcome === "delivered" && db.settings.requireSignature && !signature ? "A signature is required" : "",
    photo: outcome === "delivered" && db.settings.requirePhoto && !photo ? "A photo is required" : "",
    reason: outcome === "failed" && !reason ? "Choose a failure reason" : "",
  };
  const submit = () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const ok = outcome === "delivered";
    const next = logged({
      ...d, status: outcome, completedMin: nowMin(), date: d.date > dayFrom(0) ? dayFrom(0) : d.date, recipient: ok ? recipient.trim() : "", signature: ok ? signature : "", photo, notes: notes || d.notes,
      failureReason: ok ? "" : reason, rating: ok ? Number(rating) || 0 : 0, exceptionType: ok ? d.exceptionType : (EXCEPTIONS.find((e) => e.toLowerCase().startsWith(reason.split(" ")[0].toLowerCase())) ?? "Failed delivery"), exceptionOpen: !ok, exceptionNote: ok ? d.exceptionNote : notes || reason,
    }, ok ? `Delivered to ${recipient.trim()}` : `Failed: ${reason}`);
    db.commit([put("deliveries", next), ...markStop(db, d, ok ? "completed" : "delayed", !ok)], { category: "Delivery", title: `${d.id} ${ok ? "delivered" : "failed"}`, detail: `${d.customerName}${ok ? "" : ` · ${reason}`}`, href: `/deliveries/${d.id}` });
    saved(ok ? "Delivery confirmed" : "Failure recorded");
    router.push(`/deliveries/${d.id}`);
  };
  const error = (k: keyof typeof errors) => (tried ? errors[k] || undefined : undefined);

  return (
    <Page title="Proof of delivery" subtitle={`${d.id} · ${d.customerName} · ${d.address}`} actions={<BackLink href={`/deliveries/${d.id}`}>Delivery</BackLink>}>
      <Card className="max-w-2xl space-y-4 p-4 sm:p-5">
        <div role="radiogroup" aria-label="Delivery status" className="grid grid-cols-2 gap-2">
          {(["delivered", "failed"] as const).map((o) => (
            <button key={o} type="button" role="radio" aria-checked={outcome === o} className={outcome === o ? primaryButton : button} onClick={() => setOutcome(o)}>{o === "delivered" ? "Delivered" : "Could not deliver"}</button>
          ))}
        </div>
        <p className="text-[12.5px] text-ink-muted">Customer: <b className="text-ink">{d.customerName}</b> · Timestamp: <b className="text-ink">{new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</b></p>
        {outcome === "delivered" ? (
          <>
            <Field label="Recipient name" error={error("recipient")}>{(fid) => <input id={fid} className={input} value={recipient} onChange={(e) => setRecipient(e.target.value)} />}</Field>
            <Field label="Signature" error={error("signature")}>{() => <SignaturePad onChange={setSignature} />}</Field>
            <Field label="Customer rating (optional)">{(fid) => <Pick id={fid} label="Customer rating" value={rating} onChange={setRating} options={[{ value: "", label: "Not given" }, ...["5", "4", "3", "2", "1"].map((v) => ({ value: v, label: `${v} of 5` }))]} />}</Field>
          </>
        ) : (
          <Field label="Failure reason" error={error("reason")}>{(fid) => <Pick id={fid} label="Failure reason" value={reason} onChange={setReason} options={[{ value: "", label: "Choose…" }, ...choose(reasons)]} />}</Field>
        )}
        <Field label="Photo evidence" error={error("photo")}>{(fid) => <input id={fid} type="file" accept="image/*" capture="environment" className="w-full text-[12px]" onChange={async (e) => { const f = e.target.files?.[0]; setPhoto(f ? await shrinkImage(f).catch(() => "") : ""); }} />}</Field>
        {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
        {photo && <img src={photo} alt="Attached evidence" className="h-24 rounded-lg border border-line" />}
        <Field label="Delivery notes">{(fid) => <textarea id={fid} rows={3} className={`${input} h-auto py-2`} value={notes} onChange={(e) => setNotes(e.target.value)} />}</Field>
        <p className="text-[11.5px] text-ink-muted">Prototype: the signature and a reduced photo stay in this browser.</p>
        <div className="flex justify-end"><button type="button" className={primaryButton} onClick={submit}>{outcome === "delivered" ? "Confirm delivery" : "Record failure"}</button></div>
      </Card>
    </Page>
  );
}

export function ProofListScreen() {
  return screen((db) => <ProofList db={db} />);
}
function ProofList({ db }: { db: Db }) {
  const router = useRouter();
  const proof = (d: Delivery) => (isOpen(d) ? "Awaiting" : d.signature || d.photo ? "Captured" : d.status === "delivered" ? "Name only" : "Failure");
  return (
    <Page title="Proof of Delivery" subtitle="Confirmations for today's and past deliveries.">
      <DataTable
        name="proof records" rows={db.data.deliveries.filter((d) => d.status !== "cancelled" && d.date <= dayFrom(0))} rowKey={(d) => d.id} date={(d) => d.date} initialSort={{ key: "date", dir: -1 }} onOpen={(d) => router.push(`/deliveries/${d.id}`)}
        columns={[
          { key: "id", label: "Delivery ID", value: (d) => d.id },
          { key: "customer", label: "Customer", value: (d) => d.customerName },
          { key: "date", label: "Date", value: (d) => d.date, cell: (d) => dateText(d.date) },
          { key: "recipient", label: "Recipient", value: (d) => d.recipient || "—" },
          { key: "time", label: "Completed", value: (d) => d.completedMin ?? -1, cell: (d) => (d.completedMin === null ? "—" : formatClock(d.completedMin)) },
          { key: "status", label: "Status", value: (d) => words(d.status), cell: (d) => <Status value={d.status} /> },
          { key: "proof", label: "Proof", value: proof },
        ]}
        filters={[{ key: "proof", label: "Proof", options: choose(["Awaiting", "Captured", "Name only", "Failure"]), match: (d, v) => proof(d) === v }]}
        actions={(d) => (isOpen(d) ? <button type="button" className={rowButton} aria-label={`Record proof for ${d.id}`} onClick={() => router.push(`/deliveries/${d.id}/proof`)}>Record</button> : null)}
      />
    </Page>
  );
}

export function ExceptionsScreen() {
  return screen((db) => <Exceptions db={db} />);
}
function Exceptions({ db }: { db: Db }) {
  const router = useRouter();
  const [recording, setRecording] = useState<Values | null>(null);
  const [later, setLater] = useState<Delivery | null>(null);
  const rows = db.data.deliveries.filter((d) => d.exceptionType);
  const resolve = (d: Delivery) => { db.commit([put("deliveries", logged({ ...d, exceptionOpen: false }, "Exception resolved"))]); saved("Exception resolved"); };
  return (
    <Page title="Delivery Exceptions" subtitle="Failed, delayed and damaged deliveries." actions={<button type="button" className={primaryButton} onClick={() => setRecording({ deliveryId: "", exceptionType: "", exceptionNote: "" })}>Record exception</button>}>
      <StatGrid>
        {EXCEPTIONS.slice(0, 4).map((t) => <IconStat key={t} icon={AlertTriangle} label={t} value={rows.filter((d) => d.exceptionType === t && d.exceptionOpen).length} hint="Open" />)}
      </StatGrid>
      <DataTable
        name="exceptions" rows={rows} rowKey={(d) => d.id} date={(d) => d.date} initialSort={{ key: "date", dir: -1 }} onOpen={(d) => router.push(`/deliveries/${d.id}`)}
        columns={[
          { key: "id", label: "Delivery ID", value: (d) => d.id },
          { key: "customer", label: "Customer", value: (d) => d.customerName },
          { key: "date", label: "Date", value: (d) => d.date, cell: (d) => dateText(d.date) },
          { key: "type", label: "Exception", value: (d) => d.exceptionType },
          { key: "note", label: "Details", value: (d) => d.exceptionNote || d.failureReason || "—" },
          { key: "state", label: "State", value: (d) => (d.exceptionOpen ? "Open" : "Resolved"), cell: (d) => <Status value={d.exceptionOpen ? "high" : "resolved"} label={d.exceptionOpen ? "Open" : "Resolved"} /> },
        ]}
        filters={[
          { key: "type", label: "Type", options: choose(EXCEPTIONS), match: (d, t) => d.exceptionType === t },
          { key: "state", label: "State", options: choose(["Open", "Resolved"]), match: (d, s) => (d.exceptionOpen ? "Open" : "Resolved") === s },
        ]}
        actions={(d) => (
          <>
            {!finished(d) && <button type="button" className={rowButton} aria-label={`Reschedule ${d.id}`} onClick={() => setLater(d)}>Reschedule</button>}
            {d.exceptionOpen && <button type="button" className={rowButton} aria-label={`Resolve ${d.id}`} onClick={() => resolve(d)}>Resolve</button>}
          </>
        )}
      />
      <FormModal
        title="Record exception" description="Pick the delivery it concerns." initial={recording} onClose={() => setRecording(null)}
        fields={[{ key: "deliveryId", label: "Delivery", type: "select", required: true, wide: true, options: db.data.deliveries.filter((d) => !finished(d)).slice(0, 80).map((d) => ({ value: d.id, label: `${d.id} · ${d.customerName}` })) }, ...exceptionFields]}
        onSave={(v) => saveException(db, byId(db.data.deliveries, String(v.deliveryId))!, v)}
      />
      <FormModal title="Reschedule delivery" description={later ? `${later.id} · ${later.customerName}` : ""} submit="Reschedule" fields={rescheduleFields} initial={later ? { date: dayFrom(1), expectedMin: later.expectedMin } : null} onClose={() => setLater(null)} onSave={(v) => { reschedule(db, later!, String(v.date), Number(v.expectedMin)); saved("Delivery rescheduled"); }} />
    </Page>
  );
}
