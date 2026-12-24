"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { Layers, Maximize2, Minimize2, Minus, Pause, Play, Plus, ScanSearch, X } from "lucide-react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { MapSearch } from "./map-search";
import { Card, CardHeader, Empty, ProgressBar } from "@/components/shared/ui";
import { useShell } from "@/components/layout/shell-context";
import { formatClock } from "@/lib/format";
import { ROUTE_META, ROUTE_STATUSES } from "@/lib/route-meta";
import type { Operations, RouteStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { Basemap, LayerKey, MapApi } from "./map-canvas";

const MapCanvas = dynamic(() => import("./map-canvas"), { ssr: false, loading: () => <Skeleton className="absolute inset-0 rounded-none" /> });

const LAYERS: { key: LayerKey; label: string }[] = [
  { key: "routes", label: "Route lines" },
  { key: "vehicles", label: "Vehicles & drivers" },
  { key: "drivers", label: "Field reps" },
  { key: "stops", label: "Customer stops" },
  { key: "depot", label: "Depot" },
  { key: "territories", label: "Areas" },
];
const BASEMAPS: { value: Basemap; label: string }[] = [
  { value: "muted", label: "Muted" },
  { value: "street", label: "Street" },
  { value: "satellite", label: "Satellite" },
];

const control = "inline-flex size-9 items-center justify-center text-ink-body hover:bg-brand-10 hover:text-ink";
const toolButton = "inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-card px-3 text-[12.5px] font-medium text-ink-body hover:bg-brand-10 hover:text-ink";

export function OperationsMap({
  ops,
  statuses,
  onStatusesChange,
  simulate,
  onSimulateChange,
}: {
  ops: Operations;
  statuses: RouteStatus[];
  onStatusesChange: (s: RouteStatus[]) => void;
  simulate: boolean;
  onSimulateChange: (on: boolean) => void;
}) {
  const { focus, showOnMap } = useShell();
  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({ routes: true, vehicles: true, drivers: true, stops: true, depot: true, territories: false });
  const [basemap, setBasemap] = useState<Basemap>("muted");
  const [picked, setPicked] = useState<{ id: string | null; nonce: number }>({ id: null, nonce: 0 });
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [api, setApi] = useState<MapApi | null>(null);
  const [expanded, setExpanded] = useState(false);
  const onReady = useCallback((a: MapApi) => setApi(a), []);

  // A new focus request (search, lists, KPI) picks its route and reveals its status and layer.
  if (focus && focus.nonce !== picked.nonce) {
    const route =
      focus.kind === "route"
        ? ops.routes.find((r) => r.id === focus.id)
        : focus.kind === "driver"
          ? ops.routes.find((r) => r.id === ops.drivers.find((d) => d.id === focus.id)?.routeId)
          : focus.kind === "vehicle"
            ? ops.routes.find((r) => r.vehicleId === focus.id && r.status !== "completed")
            : focus.kind === "stop"
              ? ops.routes.find((r) => r.stops.some((s) => s.id === focus.id))
              : undefined;
    setPicked({ id: route?.id ?? null, nonce: focus.nonce });
    if (route && !statuses.includes(route.status)) onStatusesChange([...statuses, route.status]);
    const layer = ({ driver: "vehicles", vehicle: "vehicles", stop: "stops", rep: "drivers", route: "routes" } as const)[focus.kind];
    if (!layers[layer]) setLayers({ ...layers, [layer]: true });
  }
  const selectedId = ops.routes.some((r) => r.id === picked.id && statuses.includes(r.status)) ? picked.id : null;
  const select = useCallback((id: string | null) => setPicked((p) => ({ ...p, id })), []);

  // Bring the map into view for every new request, and say so when there is nothing to show.
  useEffect(() => {
    if (!focus) return;
    document.getElementById("operations-map")?.scrollIntoView({ behavior: "smooth" });
    if (focus.kind === "driver" && !ops.drivers.find((d) => d.id === focus.id)?.routeId) toast("This driver has no route on the map today");
    if (focus.kind === "vehicle" && !ops.routes.some((r) => r.vehicleId === focus.id && r.status !== "completed")) toast("This vehicle has no route on the map right now");
    // Only a new request should scroll; data refreshes must not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.nonce]);

  // Demo simulation: nudge running vehicles along their routes.
  useEffect(() => {
    if (!simulate) return;
    const timer = setInterval(() => {
      setProgress((prev) =>
        Object.fromEntries(
          ops.routes
            .filter((r) => r.status === "active" || r.status === "delayed")
            .map((r) => [r.id, ((prev[r.id] ?? r.progress) + (r.status === "delayed" ? 0.003 : 0.008)) % 1]),
        ),
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [simulate, ops]);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setExpanded(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  const count = (s: RouteStatus) => ops.routes.filter((r) => r.status === s).length;
  const running = count("active") + count("delayed");
  const list = ops.routes.filter((r) => statuses.includes(r.status));
  const summary = [
    { label: "Active vehicles", value: running },
    { label: "Drivers on route", value: ops.drivers.filter((d) => d.status === "on-route").length },
    { label: "Completed routes", value: count("completed") },
    { label: "Delayed routes", value: count("delayed") },
  ];

  return (
    <Card
      id="operations-map"
      label="Live operations map"
      className={cn("scroll-mt-20 overflow-hidden", expanded && "fixed inset-0 z-[60] flex flex-col overflow-y-auto rounded-none")}
    >
      <CardHeader
        title="Live operations map"
        subtitle={
          <>
            <span className="mr-1.5 inline-block rounded bg-[var(--warning-bg)] px-1.5 font-semibold text-warning">Demo data</span>
            Today&apos;s routes from {ops.depot.name}
          </>
        }
        action={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <MapSearch ops={ops} onPick={showOnMap} />
            <button type="button" onClick={() => onSimulateChange(!simulate)} aria-pressed={simulate} className={cn(toolButton, simulate && "border-brand bg-brand-10 text-brand-depth")}>
              {simulate ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}
              Simulate movement
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger className={toolButton}>
                <Layers size={14} aria-hidden /> Layers &amp; view
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="z-[70] w-52 rounded-xl">
                <DropdownMenuLabel>Map view</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={basemap} onValueChange={(v) => setBasemap(v as Basemap)}>
                  {BASEMAPS.map((b) => (
                    <DropdownMenuRadioItem key={b.value} value={b.value}>
                      {b.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Layers</DropdownMenuLabel>
                {LAYERS.map((l) => (
                  <DropdownMenuCheckboxItem key={l.key} checked={layers[l.key]} onSelect={(e) => e.preventDefault()} onCheckedChange={(on) => setLayers({ ...layers, [l.key]: Boolean(on) })}>
                    {l.label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        }
      />

      <div role="group" aria-label="Filter routes by status" className="flex flex-wrap gap-2 px-4 pb-3 sm:px-5">
        {ROUTE_STATUSES.map((s) => {
          const on = statuses.includes(s);
          const meta = ROUTE_META[s];
          return (
            <button
              key={s}
              type="button"
              aria-pressed={on}
              onClick={() => onStatusesChange(on ? statuses.filter((x) => x !== s) : [...statuses, s])}
              className={cn("inline-flex h-8 items-center gap-2 rounded-full border px-3 text-[12px] font-medium", on ? "border-line bg-card text-ink" : "border-dashed border-line text-ink-faint")}
            >
              <svg width="18" height="4" aria-hidden>
                <line x1="1" y1="2" x2="17" y2="2" stroke={on ? meta.color : "currentColor"} strokeWidth="3" strokeLinecap="round" strokeDasharray={s === "delayed" ? "6 4" : s === "pending" ? "1 5" : undefined} />
              </svg>
              {meta.label}
              <span className="tabular-nums text-ink-muted">{count(s)}</span>
            </button>
          );
        })}
      </div>

      <div className={cn("grid border-t border-line lg:grid-cols-[minmax(0,1fr)_296px]", expanded && "flex-1")}>
        <div className={cn("relative isolate", expanded ? "min-h-[60vh]" : "h-[380px] sm:h-[480px] xl:h-[560px]")}>
          <MapCanvas
            ops={ops}
            statuses={statuses}
            layers={layers}
            basemap={basemap}
            progress={progress}
            selectedRouteId={selectedId}
            focus={focus}
            onSelectRoute={select}
            onReady={onReady}
          />
          <div className="absolute top-3 right-3 z-10 flex flex-col divide-y divide-line overflow-hidden rounded-lg border border-line bg-card shadow-pop">
            <button type="button" className={control} aria-label="Zoom in" onClick={() => api?.zoomIn()}>
              <Plus size={17} />
            </button>
            <button type="button" className={control} aria-label="Zoom out" onClick={() => api?.zoomOut()}>
              <Minus size={17} />
            </button>
            <button
              type="button"
              className={control}
              aria-label="Fit all routes"
              onClick={() => {
                select(null);
                api?.fit();
              }}
            >
              <ScanSearch size={17} />
            </button>
            <button type="button" className={control} aria-label={expanded ? "Exit full screen map" : "Full screen map"} onClick={() => setExpanded(!expanded)}>
              {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
          </div>
        </div>

        <aside aria-label="Fleet status and routes" className={cn("flex min-h-0 flex-col border-t border-line lg:border-t-0 lg:border-l", !expanded && "lg:h-[480px] xl:h-[560px]")}>
          <dl className="grid grid-cols-2 gap-px border-b border-line bg-line">
            {summary.map((s) => (
              <div key={s.label} className="bg-card px-4 py-2.5">
                <dt className="text-[11.5px] leading-4 text-ink-muted">{s.label}</dt>
                <dd className="text-[20px] leading-7 font-semibold text-ink">{s.value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex items-center justify-between px-4 pt-2.5 pb-1.5">
            <span className="text-[12px] font-semibold text-ink">Routes ({list.length})</span>
            {selectedId && (
              <button type="button" onClick={() => select(null)} className="inline-flex items-center gap-1 rounded text-[12px] font-medium text-brand-depth">
                <X size={12} aria-hidden /> Clear selection
              </button>
            )}
          </div>
          <ul className="max-h-80 min-h-0 flex-1 overflow-y-auto scrollbar-thin lg:max-h-none">
            {list.map((r) => {
              const driver = ops.drivers.find((d) => d.id === r.driverId)?.name ?? "Unassigned";
              const done = progress[r.id] ?? r.progress;
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    aria-pressed={selectedId === r.id}
                    onClick={() => select(selectedId === r.id ? null : r.id)}
                    className={cn("block w-full border-l-[3px] px-4 py-2.5 text-left hover:bg-brand-surface", selectedId === r.id ? "border-l-brand bg-brand-surface" : "border-l-transparent")}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-semibold text-ink">{r.id}</span>
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] text-ink-body">
                        <span aria-hidden className="size-2 rounded-full" style={{ background: ROUTE_META[r.status].color }} />
                        {r.status === "delayed" ? `${r.delayMin} min late` : ROUTE_META[r.status].label}
                      </span>
                    </span>
                    <span className="block truncate text-[12px] text-ink-muted">
                      {driver} · {r.status === "pending" ? `starts ${formatClock(r.startMin)}` : r.name}
                    </span>
                    <span className="mt-1.5 block">
                      <ProgressBar value={done} color={ROUTE_META[r.status].color} label={`${r.id} progress`} />
                    </span>
                  </button>
                </li>
              );
            })}
            {list.length === 0 && (
              <li>
                <Empty>No routes match. Turn on a status filter above.</Empty>
              </li>
            )}
          </ul>
        </aside>
      </div>

      <ul aria-label="Map legend" className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-4 py-2.5 text-[11.5px] text-ink-muted sm:px-5">
        <li><span aria-hidden className="mr-1.5 inline-block size-2.5 rounded-full bg-[var(--route-active)]" />Vehicle &amp; driver</li>
        <li><span aria-hidden className="mr-1.5 inline-block size-2.5 rounded-full bg-[#174ea6]" />Field rep</li>
        <li><span aria-hidden className="mr-1.5 inline-block size-2.5 rounded-full border-2 border-[var(--route-active)]" />Customer stop (filled = delivered)</li>
        <li><span aria-hidden className="mr-1.5 inline-block size-2.5 rounded-sm bg-[#1f2430] dark:bg-[#5f6b7a]" />Depot</li>
        <li>Select a route to see its start (S) and end (E)</li>
      </ul>
    </Card>
  );
}
