"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus, type LucideIcon } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge, Card, CardHeader, Empty } from "@/components/shared/ui";
import { button, iconButton, Page, signalButton, TextLink } from "@/components/planning/ui";
import { formatDate, isoDate } from "@/lib/format";
import type { Tone } from "@/lib/route-meta";
import { cn } from "@/lib/utils";

export const rowButton = "inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12px] font-semibold text-brand-depth hover:bg-brand-10 disabled:pointer-events-none disabled:opacity-40";

export function AddLink({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className={signalButton}>
      <Plus size={15} aria-hidden /> {children}
    </Link>
  );
}

export const TONE: Record<string, Tone> = {
  available: "success", active: "success", delivered: "success", completed: "success", done: "success", resolved: "success",
  "on-route": "info", "in-use": "info", "in-transit": "info", "in-progress": "info", assigned: "info", invited: "info", scheduled: "neutral", pending: "neutral", todo: "neutral",
  break: "warning", maintenance: "warning", "off-duty": "neutral", leave: "warning", high: "warning", urgent: "danger", failed: "danger", delayed: "danger", overdue: "danger",
  cancelled: "neutral", inactive: "neutral", disabled: "neutral", low: "neutral", normal: "neutral", draft: "warning",
};
export const words = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, " ") : "—");
export const Status = ({ value, label }: { value: string; label?: string }) => <Badge tone={TONE[value] ?? "neutral"}>{label ?? words(value)}</Badge>;
export const options = (list: string[]) => list.map((v) => ({ value: v, label: words(v) }));
export const dateText = formatDate;

