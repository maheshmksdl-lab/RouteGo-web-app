"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { button, primaryButton } from "@/components/planning/ui";
import { DateRangePicker } from "@/components/dashboard/date-range-picker";
import { Card, CardHeader } from "@/components/shared/ui";
import { KpiCard, type Kpi } from "@/components/shared/kpi-card";
import { longDate } from "@/lib/format";
import { CURRENT_USER } from "@/lib/mock-data/workspaces";
import { cn } from "@/lib/utils";

export interface Action {
  label: string;
  icon: LucideIcon;
  href?: string;
  onClick?: () => void;
}

export function DashboardFrame({ subtitle, actions, kpis, children }: { subtitle: string; actions: Action[]; kpis: Kpi[]; children: ReactNode }) {
  const hour = new Date().getHours();
  return (
    <div className="mx-auto w-full max-w-[1680px] space-y-4 px-3 py-4 sm:px-5 lg:px-6 lg:py-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[22px] leading-8 font-semibold tracking-[-0.015em] text-ink sm:text-[25px]">
            {hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"}, {CURRENT_USER.firstName}
          </h1>
          <p className="text-[13.5px] text-ink-muted">
            {longDate(new Date())} · {subtitle}
          </p>
        </div>
        <DateRangePicker />
      </div>
      <div role="group" aria-label="Quick actions" className="flex flex-wrap gap-2">
        {actions.map((a, i) => {
          const cls = i === 0 ? primaryButton : button;
          const body = (
            <>
              <a.icon size={15} aria-hidden /> {a.label}
            </>
          );
          return a.href ? (
            <Link key={a.label} href={a.href} className={cls}>
              {body}
            </Link>
          ) : (
            <button key={a.label} type="button" className={cls} onClick={a.onClick}>
              {body}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-4">
        {kpis.map((k) => (
          <KpiCard key={k.key} kpi={k} />
        ))}
      </div>
      {children}
      <p className="text-center text-[11.5px] text-ink-muted">Prototype · all records, positions and performance figures shown are demo data.</p>
    </div>
  );
}

export interface Row {
  id: string;
  title: string;
  detail: string;
  right?: ReactNode;
  href: string;
}

export function ListCard({ title, subtitle, rows, empty, more, max = 6 }: { title: string; subtitle?: string; rows: Row[]; empty: string; more?: { href: string; label: string }; max?: number }) {
  return (
    <Card label={title} className="flex flex-col">
      <CardHeader title={title} subtitle={subtitle} action={more && <Link href={more.href} className="text-[12px] font-semibold text-brand-depth hover:underline">{more.label}</Link>} />
      <ul className="flex-1">
        {rows.slice(0, max).map((r) => (
          <li key={r.id} className="border-t border-line-soft">
            <Link href={r.href} className="flex items-center gap-3 px-4 py-2 hover:bg-brand-surface sm:px-5">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-semibold text-ink">{r.title}</span>
                <span className="block truncate text-[11.5px] text-ink-muted">{r.detail}</span>
              </span>
              {r.right && <span className="shrink-0 text-[11.5px] text-ink-body">{r.right}</span>}
            </Link>
          </li>
        ))}
      </ul>
      {!rows.length && <p className="px-5 pb-4 text-[12.5px] text-ink-muted">{empty}</p>}
    </Card>
  );
}

const axis = { tick: { fontSize: 11, fill: "var(--ink-muted)" }, tickLine: false, axisLine: false } as const;

/** One or two series of bars with a legend and tooltip. */
export function BarsCard({ title, subtitle, data, series, money, className }: { title: string; subtitle: string; data: { label: string; a: number; b?: number }[]; series: [string, string?]; money?: (n: number) => string; className?: string }) {
  const keys = series.filter(Boolean) as string[];
  return (
    <Card label={title} className={cn("min-w-0", className)}>
      <CardHeader
        title={title}
        subtitle={subtitle}
        action={
          keys.length > 1 && (
            <span className="flex gap-3 text-[11.5px] text-ink-body">
              {keys.map((k, i) => (
                <span key={k}>
                  <span aria-hidden className={cn("mr-1 inline-block size-2.5 rounded-sm", i ? "bg-[var(--series-pending)]" : "bg-[var(--series-completed)]")} />
                  {k}
                </span>
              ))}
            </span>
          )
        }
      />
      <div className="h-56 px-3 pb-3">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: money ? 12 : -24 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" {...axis} minTickGap={2} />
            <YAxis {...axis} allowDecimals={false} tickFormatter={money} />
            <Tooltip cursor={{ fill: "var(--brand-10)" }} formatter={money ? (v) => money(Number(v)) : undefined} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border-color)", borderRadius: 8, fontSize: 12 }} />
            <Bar dataKey="a" name={series[0]} fill="var(--series-completed)" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
            {series[1] && <Bar dataKey="b" name={series[1]} fill="var(--series-pending)" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
