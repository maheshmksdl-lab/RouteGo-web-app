"use client";

import Link from "next/link";
import { button } from "@/components/planning/ui";
import type { BizData, Rec } from "@/lib/biz/types";
import { dayText } from "@/lib/biz/dates";
import { PRIORITIES, LEAD_STATUS, REPS, SEGMENTS } from "@/lib/biz/sales-data";
import { formatMoney } from "@/lib/format";
import { OpsMap, type MapPoint } from "./ops-map";

const km = (a: Rec, b: Rec) => Math.hypot((Number(a.lat) - Number(b.lat)) * 111, (Number(a.lng) - Number(b.lng)) * 106);
const initials = (s: string) => s.split(" ").map((w) => w[0]).slice(0, 2).join("");
const PRIORITY_COLOR: Record<string, string> = { High: "#991b1b", Medium: "#1a73e8", Low: "#374151" };

export function SalesMap({ data, tall }: { data: BizData; tall?: boolean }) {
  const account = new Map(data.accounts.map((a) => [a.name, a]));
  const upcoming = data.visits.filter((v) => (v.status === "Planned" || v.status === "In progress") && Number(v.day) >= 0 && Number(v.day) <= 7);
  // New or contacted leads within 2 km of today's visits.
  const today = upcoming.filter((v) => v.day === 0);
  const nearby = new Set(data.leads.filter((l) => (l.status === "New" || l.status === "Contacted") && today.some((v) => km(v, l) <= 2)).map((l) => l.id));

  const points: MapPoint[] = [
    ...data.accounts.map((a) => ({
      id: a.id, layer: "accounts", lat: Number(a.lat), lng: Number(a.lng), title: String(a.name), short: String(a.priority)[0], color: PRIORITY_COLOR[String(a.priority)] ?? "#374151", status: `${a.priority} priority`, href: `/sales/accounts?id=${a.id}`,
      tags: { segment: String(a.segment), rep: String(a.owner), territory: String(a.territory), priority: String(a.priority), followUp: String(a.followUp) },
      lines: [["Segment", String(a.segment)], ["Owner", String(a.owner)], ["Territory", String(a.territory)], ["Follow-up", String(a.followUp)], ["Last visit", dayText(Number(a.lastVisit ?? 0))]] as [string, string][],
    })),
    ...data.leads.map((l) => ({
      id: l.id, layer: nearby.has(l.id) ? "nearby" : "leads", lat: Number(l.lat), lng: Number(l.lng), title: `${l.name} · ${l.company}`, short: "L", color: nearby.has(l.id) ? "#10b981" : "#065f46", square: true, status: String(l.status), href: `/sales/leads?id=${l.id}`,
      tags: { status: String(l.status), rep: String(l.owner), territory: String(l.territory), followUp: String(l.followUp) },
      lines: [["Company", String(l.company)], ["Rating", String(l.rating)], ["Owner", String(l.owner)], ["Territory", String(l.territory)], ["Follow-up", String(l.followUp)]] as [string, string][],
    })),
    ...data.deals.filter((d) => !String(d.stage).startsWith("Closed") && account.has(d.account)).map((d) => {
      const a = account.get(d.account)!;
      return {
        id: d.id, layer: "deals", lat: Number(a.lat) + 0.0022, lng: Number(a.lng) + 0.0022, title: String(d.name), short: "₹", color: "#174ea6", status: String(d.stage), href: `/sales/deals?id=${d.id}`,
        tags: { segment: String(a.segment), rep: String(d.owner), territory: String(a.territory), priority: String(a.priority) },
        lines: [["Account", String(d.account)], ["Amount", formatMoney(Number(d.amount))], ["Probability", `${d.probability}%`], ["Owner", String(d.owner)]] as [string, string][],
      };
    }),
    ...upcoming.map((v) => ({
      id: v.id, layer: "visits", lat: Number(v.lat) - 0.0022, lng: Number(v.lng) - 0.0022, title: `Visit: ${v.name}`, short: "V", color: "#1a73e8", square: true, status: String(v.status), href: `/sales/visits?id=${v.id}`,
      tags: { rep: String(v.rep), territory: String(v.territory) },
      lines: [["When", `${dayText(Number(v.day))} ${v.time}`], ["Representative", String(v.rep)], ["Purpose", String(v.purpose)]] as [string, string][],
    })),
    ...data.reps.filter((r) => r.status === "Active").map((r) => ({
      id: r.id, layer: "reps", lat: Number(r.lat), lng: Number(r.lng), title: String(r.name), short: initials(String(r.name)), color: "#1f2430", status: "Active", href: `/sales/visits`,
      tags: { rep: String(r.name), territory: String(r.territory) },
      lines: [["Near", String(r.territory)], ["Visits today", String(data.visits.filter((v) => v.day === 0 && v.rep === r.name).length)], ["Position", "Demo, not live GPS"]] as [string, string][],
    })),
  ];

  return (
    <OpsMap
      id="sales-map"
      title="Sales map"
      subtitle="Accounts, leads, deals, visits and representatives across your territories"
      tall={tall}
      points={points}
      areas={data.territories.map((t) => ({ name: String(t.name), lat: Number(t.lat), lng: Number(t.lng), radiusKm: Number(t.radiusKm) }))}
      layers={[{ id: "accounts", label: "Customers", color: "#991b1b" }, { id: "leads", label: "Leads", color: "#065f46" }, { id: "nearby", label: "Nearby prospects", color: "#10b981" }, { id: "deals", label: "Opportunities", color: "#174ea6" }, { id: "visits", label: "Upcoming visits", color: "#1a73e8" }, { id: "reps", label: "Representatives", color: "#1f2430" }]}
      filters={[
        { key: "segment", label: "Segment", values: SEGMENTS },
        { key: "status", label: "Lead status", values: LEAD_STATUS },
        { key: "rep", label: "Representative", values: REPS },
        { key: "territory", label: "Territory", values: data.territories.map((t) => String(t.name)) },
        { key: "priority", label: "Priority", values: PRIORITIES },
        { key: "followUp", label: "Follow-up", values: ["Up to date", "Due", "Overdue"] },
      ]}
      actions={(p) => (p.layer === "accounts" ? <Link href={`/sales/visits?new=1&account=${encodeURIComponent(p.title)}`} className={button}>Schedule visit</Link> : null)}
    />
  );
}
