"use client";

import { useRouter } from "next/navigation";
import { BadgeIndianRupee, Building2, CalendarCheck, CalendarPlus, CircleCheck, Handshake, Map as MapIcon, PhoneCall, UserCheck, UserPlus, Zap } from "lucide-react";
import { useResolvedRange } from "@/components/layout/shell-context";
import { Badge, Card, CardHeader, ProgressBar } from "@/components/shared/ui";
import type { Kpi } from "@/components/shared/kpi-card";
import { dayText } from "@/lib/biz/dates";
import { buckets, nowKpi, periodKpi, stockKpi, within } from "@/lib/biz/metrics";
import { DEAL_STAGES } from "@/lib/biz/sales-data";
import { toneOf, type BizData } from "@/lib/biz/types";
import { formatMoney } from "@/lib/format";
import { BarsCard, DashboardFrame, ListCard } from "./dashboard-parts";
import { SalesMap } from "./sales-map";

const STAGE_SHORT: Record<string, string> = { Qualification: "Qualify", "Needs Analysis": "Needs", "Value Proposition": "Value", "Identify Decision Makers": "Deciders", "Proposal/Price Quote": "Proposal", "Negotiation/Review": "Negotiate", "Closed Won": "Won", "Closed Lost": "Lost" };

export function SalesDashboard({ data }: { data: BizData }) {
  const range = useResolvedRange();
  const router = useRouter();
  const go = (href: string) => () => router.push(href);
  const toMap = () => document.getElementById("sales-map")?.scrollIntoView({ behavior: "smooth" });

  const { leads, deals, accounts, visits, followups, reps, comms, territories } = data;
  const openAt = (day: number) => deals.filter((d) => Number(d.created) <= day && Number(d.closed) > day);
  const completed = (from: number, to: number) => visits.filter((v) => v.status === "Completed" && within(v.day, from, to)).length;

  const kpis: Kpi[] = [
    { key: "leads", label: "Total leads", icon: Zap, ...stockKpi((day) => leads.filter((l) => Number(l.created) <= day).length), onSelect: go("/sales/leads"), action: "Open leads" },
    { key: "accounts", label: "Total accounts", icon: Building2, ...stockKpi((day) => accounts.filter((a) => Number(a.created) <= day).length), onSelect: go("/sales/accounts"), action: "Open accounts" },
    { key: "deals", label: "Open deals", icon: Handshake, ...stockKpi((day) => openAt(day).length), onSelect: go("/sales/deals"), action: "Open deals" },
    { key: "pipeline", label: "Pipeline value", icon: BadgeIndianRupee, ...stockKpi((day) => openAt(day).reduce((n, d) => n + Number(d.amount), 0)), format: formatMoney, onSelect: go("/sales/deals"), action: "Open deals" },
    { key: "today", label: "Visits scheduled today", icon: CalendarCheck, ...stockKpi((day) => visits.filter((v) => v.day === day).length), onSelect: go("/sales/visits"), action: "Open field visits" },
    { key: "completed", label: "Completed visits", icon: CircleCheck, ...periodKpi(range, completed), onSelect: go("/sales/visits?status=Completed"), action: "Open completed visits" },
    { key: "followups", label: "Pending follow-ups", icon: PhoneCall, ...stockKpi((day) => followups.filter((f) => Number(f.done) > day).length), lowerIsBetter: true, onSelect: go("/sales/followups?status=Open"), action: "Open follow-ups" },
    { key: "reps", label: "Active sales reps", icon: UserCheck, ...nowKpi(reps.filter((r) => r.status === "Active").length), onSelect: toMap, action: "Show representatives on the map" },
  ];

  const inRange = (day: string | number) => within(day, -range.start, -range.end);
  const team = reps.map((r) => {
    const mine = visits.filter((v) => v.rep === r.name && inRange(v.day) && v.status !== "Cancelled");
    const fups = followups.filter((f) => f.owner === r.name);
    const owned = leads.filter((l) => l.owner === r.name);
    return {
      name: String(r.name),
      done: mine.filter((v) => v.status === "Completed").length,
      scheduled: mine.length,
      followUp: fups.length ? Math.round((fups.filter((f) => f.status === "Done").length / fups.length) * 100) : 0,
      conversion: owned.length ? Math.round((owned.filter((l) => l.status === "Qualified").length / owned.length) * 100) : 0,
      pipeline: openAt(0).filter((d) => d.owner === r.name).reduce((n, d) => n + Number(d.amount), 0),
    };
  });
  const coverage = territories
    .map((t) => {
      const mine = accounts.filter((a) => a.territory === t.name);
      return { name: String(t.name), total: mine.length, seen: mine.filter((a) => Number(a.lastVisit ?? -999) >= -30).length };
    })
    .filter((t) => t.total);

  return (
    <DashboardFrame
      subtitle="Here's how your sales team is doing."
      actions={[
        { label: "Add lead", icon: UserPlus, href: "/sales/leads?new=1" },
        { label: "Add customer", icon: Building2, href: "/sales/accounts?new=1" },
        { label: "Schedule visit", icon: CalendarPlus, href: "/sales/visits?new=1" },
        { label: "Create follow-up", icon: PhoneCall, href: "/sales/followups?new=1" },
        { label: "View sales map", icon: MapIcon, onClick: toMap },
      ]}
      kpis={kpis}
    >
      <SalesMap data={data} />

      <div className="grid gap-4 lg:grid-cols-2">
        <BarsCard title="Scheduled vs completed visits" subtitle={range.length === 1 ? "Last 7 days" : range.label} series={["Scheduled", "Completed"]} data={buckets(range).map((b) => ({ label: b.label, a: visits.filter((v) => v.status !== "Cancelled" && within(v.day, b.from, b.to)).length, b: completed(b.from, b.to) }))} />
        <BarsCard title="Deals by stage" subtitle="Value of all deals" series={["Value"]} money={(n) => `₹${n >= 100000 ? `${+(n / 100000).toFixed(1)}L` : `${Math.round(n / 1000)}k`}`} data={DEAL_STAGES.map((s) => ({ label: STAGE_SHORT[s] ?? s, a: deals.filter((d) => d.stage === s).reduce((n, d) => n + Number(d.amount), 0) }))} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card label="Sales representative performance">
          <CardHeader title="Sales representative performance" subtitle={`Visits for ${range.label.toLowerCase()}; follow-ups, conversion and open deals to date`} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[12.5px] tabular-nums">
              <thead className="text-[11.5px] text-ink-muted">
                <tr>
                  {["Representative", "Visits done", "Follow-ups done", "Lead conversion", "Open deal value"].map((h) => (
                    <th key={h} scope="col" className="border-b border-line px-4 py-2 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {team.map((t) => (
                  <tr key={t.name} className="border-b border-line-soft last:border-0">
                    <th scope="row" className="px-4 py-2 font-semibold text-ink">{t.name}</th>
                    <td className="px-4">{t.done} of {t.scheduled}</td>
                    <td className="px-4">{t.followUp}%</td>
                    <td className="px-4">{t.conversion}%</td>
                    <td className="px-4">{formatMoney(t.pipeline)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card label="Territory coverage">
          <CardHeader title="Territory coverage" subtitle="Accounts visited in the last 30 days" />
          <ul className="max-h-72 space-y-2.5 overflow-y-auto px-4 pb-4 sm:px-5">
            {coverage.map((t) => (
              <li key={t.name}>
                <span className="mb-1 flex justify-between text-[12px]">
                  <span className="font-medium text-ink">{t.name}</span>
                  <span className="text-ink-muted tabular-nums">{t.seen} of {t.total}</span>
                </span>
                <ProgressBar value={t.seen / t.total} label={`${t.name} coverage`} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ListCard title="Recently added leads" more={{ href: "/sales/leads", label: "All leads" }} empty="No leads yet." rows={[...leads].sort((a, b) => Number(b.created) - Number(a.created)).map((l) => ({ id: l.id, title: String(l.name), detail: `${l.company} · ${dayText(Number(l.created))}`, right: <Badge tone={toneOf(String(l.status))}>{l.status}</Badge>, href: `/sales/leads?id=${l.id}` }))} />
        <ListCard title="Recently updated customers" more={{ href: "/sales/accounts", label: "All accounts" }} empty="No accounts yet." rows={[...accounts].sort((a, b) => Number(b.updated ?? 0) - Number(a.updated ?? 0)).map((a) => ({ id: a.id, title: String(a.name), detail: `${a.segment} · ${a.owner}`, right: dayText(Number(a.updated ?? 0)), href: `/sales/accounts?id=${a.id}` }))} />
        <ListCard title="Upcoming customer visits" more={{ href: "/sales/visits", label: "All visits" }} empty="No visits planned." rows={visits.filter((v) => v.status === "Planned" && Number(v.day) >= 0).sort((a, b) => Number(a.day) - Number(b.day) || String(a.time).localeCompare(String(b.time))).map((v) => ({ id: v.id, title: String(v.name), detail: `${v.purpose} · ${v.rep}`, right: `${dayText(Number(v.day))} ${v.time}`, href: `/sales/visits?id=${v.id}` }))} />
        <ListCard title="Overdue follow-ups" more={{ href: "/sales/followups", label: "All follow-ups" }} empty="Nothing is overdue." rows={followups.filter((f) => f.status !== "Done" && Number(f.due) < 0).sort((a, b) => Number(a.due) - Number(b.due)).map((f) => ({ id: f.id, title: String(f.name), detail: String(f.owner), right: <span className="text-danger">{dayText(Number(f.due))}</span>, href: `/sales/followups?id=${f.id}` }))} />
        <ListCard title="Recent sales activities" more={{ href: "/sales/comms", label: "Customer Comms" }} empty="No activity yet." rows={[...comms.map((c) => ({ day: Number(c.day), id: c.id, title: `${c.channel}: ${c.name}`, detail: `${c.account} · ${c.owner}`, href: `/sales/comms?id=${c.id}` })), ...visits.filter((v) => v.status === "Completed").map((v) => ({ day: Number(v.day), id: v.id, title: `Visit completed: ${v.name}`, detail: `${v.purpose} · ${v.rep}`, href: `/sales/visits?id=${v.id}` }))].sort((a, b) => b.day - a.day).map((x) => ({ ...x, right: dayText(x.day) }))} />
        <ListCard title="Sales tasks due" more={{ href: "/sales/tasks", label: "All tasks" }} empty="No open tasks." rows={data.tasks.filter((t) => t.status !== "Done").sort((a, b) => Number(a.due) - Number(b.due)).map((t) => ({ id: t.id, title: String(t.name), detail: String(t.owner), right: dayText(Number(t.due)), href: `/sales/tasks?id=${t.id}` }))} />
      </div>
    </DashboardFrame>
  );
}
