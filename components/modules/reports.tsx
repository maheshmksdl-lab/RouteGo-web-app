"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Printer } from "lucide-react";
import { button, input, Pick, Stats } from "@/components/planning/ui";
import { DataTable, type Column } from "@/components/crud/data-table";
import { BackLink, Bars, NotFound, Panel, words } from "@/components/crud/kit";
import type { Db } from "@/hooks/use-db";
import { formatDate, formatDuration, formatKm, formatMoney, PREFS } from "@/lib/format";
import { dayFrom } from "@/lib/db/seed";
import { routeMetrics } from "@/lib/planning/metrics";
import type { PlanRoute } from "@/lib/planning/types";
import { byId, nameOf, Page, screen } from "./common";
import { deliveryStats } from "./delivery";
import { performanceOf } from "./drivers";

export const REPORTS = [
  { id: "routes", title: "Route Reports", summary: "Routes created and completed, distance, duration, efficiency and delays." },
  { id: "drivers", title: "Driver Reports", summary: "Performance, trips, distance, on-time rate and utilisation." },
  { id: "fleet", title: "Fleet Reports", summary: "Utilisation, availability, maintenance and operating cost." },
  { id: "deliveries", title: "Delivery Reports", summary: "Success, failures, delays and delivery time." },
  { id: "customers", title: "Customer Reports", summary: "Visits, frequency, distribution and activity." },
  { id: "field", title: "Field Activity Reports", summary: "Meetings, site visits and follow-ups by representative." },
  { id: "performance", title: "Performance Reports", summary: "Week-by-week operational performance." },
];

