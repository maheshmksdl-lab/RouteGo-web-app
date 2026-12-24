"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Sparkles } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { Card, CardHeader, Empty, Segmented } from "@/components/shared/ui";
import type { Planning } from "@/hooks/use-planning";
import { PREFS, formatDuration, formatKm, formatMoney, isoDate } from "@/lib/format";
import { fromTime, operatingCost, routeMetrics, toTime } from "@/lib/planning/metrics";
import { DEFAULT_CONSTRAINTS, metricOptions, OBJECTIVES, optimize, violations, type Constraints, type Objective } from "@/lib/planning/optimize";
import type { PlanRoute } from "@/lib/planning/types";
import type { Place } from "@/lib/types";
import { cn } from "@/lib/utils";
import { toMapRoute } from "./map-routes";
import { RouteMap } from "./route-map";
import { button, driverName, Field, input, Page, Pick, primaryButton, signalButton, Stats, TextLink, vehicleReg } from "./ui";

const MODES = [
  { value: "van", label: "Van", minPerKm: 2.6 },
  { value: "car", label: "Car", minPerKm: 2.3 },
  { value: "bike", label: "Two-wheeler", minPerKm: 2 },
  { value: "truck", label: "Truck", minPerKm: 3.2 },
];
const COLORS = ["#1a73e8", "#065f46", "#991b1b", "#174ea6", "#374151", "#10b981"];

interface Result {
  before: PlanRoute[];
  after: PlanRoute[];
  constraints: Constraints;
  minPerKm: number;
  objective: Objective;
  applied: boolean;
}

function Check_({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-8 cursor-pointer items-center gap-2 text-[12.5px] text-ink-body">
      <input type="checkbox" className="size-4 shrink-0 accent-[var(--brand)]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="min-w-0">{label}</span>
    </label>
  );
}

