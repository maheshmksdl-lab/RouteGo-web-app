"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Card, Empty, Segmented } from "@/components/shared/ui";
import type { Planning } from "@/hooks/use-planning";
import { formatClock, isoDate, longDate, shortDate } from "@/lib/format";
import { PLAN_META, routeMetrics } from "@/lib/planning/metrics";
import type { PlanRoute } from "@/lib/planning/types";
import { cn } from "@/lib/utils";
import { matches, NO_FILTERS, RouteFilters } from "./filters";
import { button, driverName, iconButton, input, Page, signalButton, StatusBadge, vehicleReg } from "./ui";

type View = "day" | "week" | "month";

const parse = (d: string) => new Date(`${d}T00:00`);
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const monday = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

function Event({ plan, route, compact }: { plan: Planning; route: PlanRoute; compact?: boolean }) {
  const end = routeMetrics(route).endMin;
  const meta = PLAN_META[route.status];
  const times = `${formatClock(route.startMin)} – ${formatClock(end)}`;
  return (
    <Link
      href={`/routes/${route.id}`}
      title={`${route.name} · ${driverName(plan, route.driverId)} · ${vehicleReg(plan, route.vehicleId)} · ${times} · ${meta.label}`}
      className={cn("block min-w-0 rounded-lg border border-line border-l-[3px] bg-card hover:bg-brand-surface", compact ? "px-1.5 py-0.5" : "px-3 py-2")}
      style={{ borderLeftColor: meta.color }}
    >
      <span className={cn("block truncate font-semibold text-ink", compact ? "text-[11px]" : "text-[12.5px]")}>{route.name}</span>
      {compact ? (
        <span className="sr-only">{`${driverName(plan, route.driverId)}, ${times}, ${meta.label}`}</span>
      ) : (
        <>
          <span className="block truncate text-[11.5px] text-ink-body">{times}</span>
          <span className="block truncate text-[11.5px] text-ink-muted">{driverName(plan, route.driverId)} · {vehicleReg(plan, route.vehicleId)}</span>
          <span className="mt-1 block"><StatusBadge status={route.status} /></span>
        </>
      )}
    </Link>
  );
}

