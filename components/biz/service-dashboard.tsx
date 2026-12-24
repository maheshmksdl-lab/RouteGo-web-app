"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlarmClock, CalendarCheck, CalendarPlus, CircleCheck, ClipboardList, Clock, Inbox, Radar, UserCheck, UserCog, UserPlus } from "lucide-react";
import { useResolvedRange } from "@/components/layout/shell-context";
import { button } from "@/components/planning/ui";
import { Badge, Card, CardHeader, ProgressBar } from "@/components/shared/ui";
import type { Kpi } from "@/components/shared/kpi-card";
import { dayText } from "@/lib/biz/dates";
import { buckets, nowKpi, periodKpi, stockKpi, within } from "@/lib/biz/metrics";
import { JOB_STATUS, PRIORITIES, SERVICE_TYPES, TECH_STATUS, ZONES } from "@/lib/biz/service-data";
import { toneOf, type BizData, type Rec } from "@/lib/biz/types";
import { BarsCard, DashboardFrame, ListCard } from "./dashboard-parts";
import { OpsMap, type MapPoint } from "./ops-map";

const ACTIVE = ["En route", "On site"];
const isOpenRequest = (r: Rec) => r.status === "New" || r.status === "Reviewing";
const isOpenOrder = (w: Rec) => w.status !== "Completed" && w.status !== "Cancelled";
const isPendingJob = (j: Rec) => !["Completed", "Cancelled"].includes(String(j.status));
const initials = (s: string) => s.split(" ").map((w) => w[0]).slice(0, 2).join("");
const mean = (list: Rec[], key: string) => (list.length ? (list.reduce((n, r) => n + Number(r[key] ?? 0), 0) / list.length).toFixed(1) : "—");

function ServiceMap({ data }: { data: BizData }) {
  const { jobs, technicians, requests, customers } = data;
  const jobPoint = (j: Rec, layer: string): MapPoint => ({
    id: `${layer}-${j.id}`, layer, lat: Number(j.lat) + 0.0015, lng: Number(j.lng) + 0.0015, title: `${j.id} · ${j.name}`, short: layer === "active" ? "J" : "S", color: layer === "active" ? "#065f46" : "#1a73e8", square: true, status: String(j.status), href: `/service/jobs?id=${j.id}`,
    tags: { status: String(j.status), technician: String(j.technician), zone: String(j.zone), priority: String(j.priority), type: String(j.type) },
    lines: [["Customer", String(j.customer)], ["Technician", String(j.technician)], ["When", `${dayText(Number(j.day))} ${j.time}`], ["Priority", String(j.priority)]],
  });
  const points: MapPoint[] = [
    ...technicians.filter((t) => t.status !== "Off today").map((t) => ({
      id: t.id, layer: "techs", lat: Number(t.lat), lng: Number(t.lng), title: String(t.name), short: initials(String(t.name)), color: "#1f2430", status: String(t.status), href: `/service/technicians?id=${t.id}`,
      tags: { technician: String(t.name), zone: String(t.zone) },
      lines: [["Main skill", String(t.skill)], ["Zone", String(t.zone)], ["Jobs today", String(jobs.filter((j) => j.day === 0 && j.technician === t.name).length)], ["Position", "Demo, not live GPS"]] as [string, string][],
    })),
    ...jobs.filter((j) => j.day === 0 && ACTIVE.includes(String(j.status))).map((j) => jobPoint(j, "active")),
    ...jobs.filter((j) => j.day === 0 && (j.status === "Scheduled" || j.status === "Yet to Start")).map((j) => jobPoint(j, "scheduled")),
    ...requests.filter(isOpenRequest).map((r) => ({
      id: r.id, layer: "requests", lat: Number(r.lat) - 0.0015, lng: Number(r.lng) - 0.0015, title: `${r.id} · ${r.name}`, short: "R", color: "#991b1b", status: String(r.status), href: `/service/requests?id=${r.id}`,
      tags: { zone: String(r.zone), priority: String(r.priority), type: String(r.type) },
      lines: [["Customer", String(r.customer)], ["Priority", String(r.priority)], ["Respond by", dayText(Number(r.due))]] as [string, string][],
    })),
    ...customers.map((c) => ({
      id: c.id, layer: "sites", lat: Number(c.lat), lng: Number(c.lng), title: String(c.name), short: "C", color: "#174ea6", status: String(c.status), href: `/service/customers?id=${c.id}`,
      tags: { zone: String(c.zone) },
      lines: [["City", String(c.city ?? "—")], ["Plan", String(c.plan)], ["Zone", String(c.zone)]] as [string, string][],
    })),
  ];
  return (
    <OpsMap
      id="service-map"
      title="Service operations map"
      subtitle="Technicians, today's jobs, open requests and service locations"
      tall
      points={points}
      layers={[{ id: "techs", label: "Technicians", color: "#1f2430" }, { id: "active", label: "Active jobs", color: "#065f46" }, { id: "scheduled", label: "Scheduled today", color: "#1a73e8" }, { id: "requests", label: "Pending requests", color: "#991b1b" }, { id: "sites", label: "Service locations", color: "#174ea6" }]}
      filters={[
        { key: "status", label: "Job status", values: JOB_STATUS },
        { key: "technician", label: "Technician", values: technicians.map((t) => String(t.name)) },
        { key: "zone", label: "Zone", values: ZONES },
        { key: "priority", label: "Priority", values: PRIORITIES },
        { key: "type", label: "Service type", values: SERVICE_TYPES },
      ]}
      actions={(p) => (p.layer === "requests" ? <Link href="/service/work-orders?new=1" className={button}>Create work order</Link> : null)}
    />
  );
}

