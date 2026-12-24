"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Card, Empty } from "@/components/shared/ui";
import type { Planning } from "@/hooks/use-planning";
import { formatClock, formatDuration, formatKm, isoDate } from "@/lib/format";
import { PLAN_META, progressOf, routeMetrics } from "@/lib/planning/metrics";
import type { Customer } from "@/lib/planning/types";
import { cn } from "@/lib/utils";
import { matches, NO_FILTERS, RouteFilters } from "./filters";
import { toMapRoute } from "./map-routes";
import { RouteMap } from "./route-map";
import { CustomerSearch } from "./stops";
import { driverName, input, Page, StatusBadge, TextLink, vehicleReg } from "./ui";

export function MapView({ plan, initialId }: { plan: Planning; initialId: string | null }) {
  const initial = plan.routes.find((r) => r.id === initialId);
  const [date, setDate] = useState(initial?.date ?? isoDate(new Date()));
  const [filters, setFilters] = useState(NO_FILTERS);
  const [picked, setPicked] = useState<string | null>(initial?.id ?? null);
  const [showCustomers, setShowCustomers] = useState(true);
  const [showVehicles, setShowVehicles] = useState(true);
  const [flyTo, setFlyTo] = useState<(Customer & { nonce: number }) | null>(null);

  const list = plan.routes.filter((r) => r.date === date && matches(r, filters));
  const selected = list.find((r) => r.id === picked) ?? null;
  const m = selected && routeMetrics(selected);
  // No GPS is connected: a vehicle on the road is shown at its last completed stop.
  const vehicles = list
    .filter((r) => r.status === "in-progress" || r.status === "delayed")
    .map((r) => {
      const last = [...r.stops].reverse().find((s) => s.status === "completed") ?? r.start;
      return { id: r.id, lat: last.lat, lng: last.lng, short: (driverName(plan, r.driverId).match(/\b\w/g) ?? []).slice(0, 2).join(""), color: PLAN_META[r.status].color, label: `${vehicleReg(plan, r.vehicleId)} · ${driverName(plan, r.driverId)} · near ${last.name} (demo estimate, not live GPS)` };
    });

  return (
    <Page title="Map view" subtitle="Route geography for one day. Select a route to highlight its path.">
      <div className="flex flex-wrap items-center gap-2">
        <input type="date" aria-label="Filter by date" className={cn(input, "w-40")} value={date} onChange={(e) => e.target.value && (setDate(e.target.value), setPicked(null))} />
        <RouteFilters plan={plan} value={filters} onChange={setFilters} />
        <label className="ml-auto flex h-9 cursor-pointer items-center gap-2 text-[12.5px] text-ink-body">
          <input type="checkbox" className="size-4 accent-[var(--brand)]" checked={showVehicles} onChange={(e) => setShowVehicles(e.target.checked)} /> Vehicles and drivers (estimated)
        </label>
        <label className="flex h-9 cursor-pointer items-center gap-2 text-[12.5px] text-ink-body">
          <input type="checkbox" className="size-4 accent-[var(--brand)]" checked={showCustomers} onChange={(e) => setShowCustomers(e.target.checked)} /> Customer locations
        </label>
      </div>
      <Card label="Route map" className="overflow-hidden">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <div className="border-b border-line p-2.5">
              <CustomerSearch customers={plan.customers} placeholder="Search a location…" onPick={(c) => setFlyTo({ ...c, nonce: Date.now() })} />
            </div>
            <RouteMap
              className="h-[55dvh] min-h-[360px] lg:h-[calc(100dvh-270px)] lg:min-h-[520px]"
              routes={list.map((r) => toMapRoute(r))}
              selectedId={selected?.id}
              people={showVehicles ? vehicles : undefined}
              onSelect={setPicked}
              customers={showCustomers ? plan.customers.filter((c) => c.kind === "customer") : undefined}
              onPickCustomer={(id) => setFlyTo({ ...plan.customers.find((c) => c.id === id)!, nonce: Date.now() })}
              flyTo={flyTo}
            />
          </div>
          <aside aria-label="Routes on this map" className="flex min-h-0 flex-col border-t border-line lg:h-[calc(100dvh-213px)] lg:min-h-[577px] lg:border-t-0 lg:border-l">
            {selected && m && (
              <div className="border-b border-line bg-brand-surface px-4 py-3 text-[12.5px]">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-[14px] font-semibold text-ink">{selected.name}</h2>
                  <button type="button" aria-label="Clear selection" className="rounded p-1" onClick={() => setPicked(null)}><X size={14} /></button>
                </div>
                <p className="mb-1 text-ink-muted">{selected.id} · <StatusBadge status={selected.status} /></p>
                <p>{driverName(plan, selected.driverId)} · {vehicleReg(plan, selected.vehicleId)}</p>
                <p>{selected.stops.length} stops ({progressOf(selected).completed} done) · {formatKm(m.distanceKm)}</p>
                <p>{formatClock(selected.startMin)} – {formatClock(m.endMin)} · {formatDuration(m.totalMin)}</p>
                <p className="mt-1 text-ink-muted">From {selected.start.name} to {selected.end?.name ?? selected.stops.at(-1)?.name ?? "—"}</p>
                <TextLink href={`/routes/${selected.id}`} className="mt-1 inline-block">Open route details</TextLink>
              </div>
            )}
            <p className="px-4 pt-2.5 pb-1 text-[12px] font-semibold text-ink">Routes ({list.length})</p>
            <ul className="max-h-80 min-h-0 flex-1 overflow-y-auto scrollbar-thin lg:max-h-none">
              {list.map((r) => (
                <li key={r.id}>
                  <button type="button" aria-pressed={r.id === selected?.id} onClick={() => setPicked(r.id === selected?.id ? null : r.id)} className={cn("block w-full border-l-[3px] px-4 py-2.5 text-left hover:bg-brand-surface", r.id === selected?.id ? "border-l-brand bg-brand-surface" : "border-l-transparent")}>
                    <span className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
                      <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: PLAN_META[r.status].color }} />
                      <span className="truncate">{r.name}</span>
                    </span>
                    <span className="block truncate text-[12px] text-ink-muted">{PLAN_META[r.status].label} · {driverName(plan, r.driverId)} · {r.stops.length} stops</span>
                  </button>
                </li>
              ))}
              {!list.length && <li><Empty>No routes match this date and filters.</Empty></li>}
            </ul>
          </aside>
        </div>
      </Card>
    </Page>
  );
}