export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-4 gap-y-2.5 px-4 pb-4 text-[13px] sm:grid-cols-2 sm:px-5">
      {items.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-[11.5px] text-ink-muted">{k}</dt>
          <dd className="break-words text-ink">{v === "" || v === null || v === undefined ? "—" : v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Panel({ title, subtitle, action, children, className }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Card label={title} className={className}>
      <CardHeader title={title} subtitle={subtitle} action={action} />
      {children}
    </Card>
  );
}

/** A compact linked list inside a panel. */
export function Rows({ rows, empty, max = 8 }: { rows: { key: string; title: ReactNode; detail?: ReactNode; end?: ReactNode; href?: string }[]; empty: string; max?: number }) {
  const [all, setAll] = useState(false);
  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <>
      <ul className="border-t border-line">
        {(all ? rows : rows.slice(0, max)).map((r) => {
          const inner = (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-semibold text-ink">{r.title}</span>
                {r.detail && <span className="block truncate text-[12px] text-ink-muted">{r.detail}</span>}
              </span>
              {r.end && <span className="shrink-0 text-[12px] text-ink-body">{r.end}</span>}
            </>
          );
          const cls = "flex w-full items-center gap-3 border-b border-line-soft px-4 py-2.5 sm:px-5";
          return <li key={r.key}>{r.href ? <Link href={r.href} className={cn(cls, "hover:bg-brand-surface")}>{inner}</Link> : <div className={cls}>{inner}</div>}</li>;
        })}
      </ul>
      {rows.length > max && <button type="button" className="px-5 py-2.5 text-[12px] font-semibold text-brand-depth" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${rows.length}`}</button>}
    </>
  );
}

export function NotFound({ noun, href }: { noun: string; href: string }) {
  return (
    <Page title={`${noun} not found`} subtitle="It may have been deleted, or belong to another workspace.">
      <Card className="p-8 text-center text-[13px]"><TextLink href={href}>Back to the list</TextLink></Card>
    </Page>
  );
}

export const BackLink = ({ href, children }: { href: string; children: string }) => (
  <Link href={href} className={button}><ChevronLeft size={14} aria-hidden /> {children}</Link>
);

export function IconStat({ icon: Icon, label, value, hint, href }: { icon: LucideIcon; label: string; value: ReactNode; hint?: string; href?: string }) {
  const body = (
    <>
      <span className="flex items-center gap-2.5">
        <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand-depth"><Icon size={17} /></span>
        <span className="min-w-0 text-[12.5px] leading-4 font-medium text-ink-body">{label}</span>
      </span>
      <span className="text-[24px] leading-8 font-semibold text-ink">{value}</span>
      {hint && <span className="text-[11.5px] leading-4 text-ink-muted">{hint}</span>}
    </>
  );
  const cls = "flex min-w-0 flex-col gap-1.5 rounded-xl border border-line bg-card p-3.5 shadow-card";
  return href ? <Link href={href} className={cn(cls, "hover:border-brand-soft hover:shadow-pop")}>{body}</Link> : <div className={cls}>{body}</div>;
}
export const StatGrid = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{children}</div>;

const PALETTE = ["var(--series-completed)", "var(--series-pending)", "var(--route-completed)", "var(--route-delayed)", "var(--brand-soft)"];
const tooltip = { background: "var(--popover)", border: "1px solid var(--border-color)", borderRadius: 8, fontSize: 12, color: "var(--ink)" };

export function Bars({ title, data, series = ["value"], subtitle }: { title: string; subtitle?: string; data: Record<string, string | number>[]; series?: string[] }) {
  return (
    <Panel title={title} subtitle={subtitle}>
      {data.length ? (
        <div className="px-2 pb-3" role="img" aria-label={`${title}: ${data.map((d) => `${d.name} ${series.map((s) => d[s]).join("/")}`).join(", ")}`}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data}>
              <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--ink-muted)" }} interval="preserveStartEnd" />
              <YAxis width={36} tick={{ fontSize: 11, fill: "var(--ink-muted)" }} allowDecimals={false} />
              <Tooltip contentStyle={tooltip} cursor={{ fill: "var(--brand-10)" }} />
              {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
              {series.map((s, i) => <Bar key={s} dataKey={s} name={s === "value" ? title : s} fill={PALETTE[i % PALETTE.length]} radius={[4, 4, 0, 0]} maxBarSize={32} />)}
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : <Empty>No data for this selection.</Empty>}
    </Panel>
  );
}

export function Donut({ title, data }: { title: string; data: { name: string; value: number }[] }) {
  const total = data.reduce((n, d) => n + d.value, 0);
  return (
    <Panel title={title}>
      {total ? (
        <div className="flex flex-wrap items-center justify-center gap-4 px-4 pb-4">
          <div aria-hidden className="size-44">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={2}>
                  {data.map((d, i) => <Cell key={d.name} fill={PALETTE[i % PALETTE.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltip} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="space-y-1 text-[12.5px]">
            {data.map((d, i) => (
              <li key={d.name} className="flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />{d.name}<b className="ml-auto pl-4 text-ink">{d.value}</b></li>
            ))}
          </ul>
        </div>
      ) : <Empty>No data for this selection.</Empty>}
    </Panel>
  );
}

export function MonthCalendar({ events, onDay, selected }: { events: { date: string; label: string }[]; selected: string; onDay: (date: string) => void }) {
  const [month, setMonth] = useState(() => new Date(`${selected}T00:00`));
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - ((first.getDay() + 6) % 7));
  const step = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  return (
    <Card label="Calendar" className="overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2">
        <button type="button" className={iconButton} aria-label="Previous month" onClick={() => step(-1)}><ChevronLeft size={18} /></button>
        <h2 aria-live="polite" className="text-[14px] font-semibold text-ink">{month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h2>
        <button type="button" className={iconButton} aria-label="Next month" onClick={() => step(1)}><ChevronRight size={18} /></button>
      </div>
      <div className="grid grid-cols-7 gap-px border-t border-line bg-line">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="bg-card py-1 text-center text-[11px] font-semibold text-ink-muted">{d}</span>)}
        {Array.from({ length: 42 }, (_, i) => {
          const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
          const iso = isoDate(day);
          const list = events.filter((e) => e.date === iso);
          return (
            <button key={iso} type="button" aria-pressed={iso === selected} aria-label={`${dateText(iso)}, ${list.length} entries`} onClick={() => onDay(iso)} className={cn("min-h-14 min-w-0 bg-card p-1 text-left align-top hover:bg-brand-surface sm:min-h-20", iso === selected && "bg-brand-surface ring-2 ring-brand ring-inset", day.getMonth() !== month.getMonth() && "opacity-45")}>
              <span className="text-[12px] font-medium text-ink">{day.getDate()}</span>
              {list.slice(0, 2).map((e, k) => <span key={k} className="hidden truncate text-[11px] text-ink-body sm:block">{e.label}</span>)}
              {list.length > 0 && <span className="block text-[11px] font-semibold text-brand-depth">{list.length > 2 ? `+${list.length - 2}` : ""}<span className="sm:hidden">{list.length <= 2 ? list.length : ""}</span></span>}
            </button>
          );
        })}
      </div>
    </Card>
  );
}