export function ServiceDashboard({ data }: { data: BizData }) {
  const range = useResolvedRange();
  const router = useRouter();
  const go = (href: string) => () => router.push(href);
  const toMap = () => document.getElementById("service-map")?.scrollIntoView({ behavior: "smooth" });
  const { jobs, technicians, requests, plans, "work-orders": orders } = data;

  const completed = (from: number, to: number) => jobs.filter((j) => j.status === "Completed" && within(j.day, from, to)).length;
  const overdue = requests.filter((r) => isOpenRequest(r) && Number(r.due) < 0);
  const unassigned = jobs.filter((j) => isPendingJob(j) && j.technician === "Unassigned");
  const today = jobs.filter((j) => j.day === 0 && j.status !== "Cancelled").sort((a, b) => String(a.time).localeCompare(String(b.time)));
  const count = (status: string) => technicians.filter((t) => t.status === status).length;

  const kpis: Kpi[] = [
    { key: "requests", label: "Total service requests", icon: Inbox, ...stockKpi((day) => requests.filter((r) => Number(r.created) <= day).length), onSelect: go("/service/requests"), action: "Open requests" },
    { key: "orders", label: "Open work orders", icon: ClipboardList, ...stockKpi((day) => orders.filter((w) => w.status !== "Cancelled" && Number(w.created) <= day && Number(w.completed) > day).length), lowerIsBetter: true, onSelect: go("/service/work-orders"), action: "Open work orders" },
    { key: "active", label: "Active technicians", icon: UserCog, ...nowKpi(count("On job")), onSelect: toMap, action: "Show technicians on the map" },
    { key: "free", label: "Available technicians", icon: UserCheck, ...nowKpi(count("Available")), onSelect: go("/service/technicians?status=Available"), action: "Open available technicians" },
    { key: "appointments", label: "Scheduled appointments", icon: CalendarCheck, ...stockKpi((day) => jobs.filter((j) => j.day === day && j.status !== "Cancelled").length), onSelect: go("/service/dispatch"), action: "Open Dispatch" },
    { key: "done", label: "Completed jobs", icon: CircleCheck, ...periodKpi(range, completed), onSelect: go("/service/jobs?status=Completed"), action: "Open completed jobs" },
    { key: "pending", label: "Pending jobs", icon: Clock, ...nowKpi(jobs.filter((j) => isPendingJob(j) && Number(j.day) <= 0).length), lowerIsBetter: true, onSelect: go("/service/jobs"), action: "Open jobs" },
    { key: "overdue", label: "Overdue service requests", icon: AlarmClock, ...nowKpi(overdue.length), lowerIsBetter: true, onSelect: go("/service/requests"), action: "Open requests" },
  ];

  const period = jobs.filter((j) => within(j.day, -range.start, -range.end) && j.status !== "Cancelled");
  const done = period.filter((j) => j.status === "Completed");
  const onDuty = technicians.length - count("Off today");
  const performance: [string, string][] = [
    ["Jobs completed", String(done.length)],
    ["Pending jobs", String(period.length - done.length)],
    ["Technician utilisation", onDuty ? `${Math.round((count("On job") / onDuty) * 100)}%` : "—"],
    ["Average response time", `${mean(done, "responseHrs")} h`],
    ["Average resolution time", `${mean(done, "resolutionHrs")} h`],
    ["Completed on time", done.length ? `${Math.round((done.filter((j) => j.onTime !== "No").length / done.length) * 100)}%` : "—"],
  ];

  const activity: { day: number; id: string; title: string; detail: string; href: string }[] = [
    ...requests.map((r) => ({ day: Number(r.created), id: `a-${r.id}`, title: "New service request", detail: `${r.customer} · ${r.name}`, href: `/service/requests?id=${r.id}` })),
    ...orders.map((w) => ({ day: Number(w.created), id: `a-${w.id}`, title: "Work order created", detail: `${w.id} · ${w.customer}`, href: `/service/work-orders?id=${w.id}` })),
    ...jobs.filter((j) => j.day === 0).map((j) => ({
      day: 0, id: `a-${j.id}`, href: `/service/jobs?id=${j.id}`, detail: `${j.id} · ${j.customer} · ${j.technician}`,
      title: j.status === "Completed" ? "Job completed" : j.status === "On site" ? "Job started" : j.status === "Pending" ? "Service delayed" : j.technician === "Unassigned" ? "Waiting for a technician" : "Technician assigned",
    })),
  ].sort((a, b) => b.day - a.day);
  // One of each kind first, so the feed shows the mix.
  const seen = new Set<string>();
  const firsts = activity.filter((a) => !seen.has(a.title) && seen.add(a.title));

  return (
    <DashboardFrame
      subtitle="Here's how your service operations are running."
      actions={[
        { label: "Create service request", icon: Inbox, href: "/service/requests?new=1" },
        { label: "Create work order", icon: ClipboardList, href: "/service/work-orders?new=1" },
        { label: "Assign technician", icon: UserPlus, href: "/service/dispatch" },
        { label: "Schedule service", icon: CalendarPlus, href: "/service/jobs?new=1" },
        { label: "Track technicians", icon: Radar, onClick: toMap },
      ]}
      kpis={kpis}
    >
      <ServiceMap data={data} />

      <Card label="Service performance">
        <CardHeader title="Service performance" subtitle={`${range.label} · utilisation is as of now`} />
        <dl className="grid grid-cols-2 gap-px border-t border-line bg-line md:grid-cols-3 xl:grid-cols-6">
          {performance.map(([k, v]) => (
            <div key={k} className="bg-card px-4 py-3">
              <dt className="text-[11.5px] text-ink-muted">{k}</dt>
              <dd className="text-[20px] leading-7 font-semibold text-ink tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <BarsCard title="Jobs completed vs not completed" subtitle={range.length === 1 ? "Last 7 days" : range.label} series={["Completed", "Not completed"]} data={buckets(range).map((b) => ({ label: b.label, a: completed(b.from, b.to), b: jobs.filter((j) => isPendingJob(j) && within(j.day, b.from, b.to)).length }))} />
        <Card label="Technician overview">
          <CardHeader title="Technician overview" subtitle={TECH_STATUS.map((s) => `${count(s)} ${s.toLowerCase()}`).join(" · ")} action={<Link href="/service/technicians" className="text-[12px] font-semibold text-brand-depth hover:underline">All technicians</Link>} />
          <ul className="max-h-56 overflow-y-auto">
            {technicians.map((t) => {
              const mine = today.filter((j) => j.technician === t.name);
              const finished = mine.filter((j) => j.status === "Completed").length;
              return (
                <li key={t.id} className="border-t border-line-soft">
                  <Link href={`/service/technicians?id=${t.id}`} className="grid grid-cols-[minmax(0,1fr)_auto_90px] items-center gap-3 px-4 py-2 hover:bg-brand-surface sm:px-5">
                    <span className="min-w-0">
                      <span className="block truncate text-[12.5px] font-semibold text-ink">{t.name}</span>
                      <span className="block truncate text-[11.5px] text-ink-muted">{mine.find((j) => ACTIVE.includes(String(j.status)))?.name ?? `${mine.length} jobs today`}</span>
                    </span>
                    <Badge tone={toneOf(String(t.status))}>{t.status}</Badge>
                    <span className="text-right">
                      <span className="block text-[11px] text-ink-muted tabular-nums">{finished}/{mine.length} done</span>
                      <ProgressBar value={mine.length ? finished / mine.length : 0} label={`${t.name} jobs done today`} />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ListCard title="Service activities" empty="No activity yet." rows={[...firsts, ...activity.filter((a) => !firsts.includes(a))].map((a) => ({ ...a, right: dayText(a.day) }))} />
        <ListCard title="Today's appointments" more={{ href: "/service/dispatch", label: "Dispatch" }} empty="Nothing booked today." rows={today.map((j) => ({ id: j.id, title: `${j.time} · ${j.name}`, detail: `${j.customer} · ${j.technician}`, right: <Badge tone={toneOf(String(j.status))}>{j.status}</Badge>, href: `/service/jobs?id=${j.id}` }))} />
        <ListCard title="Pending work orders" more={{ href: "/service/work-orders", label: "All work orders" }} empty="No open work orders." rows={orders.filter(isOpenOrder).sort((a, b) => Number(a.due) - Number(b.due)).map((w) => ({ id: w.id, title: `${w.id} · ${w.name}`, detail: String(w.customer), right: <Badge tone={toneOf(String(w.status))}>{w.status}</Badge>, href: `/service/work-orders?id=${w.id}` }))} />
        <ListCard title="Unassigned jobs" more={{ href: "/service/dispatch", label: "Assign" }} empty="Every job has a technician." rows={unassigned.map((j) => ({ id: j.id, title: `${j.id} · ${j.name}`, detail: String(j.customer), right: `${dayText(Number(j.day))} ${j.time}`, href: `/service/jobs?id=${j.id}` }))} />
        <ListCard title="Overdue service requests" more={{ href: "/service/requests", label: "All requests" }} empty="Nothing is overdue." rows={overdue.sort((a, b) => Number(a.due) - Number(b.due)).map((r) => ({ id: r.id, title: `${r.id} · ${r.name}`, detail: String(r.customer), right: <span className="text-danger">{dayText(Number(r.due))}</span>, href: `/service/requests?id=${r.id}` }))} />
        <ListCard title="Upcoming maintenance" more={{ href: "/service/plans", label: "All plans" }} empty="No visits due." rows={[...plans].sort((a, b) => Number(a.nextVisit) - Number(b.nextVisit)).map((p) => ({ id: p.id, title: String(p.customer), detail: String(p.plan), right: dayText(Number(p.nextVisit)), href: `/service/plans?id=${p.id}` }))} />
      </div>
    </DashboardFrame>
  );
}