export function ReportIndexScreen() {
  return screen(() => (
    <Page title="Reports" subtitle="Built from the records in this workspace.">
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {REPORTS.map((r) => (
          <li key={r.id}>
            <Link href={`/reports/${r.id}`} className="block h-full rounded-xl border border-line bg-card p-4 shadow-card hover:border-brand-soft hover:shadow-pop">
              <span className="block text-[15px] font-semibold text-ink">{r.title}</span>
              <span className="block text-[12.5px] text-ink-muted">{r.summary}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  ));
}

type Row = Record<string, string | number> & { id: string };
interface Built {
  stats: { label: string; value: string | number }[];
  charts: { title: string; data: Record<string, string | number>[]; series?: string[] }[];
  columns: { key: string; label: string; show?: (v: string | number) => string }[];
  rows: Row[];
  href?: (row: Row) => string;
}
interface Range { from: string; to: string; driver: string; vehicle: string; territory: string }

const pct = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0);
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const countBy = <T,>(list: T[], key: (x: T) => string) => Object.entries(list.reduce<Record<string, number>>((m, x) => ({ ...m, [key(x)]: (m[key(x)] ?? 0) + 1 }), {})).map(([name, value]) => ({ name, value }));
const day = (v: string | number) => formatDate(String(v));
const km = (v: string | number) => formatKm(Number(v));
const mins = (v: string | number) => (v ? formatDuration(Number(v)) : "—");
const percent = (v: string | number) => (Number(v) < 0 ? "—" : `${v}%`);
const cash = (v: string | number) => formatMoney(Number(v));

function build(db: Db, id: string, f: Range): Built | null {
  const inRange = (d: string) => d >= f.from && d <= f.to;
  const match = (x: { driverId: string | null; vehicleId: string | null }) => (!f.driver || x.driverId === f.driver) && (!f.vehicle || x.vehicleId === f.vehicle);
  const inTerritory = (customerId: string) => !f.territory || byId(db.data.customers, customerId)?.territoryId === f.territory;
  const routes = db.data.routes.filter((r) => inRange(r.date) && match(r) && r.status !== "draft" && r.status !== "cancelled");
  const deliveries = db.data.deliveries.filter((d) => inRange(d.date) && match(d) && inTerritory(d.customerId));
  const visits = db.data.visits.filter((v) => inRange(v.date) && inTerritory(v.customerId));
  const measured = (r: PlanRoute) => {
    const m = routeMetrics(r);
    return { ...m, efficiency: m.totalMin ? Math.round((m.serviceMin / m.totalMin) * 100) : 0 };
  };
  const shortDay = (d: string) => new Date(`${d}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const days = [...new Set(routes.map((r) => r.date))].sort();

  switch (id) {
    case "routes": {
      const rows = routes.map((r) => ({ r, m: measured(r) }));
      const done = routes.filter((r) => r.status === "completed").length;
      return {
        stats: [{ label: "Routes created", value: routes.length }, { label: "Routes completed", value: done }, { label: "Completion rate", value: `${pct(done, routes.length)}%` }, { label: "Delayed routes", value: routes.filter((r) => r.status === "delayed").length }, { label: "Route distance", value: formatKm(sum(rows.map((x) => x.m.distanceKm))) }, { label: "Route duration", value: formatDuration(sum(rows.map((x) => x.m.totalMin))) }, { label: "Avg. efficiency", value: `${rows.length ? Math.round(sum(rows.map((x) => x.m.efficiency)) / rows.length) : 0}%` }, { label: "Stops", value: sum(routes.map((r) => r.stops.length)) }],
        charts: [{ title: "Routes per day", data: days.map((d) => ({ name: shortDay(d), value: routes.filter((r) => r.date === d).length })) }, { title: "By status", data: countBy(routes, (r) => words(r.status)) }],
        columns: [{ key: "name", label: "Route" }, { key: "date", label: "Date", show: day }, { key: "status", label: "Status" }, { key: "driver", label: "Driver" }, { key: "stops", label: "Stops" }, { key: "km", label: "Distance", show: km }, { key: "min", label: "Duration", show: mins }, { key: "efficiency", label: "Efficiency", show: percent }],
        rows: rows.map(({ r, m }) => ({ id: r.id, name: r.name, date: r.date, status: words(r.status), driver: nameOf(db.data.drivers, r.driverId), stops: r.stops.length, km: m.distanceKm, min: m.totalMin, efficiency: m.efficiency })),
        href: (r) => `/routes/${r.id}`,
      };
    }
    case "drivers": {
      const list = db.data.drivers.filter((d) => !f.driver || d.id === f.driver);
      const workdays = Math.max(1, days.length);
      const rows = list.map((d) => {
        const p = performanceOf(db, d.id, f.from, f.to);
        const used = new Set(routes.filter((r) => r.driverId === d.id).map((r) => r.date)).size;
        return { id: d.id, name: d.name, completed: p.completed, km: +p.distanceKm.toFixed(1), ontime: p.onTimePct ?? -1, success: p.successPct ?? -1, utilisation: pct(used, workdays) };
      });
      const rated = rows.filter((r) => r.ontime >= 0);
      return {
        stats: [{ label: "Drivers", value: rows.length }, { label: "Completed trips", value: sum(rows.map((r) => r.completed)) }, { label: "Distance travelled", value: formatKm(sum(rows.map((r) => r.km))) }, { label: "On-time performance", value: rated.length ? `${Math.round(sum(rated.map((r) => r.ontime)) / rated.length)}%` : "—" }, { label: "Avg. utilisation", value: `${rows.length ? Math.round(sum(rows.map((r) => r.utilisation)) / rows.length) : 0}%` }],
        charts: [{ title: "Completed trips", data: rows.map((r) => ({ name: r.name.split(" ")[0], value: r.completed })) }, { title: "Utilisation (%)", data: rows.map((r) => ({ name: r.name.split(" ")[0], value: r.utilisation })) }],
        columns: [{ key: "name", label: "Driver" }, { key: "completed", label: "Completed trips" }, { key: "km", label: "Distance", show: km }, { key: "ontime", label: "On-time", show: percent }, { key: "success", label: "Delivery success", show: percent }, { key: "utilisation", label: "Utilisation", show: percent }],
        rows,
        href: (r) => `/drivers/${r.id}`,
      };
    }
    case "fleet": {
      const workdays = Math.max(1, days.length);
      const rows = db.data.vehicles.filter((v) => !f.vehicle || v.id === f.vehicle).map((v) => {
        const mine = routes.filter((r) => r.vehicleId === v.id);
        const run = mine.filter((r) => r.status === "completed").map(measured);
        const maintenance = sum(db.data.maintenance.filter((m) => m.vehicleId === v.id && inRange(m.date) && m.status !== "scheduled").map((m) => m.cost));
        const running = Math.round(sum(run.map((m) => m.distanceKm)) * PREFS.fuelCostPerKm + (sum(run.map((m) => m.totalMin)) / 60) * PREFS.driverCostPerHour);
        return { id: v.id, name: v.reg, status: words(v.status), routes: mine.length, utilisation: pct(new Set(mine.map((r) => r.date)).size, workdays), km: +sum(run.map((m) => m.distanceKm)).toFixed(1), maintenance, running, total: maintenance + running };
      });
      return {
        stats: [{ label: "Vehicles", value: rows.length }, { label: "Available now", value: db.data.vehicles.filter((v) => v.status === "available").length }, { label: "Avg. utilisation", value: `${rows.length ? Math.round(sum(rows.map((r) => r.utilisation)) / rows.length) : 0}%` }, { label: "Maintenance cost", value: formatMoney(sum(rows.map((r) => r.maintenance))) }, { label: "Operating cost (est.)", value: formatMoney(sum(rows.map((r) => r.total))) }, { label: "Distance", value: formatKm(sum(rows.map((r) => r.km))) }],
        charts: [{ title: "Utilisation (%)", data: rows.map((r) => ({ name: r.name.slice(-4), value: r.utilisation })) }, { title: "Operating cost", data: rows.map((r) => ({ name: r.name.slice(-4), value: r.total })) }],
        columns: [{ key: "name", label: "Vehicle" }, { key: "status", label: "Availability" }, { key: "routes", label: "Routes" }, { key: "utilisation", label: "Utilisation", show: percent }, { key: "km", label: "Distance", show: km }, { key: "maintenance", label: "Maintenance", show: cash }, { key: "running", label: "Running cost (est.)", show: cash }, { key: "total", label: "Total", show: cash }],
        rows,
        href: (r) => `/vehicles/${r.id}`,
      };
    }
    case "deliveries": {
      const s = deliveryStats(deliveries, db);
      const dd = [...new Set(deliveries.map((d) => d.date))].sort();
      return {
        stats: [{ label: "Deliveries", value: s.total }, { label: "Success rate", value: s.successPct === null ? "—" : `${s.successPct}%` }, { label: "Delivered", value: s.delivered }, { label: "Failed", value: s.failed }, { label: "Delayed", value: s.delayed }, { label: "Avg. delivery time", value: s.avgMin ? formatDuration(s.avgMin) : "—" }],
        charts: [{ title: "Delivery performance", series: ["Delivered", "Failed"], data: dd.map((d) => ({ name: shortDay(d), Delivered: deliveries.filter((x) => x.date === d && x.status === "delivered").length, Failed: deliveries.filter((x) => x.date === d && x.status === "failed").length })) }, { title: "Failure reasons", data: countBy(deliveries.filter((d) => d.failureReason), (d) => d.failureReason) }],
        columns: [{ key: "name", label: "Delivery ID" }, { key: "customer", label: "Customer" }, { key: "date", label: "Date", show: day }, { key: "status", label: "Status" }, { key: "driver", label: "Driver" }, { key: "reason", label: "Failure reason" }],
        rows: deliveries.map((d) => ({ id: d.id, name: d.id, customer: d.customerName, date: d.date, status: words(d.status), driver: nameOf(db.data.drivers, d.driverId), reason: d.failureReason || "—" })),
        href: (r) => `/deliveries/${r.id}`,
      };
    }
    case "customers": {
      const rows = db.data.customers.filter((c) => inTerritory(c.id)).map((c) => {
        const v = visits.filter((x) => x.customerId === c.id && x.status === "completed");
        return { id: c.id, name: c.name, territory: nameOf(db.data.territories, c.territoryId, "None"), category: c.category, visits: v.length, last: v.map((x) => x.date).sort().at(-1) ?? "", deliveries: deliveries.filter((d) => d.customerId === c.id).length, activity: db.data.fieldActivities.filter((a) => a.customerId === c.id && inRange(a.date)).length };
      });
      const total = sum(rows.map((r) => r.visits));
      return {
        stats: [{ label: "Customers", value: rows.length }, { label: "Customer visits", value: total }, { label: "Visits per customer", value: rows.length ? (total / rows.length).toFixed(1) : 0 }, { label: "Customer activity", value: sum(rows.map((r) => r.activity)) }],
        charts: [{ title: "Distribution by territory", data: countBy(rows, (r) => r.territory) }, { title: "Distribution by category", data: countBy(rows, (r) => r.category) }],
        columns: [{ key: "name", label: "Customer" }, { key: "territory", label: "Territory" }, { key: "category", label: "Category" }, { key: "visits", label: "Visits" }, { key: "last", label: "Last visit", show: day }, { key: "deliveries", label: "Deliveries" }, { key: "activity", label: "Activities" }],
        rows,
        href: (r) => `/customers/${r.id}`,
      };
    }
    case "field": {
      const acts = db.data.fieldActivities.filter((a) => inRange(a.date) && inTerritory(a.customerId));
      const rows = db.data.reps.map((rep) => {
        const v = visits.filter((x) => x.repId === rep.id && x.date <= dayFrom(0));
        const done = v.filter((x) => x.status === "completed").length;
        return { id: rep.id, name: rep.name, planned: v.length, completed: done, rate: pct(done, v.length), activities: acts.filter((a) => a.repId === rep.id).length };
      });
      return {
        stats: [{ label: "Visits planned", value: sum(rows.map((r) => r.planned)) }, { label: "Visits completed", value: sum(rows.map((r) => r.completed)) }, { label: "Completion rate", value: `${pct(sum(rows.map((r) => r.completed)), sum(rows.map((r) => r.planned)))}%` }, { label: "Activities logged", value: acts.length }],
        charts: [{ title: "Visits by representative", series: ["Planned", "Completed"], data: rows.map((r) => ({ name: r.name.split(" ")[0], Planned: r.planned, Completed: r.completed })) }, { title: "Activity types", data: countBy(acts, (a) => a.type) }],
        columns: [{ key: "name", label: "Representative" }, { key: "planned", label: "Planned" }, { key: "completed", label: "Completed" }, { key: "rate", label: "Completion", show: percent }, { key: "activities", label: "Activities" }],
        rows,
      };
    }
    case "performance": {
      const weekOf = (d: string) => {
        const x = new Date(`${d}T00:00`);
        x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
        return x.toLocaleDateString("en-CA");
      };
      const weeks = [...new Set([...routes.map((r) => weekOf(r.date)), ...deliveries.map((d) => weekOf(d.date))])].sort();
      const rows = weeks.map((w) => {
        const r = routes.filter((x) => weekOf(x.date) === w);
        const d = deliveries.filter((x) => weekOf(x.date) === w);
        const s = deliveryStats(d, db);
        return { id: w, name: w, routes: r.length, completion: pct(r.filter((x) => x.status === "completed").length, r.length), deliveries: d.length, success: s.successPct ?? -1, visits: visits.filter((v) => weekOf(v.date) === w && v.status === "completed").length };
      });
      return {
        stats: [{ label: "Weeks", value: rows.length }, { label: "Routes", value: routes.length }, { label: "Deliveries", value: deliveries.length }, { label: "Delivery success", value: percent(deliveryStats(deliveries, db).successPct ?? -1) }],
        charts: [{ title: "Routes per week", data: rows.map((r) => ({ name: shortDay(r.name), value: r.routes })) }, { title: "Delivery success (%)", data: rows.map((r) => ({ name: shortDay(r.name), value: Math.max(0, r.success) })) }],
        columns: [{ key: "name", label: "Week starting", show: day }, { key: "routes", label: "Routes" }, { key: "completion", label: "Route completion", show: percent }, { key: "deliveries", label: "Deliveries" }, { key: "success", label: "Delivery success", show: percent }, { key: "visits", label: "Visits completed" }],
        rows,
      };
    }
    default:
      return null;
  }
}

export function ReportScreen({ id }: { id: string }) {
  return screen((db) => <Report db={db} id={id} />);
}
function Report({ db, id }: { db: Db; id: string }) {
  const router = useRouter();
  const [f, setF] = useState<Range>({ from: dayFrom(-30), to: dayFrom(0), driver: "", vehicle: "", territory: "" });
  const meta = REPORTS.find((r) => r.id === id);
  const data = build(db, id, f);
  if (!meta || !data) return <NotFound noun="Report" href="/reports" />;
  const set = (patch: Partial<Range>) => setF({ ...f, ...patch });
  const text = (c: Built["columns"][number], r: Row) => (c.show ? c.show(r[c.key]) : String(r[c.key]));
  const columns: Column<Row>[] = data.columns.map((c) => ({ key: c.key, label: c.label, value: (r) => r[c.key], cell: (r) => text(c, r) }));
  const uses = { driver: ["routes", "drivers", "deliveries", "performance"].includes(id), vehicle: ["routes", "fleet", "deliveries", "performance"].includes(id), territory: ["deliveries", "customers", "field", "performance"].includes(id) };

  return (
    <Page title={meta.title} subtitle={`${formatDate(f.from)} to ${formatDate(f.to)}`} actions={<span className="flex gap-2 print:hidden"><BackLink href="/reports">Reports</BackLink><button type="button" className={button} onClick={() => window.print()}><Printer size={14} aria-hidden /> Print / PDF</button></span>}>
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <input type="date" aria-label="Report from" className={`${input} w-40`} value={f.from} max={f.to} onChange={(e) => e.target.value && set({ from: e.target.value })} />
        <input type="date" aria-label="Report to" className={`${input} w-40`} value={f.to} min={f.from} onChange={(e) => e.target.value && set({ to: e.target.value })} />
        <Pick label="Quick range" className="w-40" value="" onChange={(v) => v && set({ from: dayFrom(-Number(v)), to: dayFrom(0) })} options={[{ value: "", label: "Quick range" }, { value: "7", label: "Last 7 days" }, { value: "30", label: "Last 30 days" }, { value: "90", label: "Last 90 days" }]} />
        {uses.driver && <Pick label="Report driver" className="w-full sm:w-44" value={f.driver} onChange={(v) => set({ driver: v })} options={[{ value: "", label: "All drivers" }, ...db.data.drivers.map((d) => ({ value: d.id, label: d.name }))]} />}
        {uses.vehicle && <Pick label="Report vehicle" className="w-full sm:w-44" value={f.vehicle} onChange={(v) => set({ vehicle: v })} options={[{ value: "", label: "All vehicles" }, ...db.data.vehicles.map((v) => ({ value: v.id, label: v.reg }))]} />}
        {uses.territory && <Pick label="Report territory" className="w-full sm:w-44" value={f.territory} onChange={(v) => set({ territory: v })} options={[{ value: "", label: "All territories" }, ...db.data.territories.map((t) => ({ value: t.id, label: t.name }))]} />}
      </div>
      <Stats items={data.stats} />
      <div className="grid gap-4 lg:grid-cols-2 print:hidden">
        {data.charts.map((c) => <Bars key={c.title} title={c.title} data={c.data} series={c.series} />)}
      </div>
      <div className="print:hidden">
        <DataTable name={`${id} report rows`} rows={data.rows} columns={columns} rowKey={(r) => r.id} onOpen={data.href ? (r) => router.push(data.href!(r)) : undefined} />
      </div>
      {/* The printed copy lists every row, not just the page on screen. */}
      <Panel title="All rows" className="hidden print:block">
        <table className="w-full text-left text-[11px]">
          <thead><tr>{data.columns.map((c) => <th key={c.key} className="border-b border-line px-2 py-1">{c.label}</th>)}</tr></thead>
          <tbody>{data.rows.map((r) => <tr key={r.id}>{data.columns.map((c) => <td key={c.key} className="border-b border-line-soft px-2 py-1">{text(c, r)}</td>)}</tr>)}</tbody>
        </table>
      </Panel>
    </Page>
  );
}
