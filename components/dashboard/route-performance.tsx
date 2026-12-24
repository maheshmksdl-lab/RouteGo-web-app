"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardHeader, Empty, Segmented } from "@/components/shared/ui";
import { useShell } from "@/components/layout/shell-context";
import type { ResolvedRange } from "@/lib/date-range";
import { daysAgo, formatDuration, formatKm, shortDate } from "@/lib/format";
import { before, inRange, mean, percentChange, sum, trendDays } from "@/lib/metrics";
import type { DayStat, Operations } from "@/lib/types";
import { cn } from "@/lib/utils";

const axis = { tick: { fill: "var(--ink-muted)", fontSize: 11 }, tickLine: false, axisLine: false } as const;
const tooltip = {
  contentStyle: { background: "var(--popover)", border: "1px solid var(--border-color)", borderRadius: 10, boxShadow: "var(--pop-shadow)", fontSize: 12 },
  labelStyle: { color: "var(--ink)", fontWeight: 600 },
  itemStyle: { color: "var(--ink-body)", padding: 0 },
} as const;

/** Long ranges are shown per week so the bars stay readable. */
function buckets(days: DayStat[]) {
  const size = days.length > 31 ? 7 : 1;
  const out = [];
  for (let end = days.length; end > 0; end -= size) {
    const group = days.slice(Math.max(0, end - size), end);
    const first = group[0];
    out.unshift({
      label: size === 1 ? shortDate(daysAgo(first.offset)) : `Wk ${shortDate(daysAgo(first.offset))}`,
      completed: sum(group, "completed"),
      pending: sum(group, "pending"),
      onTime: +mean(group, "onTimePct").toFixed(1),
    });
  }
  return out;
}

function Metric({ label, value, delta, unit, lowerIsBetter }: { label: string; value: string; delta: number; unit: string; lowerIsBetter?: boolean }) {
  const flat = Math.abs(delta) < 0.05;
  const good = delta > 0 !== Boolean(lowerIsBetter);
  return (
    <div className="bg-card px-4 py-3 sm:px-5">
      <dt className="text-[12px] text-ink-muted">{label}</dt>
      <dd>
        <span className="block text-[21px] leading-7 font-semibold text-ink">{value}</span>
        <span className={cn("text-[11.5px] font-medium", flat ? "text-ink-muted" : good ? "text-success" : "text-danger")}>
          {flat ? "No change" : `${delta > 0 ? "▲" : "▼"} ${Math.abs(delta).toFixed(1)}${unit}`}
        </span>
      </dd>
    </div>
  );
}