export function ScheduleView({ plan }: { plan: Planning }) {
  const [view, setView] = useState<View>("week");
  const [cursor, setCursor] = useState(() => isoDate(new Date()));
  const [filters, setFilters] = useState(NO_FILTERS);
  const today = isoDate(new Date());
  const at = parse(cursor);
  const on = (d: string) => plan.routes.filter((r) => r.date === d && matches(r, filters)).sort((a, b) => a.startMin - b.startMin);

  const step = (n: number) => setCursor(isoDate(view === "month" ? new Date(at.getFullYear(), at.getMonth() + n, 1) : addDays(at, n * (view === "week" ? 7 : 1))));
  const weekStart = monday(at);
  const monthStart = monday(new Date(at.getFullYear(), at.getMonth(), 1));
  const heading =
    view === "day" ? longDate(at) : view === "week" ? `${shortDate(weekStart)} – ${shortDate(addDays(weekStart, 6))} ${addDays(weekStart, 6).getFullYear()}` : at.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const openDay = (d: string) => {
    setCursor(d);
    setView("day");
  };
  const dayRoutes = on(cursor);

  return (
    <Page title="Route schedule" subtitle="Click a route to open its details." actions={<Link className={signalButton} href={`/route-planner?date=${cursor}`}><Plus size={15} aria-hidden /> Schedule route</Link>}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={iconButton} aria-label={`Previous ${view}`} onClick={() => step(-1)}><ChevronLeft size={18} /></button>
          <button type="button" className={button} onClick={() => setCursor(today)}>Today</button>
          <button type="button" className={iconButton} aria-label={`Next ${view}`} onClick={() => step(1)}><ChevronRight size={18} /></button>
          <input type="date" aria-label="Go to date" className={cn(input, "w-40")} value={cursor} onChange={(e) => e.target.value && setCursor(e.target.value)} />
          <h2 aria-live="polite" className="text-[15px] font-semibold text-ink">{heading}</h2>
        </div>
        <Segmented label="Calendar view" value={view} onChange={setView} options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }]} />
      </div>
      <RouteFilters plan={plan} value={filters} onChange={setFilters} />

      {view === "day" && (
        <Card label="Day view" className="p-3 sm:p-4">
          {!dayRoutes.length && <Empty>No routes on this day.</Empty>}
          <ul className="space-y-2">
            {dayRoutes.map((r) => {
              // Bar position on a 6 AM – 10 PM scale.
              const left = Math.max(0, (r.startMin - 360) / 960);
              const width = Math.min(1 - left, (routeMetrics(r).endMin - r.startMin) / 960);
              return (
                <li key={r.id} className="grid items-center gap-2 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
                  <Event plan={plan} route={r} />
                  <div aria-hidden className="relative hidden h-7 rounded-md bg-muted md:block">
                    <span className="absolute inset-y-1 rounded" style={{ left: `${left * 100}%`, width: `${Math.max(2, width * 100)}%`, background: PLAN_META[r.status].color }} />
                  </div>
                </li>
              );
            })}
          </ul>
          {dayRoutes.length > 0 && (
            <div aria-hidden className="mt-1 hidden grid-cols-[300px_minmax(0,1fr)] gap-2 text-[11px] text-ink-muted md:grid">
              <span />
              <span className="flex justify-between"><span>6 AM</span><span>10 AM</span><span>2 PM</span><span>6 PM</span><span>10 PM</span></span>
            </div>
          )}
        </Card>
      )}

      {view === "week" && (
        <div className="grid gap-2 md:grid-cols-4 xl:grid-cols-7">
          {Array.from({ length: 7 }, (_, i) => isoDate(addDays(weekStart, i))).map((d) => (
            <Card key={d} label={longDate(parse(d))} className={cn("p-2", d === today && "border-brand")}>
              <button type="button" onClick={() => openDay(d)} className="mb-1.5 w-full rounded px-1 text-left text-[12px] font-semibold text-ink hover:underline">
                {parse(d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric" })}{d === today ? " · Today" : ""}
              </button>
              <div className="space-y-1.5">
                {on(d).map((r) => <Event key={r.id} plan={plan} route={r} />)}
                {!on(d).length && <p className="px-1 py-2 text-[11.5px] text-ink-muted">No routes</p>}
              </div>
            </Card>
          ))}
        </div>
      )}

      {view === "month" && (
        <Card label="Month view" className="overflow-hidden">
          <div aria-hidden className="grid grid-cols-7 border-b border-line text-center text-[11.5px] font-semibold text-ink-muted">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="py-1.5">{d}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-px bg-line">
            {Array.from({ length: 42 }, (_, i) => addDays(monthStart, i)).map((date) => {
              const d = isoDate(date);
              const list = on(d);
              return (
                <div key={d} className={cn("min-h-16 min-w-0 bg-card p-1 sm:min-h-24", date.getMonth() !== at.getMonth() && "opacity-45")}>
                  <button type="button" onClick={() => openDay(d)} aria-label={`${longDate(date)}, ${list.length} routes`} className={cn("flex size-6 items-center justify-center rounded-full text-[12px] font-medium hover:bg-brand-10", d === today && "bg-brand text-primary-foreground hover:bg-brand-press")}>
                    {date.getDate()}
                  </button>
                  <div className="hidden space-y-0.5 sm:block">
                    {list.slice(0, 2).map((r) => <Event key={r.id} plan={plan} route={r} compact />)}
                    {list.length > 2 && <button type="button" onClick={() => openDay(d)} className="rounded px-1 text-[11px] font-medium text-brand-depth">+{list.length - 2} more</button>}
                  </div>
                  {list.length > 0 && <p aria-hidden className="text-center text-[11px] font-semibold text-brand-depth sm:hidden">{list.length}</p>}
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </Page>
  );
}