export function OptimizeView({ plan, ids }: { plan: Planning; ids: string[] }) {
  const router = useRouter();
  const first = plan.routes.find((r) => r.id === ids[0]);
  const [date, setDate] = useState(first?.date ?? isoDate(new Date()));
  const [selected, setSelected] = useState<string[]>(() => ids.filter((id) => plan.routes.some((r) => r.id === id)));
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("__keep");
  const [mode, setMode] = useState("van");
  const [drivers, setDrivers] = useState<string[]>([]);
  const [vehicles, setVehicles] = useState<string[]>([]);
  const [objective, setObjective] = useState<Objective>("distance");
  const [c, setC] = useState<Constraints>(() => ({ ...DEFAULT_CONSTRAINTS, maxDurationMin: PREFS.maxRouteHours * 60 }));
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [view, setView] = useState<"after" | "before">("after");

  const eligible = plan.routes.filter((r) => r.date === date && r.status !== "completed" && r.status !== "cancelled" && r.stops.length);
  const chosen = eligible.filter((r) => selected.includes(r.id));
  const ops = plan.ops!;
  const places: Place[] = [ops.depot, ...ops.areas];
  const model = (id: string | null) => ops.vehicles.find((v) => v.id === id)?.model;
  const freeVehicles = ops.vehicles.filter((v) => !c.availability || v.status !== "maintenance");
  const reset = () => setResult(null);
  const patch = (p: Partial<Constraints>) => {
    setC({ ...c, ...p });
    reset();
  };
  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  function run() {
    if (!chosen.length) return void toast.error("Select at least one route");
    if (objective === "balance" && chosen.length < 2) return void toast.error("Select two or more routes to balance workload");
    if (chosen.reduce((n, r) => n + r.stops.length, 0) < 2) return void toast.error("At least two stops are needed");
    // Fill empty assignments from the chosen drivers and vehicles, then apply location overrides.
    const spareDrivers = drivers.filter((d) => !chosen.some((r) => r.driverId === d));
    const spareVehicles = vehicles.filter((v) => !chosen.some((r) => r.vehicleId === v));
    const before = chosen.map((r) => ({
      ...r,
      driverId: r.driverId ?? spareDrivers.shift() ?? null,
      vehicleId: r.vehicleId ?? spareVehicles.shift() ?? null,
      start: places.find((p) => p.name === start) ?? r.start,
      end: end === "__keep" ? r.end : (places.find((p) => p.name === end) ?? null),
    }));
    const minPerKm = MODES.find((x) => x.value === mode)!.minPerKm;
    setRunning(true);
    // Let the busy state paint before the search runs.
    setTimeout(() => {
      const after = optimize(before, objective, c, minPerKm, model);
      setResult({ before, after, constraints: c, minPerKm, objective, applied: false });
      setView("after");
      setRunning(false);
      toast.success("Demo optimization finished");
    }, 450);
  }

  const totals = (list: PlanRoute[], r: Result) => {
    const ms = list.map((x) => routeMetrics(x, metricOptions(r.constraints, r.minPerKm)));
    const km = +ms.reduce((n, x) => n + x.distanceKm, 0).toFixed(1);
    const min = ms.reduce((n, x) => n + x.totalMin, 0);
    const travel = ms.reduce((n, x) => n + x.travelMin, 0);
    const service = ms.reduce((n, x) => n + x.serviceMin, 0);
    return { km, min, cost: operatingCost(km, min), stops: list.reduce((n, x) => n + x.stops.length, 0), efficiency: min ? Math.round((service / (service + travel + ms.reduce((n, x) => n + x.waitMin, 0))) * 100) : 0, onTime: Math.round(ms.reduce((n, x) => n + x.onTimePct, 0) / ms.length), rows: ms };
  };
  const a = result && totals(result.before, result);
  const b = result && totals(result.after, result);
  const issues = result ? violations(result.after, result.constraints, result.minPerKm, model) : [];
  const shown = result ? (view === "after" ? result.after : result.before) : chosen;
  const changed = result !== null && result.after.some((r, i) => r.stops.map((s) => s.id).join() !== result.before[i].stops.map((s) => s.id).join());
  const delta = (before: number, after: number, fmt: (n: number) => string) => (before === after ? "No change" : `${fmt(Math.abs(before - after))} ${after < before ? "saved" : "more"}`);

  return (
    <Page title="Route optimization" subtitle="Demo optimizer running in your browser on straight-line estimates. No routing or optimization service is connected.">
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card label="Routes to optimize">
            <CardHeader title="Routes" subtitle="Select one or more routes from a date" />
            <div className="space-y-3 px-4 pb-4 sm:px-5">
              <Field label="Optimization date">{(id) => <input id={id} type="date" className={input} value={date} onChange={(e) => { setDate(e.target.value); setSelected([]); reset(); }} />}</Field>
              <div className="max-h-52 space-y-0.5 overflow-y-auto rounded-lg border border-line px-2 py-1 scrollbar-thin">
                {eligible.map((r) => (
                  <Check_ key={r.id} label={`${r.name} · ${r.stops.length} stops · ${driverName(plan, r.driverId)}`} checked={selected.includes(r.id)} onChange={() => { setSelected(toggle(selected, r.id)); reset(); }} />
                ))}
                {!eligible.length && <p className="py-3 text-center text-[12.5px] text-ink-muted">No open routes on this date. <TextLink href="/route-planner">Plan one</TextLink>.</p>}
              </div>
              <p className="text-[12px] font-medium text-ink">{chosen.length} routes · {chosen.reduce((n, r) => n + r.stops.length, 0)} stops selected</p>
              <Field label="Start location">{(id) => <Pick id={id} label="Start location" value={start} onChange={(v) => { setStart(v); reset(); }} options={[{ value: "", label: "Keep each route's start" }, ...places.map((p) => ({ value: p.name, label: p.name }))]} />}</Field>
              <Field label="End location">{(id) => <Pick id={id} label="End location" value={end} onChange={(v) => { setEnd(v); reset(); }} options={[{ value: "__keep", label: "Keep each route's end" }, { value: "", label: "At the last stop" }, ...places.map((p) => ({ value: p.name, label: p.name }))]} />}</Field>
              <Field label="Travel mode">{(id) => <Pick id={id} label="Travel mode" value={mode} onChange={(v) => { setMode(v); reset(); }} options={MODES} />}</Field>
              <details className="rounded-lg border border-line px-3 py-2">
                <summary className="cursor-pointer text-[12.5px] font-medium text-ink">Drivers for unassigned routes ({drivers.length})</summary>
                <div className="mt-1 max-h-40 overflow-y-auto">
                  {ops.drivers.filter((d) => d.status === "available" || d.status === "on-route").map((d) => <Check_ key={d.id} label={d.name} checked={drivers.includes(d.id)} onChange={() => { setDrivers(toggle(drivers, d.id)); reset(); }} />)}
                </div>
              </details>
              <details className="rounded-lg border border-line px-3 py-2">
                <summary className="cursor-pointer text-[12.5px] font-medium text-ink">Available vehicles ({vehicles.length} chosen of {freeVehicles.length})</summary>
                <div className="mt-1 max-h-40 overflow-y-auto">
                  {freeVehicles.map((v) => <Check_ key={v.id} label={`${v.reg} · ${v.model}`} checked={vehicles.includes(v.id)} onChange={() => { setVehicles(toggle(vehicles, v.id)); reset(); }} />)}
                </div>
              </details>
            </div>
          </Card>

          <Card label="Objective">
            <CardHeader title="Objective" />
            <div role="radiogroup" aria-label="Optimization objective" className="space-y-1.5 px-4 pb-4 sm:px-5">
              {OBJECTIVES.map((o) => (
                <button key={o.value} type="button" role="radio" aria-checked={objective === o.value} onClick={() => { setObjective(o.value); reset(); }} className={cn("flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left", objective === o.value ? "border-brand bg-brand-surface" : "border-line hover:border-brand-soft")}>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-ink">{o.label}</span>
                    <span className="block text-[11.5px] text-ink-muted">{o.hint}</span>
                  </span>
                  {objective === o.value && <Check size={16} aria-hidden className="shrink-0 text-brand-depth" />}
                </button>
              ))}
            </div>
          </Card>

          <Card label="Constraints">
            <CardHeader title="Constraints" />
            <div className="space-y-1 px-4 pb-4 sm:px-5">
              <Check_ label="Vehicle capacity" checked={c.capacity} onChange={(v) => patch({ capacity: v })} />
              <div className="flex items-center gap-2">
                <div className="flex-1"><Check_ label="Maximum route duration (hours)" checked={c.maxDuration} onChange={(v) => patch({ maxDuration: v })} /></div>
                <input type="number" min={1} max={24} aria-label="Maximum route duration in hours" disabled={!c.maxDuration} className={cn(input, "w-20")} value={c.maxDurationMin / 60} onChange={(e) => patch({ maxDurationMin: Math.max(1, Number(e.target.value)) * 60 })} />
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1"><Check_ label="Maximum distance (km)" checked={c.maxDistance} onChange={(v) => patch({ maxDistance: v })} /></div>
                <input type="number" min={1} aria-label="Maximum distance in kilometres" disabled={!c.maxDistance} className={cn(input, "w-20")} value={c.maxDistanceKm} onChange={(e) => patch({ maxDistanceKm: Math.max(1, Number(e.target.value)) })} />
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1"><Check_ label="Driver working hours end" checked={c.workingHours} onChange={(v) => patch({ workingHours: v })} /></div>
                <input type="time" aria-label="Driver shift end" disabled={!c.workingHours} className={cn(input, "w-28")} value={toTime(c.shiftEndMin)} onChange={(e) => patch({ shiftEndMin: fromTime(e.target.value) ?? c.shiftEndMin })} />
              </div>
              <Check_ label="30-minute break after 4 hours" checked={c.breaks} onChange={(v) => patch({ breaks: v })} />
              <Check_ label="Customer time windows" checked={c.windows} onChange={(v) => patch({ windows: v })} />
              <Check_ label="Include service duration" checked={c.service} onChange={(v) => patch({ service: v })} />
              <Check_ label="Serve priority stops early" checked={c.priority} onChange={(v) => patch({ priority: v })} />
              <Check_ label="Exclude vehicles in maintenance" checked={c.availability} onChange={(v) => patch({ availability: v })} />
              <button type="button" className={cn(signalButton, "mt-2 w-full")} disabled={running} onClick={run}>
                <Sparkles size={15} aria-hidden /> {running ? "Optimizing…" : "Run demo optimization"}
              </button>
            </div>
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <Card label="Route sequences on map" className="overflow-hidden">
            <CardHeader
              title={result ? (view === "after" ? "Optimized sequence" : "Original sequence") : "Selected routes"}
              subtitle="Lines join stops directly; they do not follow roads once an order changes."
              action={result && <Segmented label="Sequence shown" value={view} onChange={setView} options={[{ value: "after", label: "Optimized" }, { value: "before", label: "Original" }]} />}
            />
            <RouteMap className="h-[360px] sm:h-[460px]" routes={shown.map((r, i) => toMapRoute({ ...r, road: undefined }, COLORS[i % COLORS.length]))} />
          </Card>

          {!result || !a || !b ? (
            <Card><Empty>Choose routes, an objective and constraints, then run the optimization to compare before and after.</Empty></Card>
          ) : (
            <>
              <Stats
                className="md:grid-cols-3"
                items={[
                  { label: "Original distance", value: formatKm(a.km) },
                  { label: "Optimized distance", value: formatKm(b.km) },
                  { label: "Distance saved", value: delta(a.km, b.km, formatKm) },
                  { label: "Original duration", value: formatDuration(a.min) },
                  { label: "Optimized duration", value: formatDuration(b.min) },
                  { label: "Time saved", value: delta(a.min, b.min, formatDuration) },
                  { label: "Number of stops", value: b.stops },
                  { label: "Route efficiency", value: `${b.efficiency}%`, hint: `was ${a.efficiency}% · share of time spent serving` },
                  { label: "Est. cost savings", value: delta(a.cost, b.cost, formatMoney), hint: `Demo rates: ${formatMoney(PREFS.fuelCostPerKm)}/km, ${formatMoney(PREFS.driverCostPerHour)}/h` },
                ]}
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className={primaryButton}
                  disabled={result.applied || (!changed && result.after.every((r) => plan.routes.find((x) => x.id === r.id)?.driverId === r.driverId))}
                  onClick={() => {
                    plan.saveRoutes(result.after);
                    setResult({ ...result, applied: true });
                    toast.success("Optimized order saved to the routes");
                  }}
                >
                  {result.applied ? "Applied" : "Apply to routes"}
                </button>
                <button type="button" className={button} onClick={reset}>Discard</button>
                {result.applied && result.after.length === 1 && <button type="button" className={button} onClick={() => router.push(`/routes/${result.after[0].id}`)}>View route</button>}
                <span className="text-[12.5px] text-ink-muted">{changed ? `On-time arrivals ${a.onTime}% → ${b.onTime}%` : "The current order is already the best this demo search found."}</span>
              </div>
              <Card label="Before and after charts">
                <CardHeader title="Before and after" subtitle="Per route" />
                <div className="grid gap-4 px-2 pb-4 xl:grid-cols-2">
                  {([["Distance (km)", "distanceKm"], ["Duration (min)", "totalMin"]] as const).map(([label, key]) => (
                    <figure key={key} className="min-w-0">
                      <figcaption className="px-3 text-[12.5px] font-medium text-ink">{label}</figcaption>
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={result.before.map((r, i) => ({ name: r.id.split("-").pop(), Original: a.rows[i][key], Optimized: b.rows[i][key] }))}>
                          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--ink-muted)" }} />
                          <YAxis width={40} tick={{ fontSize: 11, fill: "var(--ink-muted)" }} />
                          <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border-color)", borderRadius: 8, fontSize: 12 }} />
                          <Legend wrapperStyle={{ fontSize: 12 }} />
                          <Bar dataKey="Original" fill="var(--series-pending)" radius={[4, 4, 0, 0]} maxBarSize={36} />
                          <Bar dataKey="Optimized" fill="var(--series-completed)" radius={[4, 4, 0, 0]} maxBarSize={36} />
                        </BarChart>
                      </ResponsiveContainer>
                    </figure>
                  ))}
                </div>
              </Card>
              <Card label="Optimized stop sequences">
                <CardHeader title="Optimized stop sequences" />
                <div className="grid gap-4 px-4 pb-4 sm:grid-cols-2 sm:px-5">
                  {result.after.map((r, i) => (
                    <div key={r.id} className="min-w-0">
                      <p className="flex items-center gap-2 text-[12.5px] font-semibold text-ink"><span aria-hidden className="size-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />{r.name}</p>
                      <p className="mb-1 text-[11.5px] text-ink-muted">{driverName(plan, r.driverId)} · {vehicleReg(plan, r.vehicleId)}</p>
                      <ol className="list-decimal pl-5 text-[12.5px]">
                        {r.stops.map((s) => <li key={s.id}>{s.name}</li>)}
                        {!r.stops.length && <li className="list-none text-ink-muted">No stops: this vehicle is not needed.</li>}
                      </ol>
                    </div>
                  ))}
                </div>
              </Card>
              <Card label="Constraint check" className="px-4 py-3 sm:px-5">
                <h2 className="text-[13px] font-semibold text-ink">Constraint check</h2>
                {issues.length ? (
                  <ul className="mt-1 list-disc pl-5 text-[12.5px] text-warning">{issues.map((v, i) => <li key={i}>{v.route}: {v.text}</li>)}</ul>
                ) : (
                  <p className="text-[12.5px] text-success">All selected constraints are met.</p>
                )}
              </Card>
            </>
          )}
        </div>
      </div>
    </Page>
  );
}