export function RoutePerformance({ ops, range }: { ops: Operations; range: ResolvedRange }) {
  const { showOnMap } = useShell();
  const [view, setView] = useState<"chart" | "table">("chart");
  const h = ops.history;
  const now = inRange(h, range);
  const prev = before(h, range);
  const data = buckets(trendDays(h, range));
  const onTime = mean(now, "onTimePct");
  const efficiency = mean(now, "efficiencyPct");
  const delayed = ops.routes.filter((r) => r.status === "delayed");
  const period = range.length < 7 ? "7 days to the end of the range" : range.label;
  const scrollToMap = () => document.getElementById("operations-map")?.scrollIntoView({ behavior: "smooth" });

  return (
    <Card id="performance" label="Route performance" className="scroll-mt-20">
      <CardHeader
        title="Route performance"
        subtitle={`Figures: ${range.label} · change ${range.compare}`}
        action={<Segmented label="Chart or table" value={view} onChange={setView} options={[{ value: "chart", label: "Charts" }, { value: "table", label: "Table" }]} />}
      />
      <dl className="grid grid-cols-2 gap-px border-y border-line bg-line md:grid-cols-5">
        <Metric label="On-time completion" value={`${onTime.toFixed(1)}%`} delta={onTime - mean(prev, "onTimePct")} unit=" pts" />
        <Metric label="Avg route duration" value={formatDuration(mean(now, "avgDurationMin"))} delta={percentChange(mean(now, "avgDurationMin"), mean(prev, "avgDurationMin"))} unit="%" lowerIsBetter />
        <Metric label="Avg distance" value={formatKm(mean(now, "avgDistanceKm"))} delta={percentChange(mean(now, "avgDistanceKm"), mean(prev, "avgDistanceKm"))} unit="%" lowerIsBetter />
        <Metric label="Route efficiency" value={`${efficiency.toFixed(1)}%`} delta={efficiency - mean(prev, "efficiencyPct")} unit=" pts" />
        <div className="col-span-2 bg-card md:col-span-1">
          <Metric label="Delayed routes" value={String(sum(now, "delayed"))} delta={percentChange(sum(now, "delayed"), sum(prev, "delayed"))} unit="%" lowerIsBetter />
        </div>
      </dl>

      <div className="grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,0.9fr)]">
        {view === "table" ? (
          <div className="max-h-72 overflow-auto lg:col-span-2">
            <table className="w-full text-[12.5px] tabular-nums">
              <thead className="sticky top-0 bg-card text-left text-ink-muted">
                <tr>
                  {["Date", "Completed", "Pending", "On time"].map((c) => (
                    <th key={c} scope="col" className="border-b border-line px-5 py-2 font-medium">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((d) => (
                  <tr key={d.label} className="border-b border-line-soft">
                    <th scope="row" className="px-5 py-1.5 text-left font-medium text-ink">{d.label}</th>
                    <td className="px-5">{d.completed}</td>
                    <td className="px-5">{d.pending}</td>
                    <td className="px-5">{d.onTime}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <>
            <figure className="min-w-0 p-4 sm:px-5">
              <figcaption className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-ink">
                  Completed vs pending <span className="font-normal text-ink-muted">· {period}</span>
                </span>
                <span className="flex gap-3 text-[11.5px] text-ink-body">
                  <span><span aria-hidden className="mr-1 inline-block size-2.5 rounded-sm bg-[var(--series-completed)]" />Completed</span>
                  <span><span aria-hidden className="mr-1 inline-block size-2.5 rounded-sm bg-[var(--series-pending)]" />Pending</span>
                </span>
              </figcaption>
              {range.end === 0 && (
                <p className="mb-1 text-[11.5px] text-ink-muted">Today excludes {ops.history[0].activeRoutes} routes still on the road.</p>
              )}
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
                    <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                    <XAxis dataKey="label" {...axis} minTickGap={16} />
                    <YAxis {...axis} allowDecimals={false} />
                    <Tooltip {...tooltip} cursor={{ fill: "var(--brand-10)" }} />
                    <Bar dataKey="completed" name="Completed" stackId="a" fill="var(--series-completed)" maxBarSize={28} stroke="var(--bg-card)" strokeWidth={1} isAnimationActive={false} />
                    <Bar dataKey="pending" name="Pending" stackId="a" fill="var(--series-pending)" maxBarSize={28} radius={[4, 4, 0, 0]} stroke="var(--bg-card)" strokeWidth={1} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </figure>
            <figure className="min-w-0 border-t border-line p-4 sm:px-5 lg:border-t-0 lg:border-l">
              <figcaption className="mb-2 text-[13px] font-semibold text-ink">
                On-time completion % <span className="font-normal text-ink-muted">· trend</span>
              </figcaption>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
                    <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                    <XAxis dataKey="label" {...axis} minTickGap={24} />
                    <YAxis {...axis} domain={[(min: number) => Math.floor(min - 3), (max: number) => Math.min(100, Math.ceil(max + 3))]} />
                    <Tooltip {...tooltip} formatter={(v) => `${v}%`} />
                    <Line dataKey="onTime" name="On time" stroke="var(--series-completed)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </figure>
          </>
        )}
        <div className="min-w-0 border-t border-line lg:border-t-0 lg:border-l">
          <h3 className="px-4 pt-4 pb-2 text-[13px] font-semibold text-ink sm:px-5">Delayed right now</h3>
          <ul>
            {delayed.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => {
                    showOnMap("route", r.id);
                    scrollToMap();
                  }}
                  className="block w-full px-4 py-2 text-left hover:bg-brand-surface sm:px-5"
                >
                  <span className="flex justify-between gap-2 text-[12.5px]">
                    <span className="font-semibold text-ink">{r.id}</span>
                    <span className="font-semibold text-danger">+{r.delayMin} min</span>
                  </span>
                  <span className="block truncate text-[12px] text-ink-muted">
                    {r.name} · {ops.drivers.find((d) => d.id === r.driverId)?.name}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {delayed.length === 0 && <Empty>Everything is on time.</Empty>}
        </div>
      </div>
    </Card>
  );
}
