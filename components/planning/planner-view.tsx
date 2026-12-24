"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, MapPin, Save, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardHeader, Segmented } from "@/components/shared/ui";
import type { Planning } from "@/hooks/use-planning";
import { PREFS, formatClock, formatDuration, formatKm, isoDate } from "@/lib/format";
import { capacityKg, fromTime, PRIORITIES, routeMetrics, title, toTime } from "@/lib/planning/metrics";
import type { PlanRoute, PlanStatus, PlanStop } from "@/lib/planning/types";
import type { LatLng, Place } from "@/lib/types";
import { cn } from "@/lib/utils";
import { toMapRoute } from "./map-routes";
import { RouteMap } from "./route-map";
import { AddButton, CustomerSearch, StopForm, stopFrom, StopList } from "./stops";
import { button, Confirm, dangerButton, DriverSelect, driverName, Field, input, Modal, Page, Pick, primaryButton, signalButton, Stats, StatusBadge, VehicleSelect, vehicleReg } from "./ui";

export interface PlannerSource {
  id: string | null;
  templateId: string | null;
  date: string | null;
}

function blank(plan: Planning, { templateId, date }: PlannerSource): PlanRoute {
  const depot = plan.ops!.depot;
  const t = plan.templates.find((x) => x.id === templateId);
  return {
    id: "",
    name: t ? t.name : "",
    description: "",
    date: date ?? isoDate(new Date()),
    start: t?.start ?? { name: depot.name, lat: depot.lat, lng: depot.lng },
    end: t?.end ?? null,
    startMin: PREFS.routeStartMin,
    returnMin: null,
    driverId: null,
    vehicleId: null,
    priority: "normal",
    status: "draft",
    stops: t ? t.stops.map((s) => ({ ...stopFrom(s), ...s, id: stopFrom(s).id, status: "pending" })) : [],
  };
}

/** Start / end choices: the depot, areas, and whatever the route already uses. */
function locationOptions(plan: Planning, current: (Place | null)[]) {
  const depot = plan.ops!.depot;
  const all = [depot, ...plan.ops!.areas, ...current.filter((p): p is Place => p !== null)];
  return all.filter((p, i) => all.findIndex((x) => x.name === p.name) === i).map((p) => ({ name: p.name, lat: p.lat, lng: p.lng }));
}

export function PlannerView({ plan, source }: { plan: Planning; source: PlannerSource }) {
  const router = useRouter();
  const existing = plan.routes.find((r) => r.id === source.id);
  const [route, setRoute] = useState<PlanRoute>(() => existing ?? blank(plan, source));
  const [editing, setEditing] = useState<PlanStop | null>(null);
  const [picking, setPicking] = useState(false);
  const [pane, setPane] = useState<"stops" | "details">("stops");
  const [preview, setPreview] = useState(false);
  const [confirm, setConfirm] = useState<"clear" | "delete" | null>(null);
  const [errors, setErrors] = useState<Partial<Record<"name" | "date" | "driver" | "vehicle" | "stops" | "return", string>>>({});

  const set = (patch: Partial<PlanRoute>) => setRoute((r) => ({ ...r, ...patch }));
  const setStops = (stops: PlanStop[]) => set({ stops });
  const m = routeMetrics(route);
  const locations = locationOptions(plan, [route.start, route.end]);
  const vehicle = plan.ops!.vehicles.find((v) => v.id === route.vehicleId);
  const clash = route.driverId ? plan.routes.find((r) => r.id !== route.id && r.date === route.date && r.driverId === route.driverId && r.status !== "completed" && r.status !== "cancelled" && r.startMin < m.endMin && routeMetrics(r).endMin > route.startMin) : undefined;
  const warnings = [
    clash && `${driverName(plan, route.driverId)} is also on ${clash.name} at an overlapping time.`,
    vehicle && m.loadKg > (vehicle.capacityKg ?? capacityKg(vehicle.model)) && `Load ${m.loadKg} kg exceeds the vehicle's ${vehicle.capacityKg ?? capacityKg(vehicle.model)} kg.`,
    route.returnMin !== null && m.endMin > route.returnMin && `Estimated completion ${formatClock(m.endMin)} is after the return time.`,
    m.lateMin > 0 && `Some stops are reached after their preferred time (${m.lateMin} min in total).`,
  ].filter(Boolean) as string[];

  /** A draft only needs a name; a saved route must be ready to run. */
  function save(asDraft: boolean): PlanRoute | null {
    const e: typeof errors = {};
    if (!route.name.trim()) e.name = "Route name is required";
    if (!route.date) e.date = "Route date is required";
    if (route.returnMin !== null && route.returnMin <= route.startMin) e.return = "Return time must be after start time";
    if (!asDraft) {
      if (!route.stops.length) e.stops = "Add at least one stop";
      if (!route.driverId) e.driver = "Assign a driver";
      if (!route.vehicleId) e.vehicle = "Assign a vehicle";
      else if (plan.ops!.vehicles.find((v) => v.id === route.vehicleId)?.status === "maintenance") e.vehicle = "That vehicle is not available";
      if (route.driverId && plan.ops!.drivers.find((d) => d.id === route.driverId)?.status === "offline") e.driver = "That driver is not available";
    }
    setErrors(e);
    if (Object.keys(e).length) {
      setPane(e.name || e.date || e.return || e.driver || e.vehicle ? "details" : "stops");
      toast.error("Route not saved", { description: Object.values(e).join(". ") });
      return null;
    }
    const status: PlanStatus = asDraft ? "draft" : route.status === "draft" || route.status === "cancelled" ? "scheduled" : route.status;
    const saved = { ...route, name: route.name.trim(), status, id: route.id || plan.nextId("route") };
    plan.saveRoutes([saved]);
    setRoute(saved);
    if (saved.id !== source.id) router.replace(`/route-planner?id=${saved.id}`, { scroll: false });
    return saved;
  }

  const addPoint = (p: LatLng) => {
    const near = [...plan.ops!.areas].sort((a, b) => Math.hypot(a.lat - p.lat, a.lng - p.lng) - Math.hypot(b.lat - p.lat, b.lng - p.lng))[0];
    setPicking(false);
    setEditing(stopFrom({ name: `Pinned stop near ${near.name}`, address: `Near ${near.name} (${p.lat.toFixed(4)}, ${p.lng.toFixed(4)})`, contact: "", lat: +p.lat.toFixed(5), lng: +p.lng.toFixed(5), kind: "area" }));
  };

  const mapRoute = toMapRoute(route);
  const open = plan.routes.filter((r) => r.status !== "completed").sort((a, b) => a.date.localeCompare(b.date));

  return (
    <Page
      title="Route planning"
      subtitle={route.id ? `Editing ${route.id}` : "New route, not saved yet"}
      actions={
        <>
          <Pick
            label="Open a route"
            className="w-60"
            value={route.id}
            onChange={(v) => router.push(v ? `/route-planner?id=${v}` : "/route-planner")}
            options={[{ value: "", label: "+ New route" }, ...[...(route.id && !open.some((r) => r.id === route.id) ? [route] : []), ...open].map((r) => ({ value: r.id, label: `${r.date.slice(5)} · ${r.name}` }))]}
          />
          {route.id && (
            <button type="button" className={button} onClick={() => router.push(`/routes/${route.id}`)}>
              Route details
            </button>
          )}
        </>
      }
    >
      <Stats
        className="md:grid-cols-4 2xl:grid-cols-8"
        items={[
          { label: "Total stops", value: route.stops.length },
          { label: "Total distance", value: formatKm(m.distanceKm), hint: m.road ? "Road distance" : "Straight-line estimate" },
          { label: "Travel time", value: formatDuration(m.travelMin) },
          { label: "Service time", value: formatDuration(m.serviceMin) },
          { label: "Est. completion", value: route.stops.length ? formatClock(m.endMin) : "—" },
          { label: "Driver", value: driverName(plan, route.driverId) },
          { label: "Vehicle", value: vehicleReg(plan, route.vehicleId) },
          { label: "Status", value: <StatusBadge status={route.status} /> },
        ]}
      />

      <div className="flex flex-wrap gap-2">
        <button type="button" className={primaryButton} onClick={() => save(false) && toast.success("Route saved")}>
          <Save size={14} aria-hidden /> Save route
        </button>
        <button type="button" className={button} disabled={route.status === "in-progress" || route.status === "delayed" || route.status === "completed"} onClick={() => save(true) && toast.success("Draft saved")}>
          Save as draft
        </button>
        <button
          type="button"
          className={signalButton}
          onClick={() => {
            if (route.stops.length < 2) return void toast.error("Add at least two stops to optimize");
            const saved = save(route.status === "draft");
            if (saved) router.push(`/route-optimization?ids=${saved.id}`);
          }}
        >
          <Sparkles size={14} aria-hidden /> Optimize route
        </button>
        <button type="button" className={button} onClick={() => (route.stops.length ? setPreview(true) : toast.error("Add a stop to preview the route"))}>
          <Eye size={14} aria-hidden /> Preview route
        </button>
        <button type="button" className={button} onClick={() => setConfirm("clear")}>Clear route</button>
        {route.id && (
          <button type="button" className={dangerButton} onClick={() => setConfirm("delete")}>
            <Trash2 size={14} aria-hidden /> Delete route
          </button>
        )}
      </div>

      {warnings.length > 0 && (
        <ul role="status" className="space-y-0.5 rounded-xl border border-line bg-[var(--warning-bg)] px-4 py-2.5 text-[12.5px] text-warning">
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(340px,440px)_minmax(0,1fr)]">
        <Card label="Route builder" className="p-3 sm:p-4">
          <Segmented label="Planner section" value={pane} onChange={setPane} options={[{ value: "stops", label: "Stops", count: route.stops.length }, { value: "details", label: "Route information" }]} />
          {pane === "details" ? (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field label="Route name" error={errors.name} className="col-span-2">{(id) => <input id={id} className={input} aria-invalid={Boolean(errors.name)} value={route.name} placeholder="e.g. Koramangala morning round" onChange={(e) => set({ name: e.target.value })} />}</Field>
              <Field label="Description" className="col-span-2">{(id) => <textarea id={id} rows={2} className={cn(input, "h-auto py-2")} value={route.description} onChange={(e) => set({ description: e.target.value })} />}</Field>
              <Field label="Route date" error={errors.date}>{(id) => <input id={id} type="date" className={input} value={route.date} onChange={(e) => set({ date: e.target.value })} />}</Field>
              <Field label="Priority">{(id) => <Pick id={id} label="Route priority" value={route.priority} onChange={(v) => set({ priority: v as PlanRoute["priority"] })} options={PRIORITIES.map((p) => ({ value: p, label: title(p) }))} />}</Field>
              <Field label="Start time">{(id) => <input id={id} type="time" className={input} value={toTime(route.startMin)} onChange={(e) => set({ startMin: fromTime(e.target.value) ?? route.startMin })} />}</Field>
              <Field label="Return time (optional)" error={errors.return}>{(id) => <input id={id} type="time" className={input} value={toTime(route.returnMin)} onChange={(e) => set({ returnMin: fromTime(e.target.value) })} />}</Field>
              <Field label="Start location" className="col-span-2">{(id) => <Pick id={id} label="Start location" value={route.start.name} onChange={(v) => set({ start: locations.find((l) => l.name === v)! })} options={locations.map((l) => ({ value: l.name, label: l.name }))} />}</Field>
              <Field label="End location" className="col-span-2">{(id) => <Pick id={id} label="End location" value={route.end?.name ?? ""} onChange={(v) => set({ end: locations.find((l) => l.name === v) ?? null })} options={[{ value: "", label: "At the last stop" }, ...locations.map((l) => ({ value: l.name, label: l.name }))]} />}</Field>
              <Field label="Assigned driver" error={errors.driver} className="col-span-2">{(id) => <DriverSelect id={id} plan={plan} value={route.driverId} invalid={Boolean(errors.driver)} onChange={(driverId) => set({ driverId })} />}</Field>
              <Field label="Assigned vehicle" error={errors.vehicle} className="col-span-2">{(id) => <VehicleSelect id={id} plan={plan} value={route.vehicleId} invalid={Boolean(errors.vehicle)} onChange={(vehicleId) => set({ vehicleId })} />}</Field>
            </div>
          ) : (
            <div className="mt-3 space-y-2.5">
              <CustomerSearch customers={plan.customers} onPick={(c) => setStops([...route.stops, stopFrom(c)])} />
              <div className="flex flex-wrap gap-2">
                <button type="button" aria-pressed={picking} className={cn(button, picking && "border-brand bg-brand-10")} onClick={() => setPicking(!picking)}>
                  <MapPin size={14} aria-hidden /> {picking ? "Click the map… (cancel)" : "Pick on map"}
                </button>
                <AddButton onClick={() => setEditing(stopFrom({ name: "", address: "", contact: "", lat: route.start.lat + 0.01, lng: route.start.lng + 0.01 }))}>New stop</AddButton>
              </div>
              <p className="text-[12px] font-semibold text-ink">{route.stops.length} {route.stops.length === 1 ? "stop" : "stops"}</p>
              {errors.stops && !route.stops.length && <p role="alert" className="text-[12px] text-danger">{errors.stops}</p>}
              <div className="max-h-[540px] overflow-y-auto scrollbar-thin">
                <StopList stops={route.stops} arrivals={m.arrivals} onChange={setStops} onEdit={setEditing} />
              </div>
            </div>
          )}
        </Card>

        <Card label="Route map" className="overflow-hidden lg:sticky lg:top-20">
          <CardHeader
            title="Route map"
            subtitle={picking ? "Click anywhere, or a purple customer dot, to add a stop." : "Purple dots are customers: click one to add it."}
          />
          <RouteMap
            className={cn("h-[420px] sm:h-[520px] lg:h-[640px]", picking && "[&_.leaflet-container]:cursor-crosshair")}
            routes={[mapRoute]}
            customers={plan.customers.filter((c) => c.kind === "customer" && !route.stops.some((s) => s.lat === c.lat && s.lng === c.lng))}
            onPickCustomer={(id) => {
              const c = plan.customers.find((x) => x.id === id)!;
              setStops([...route.stops, stopFrom(c)]);
              setPicking(false);
              toast.success(`${c.name} added`);
            }}
            onPickPoint={picking ? addPoint : undefined}
          />
        </Card>
      </div>

      {editing && (
        <StopForm
          stop={editing}
          onClose={() => setEditing(null)}
          onSave={(s) => {
            const has = route.stops.some((x) => x.id === s.id);
            setStops(has ? route.stops.map((x) => (x.id === s.id ? s : x)) : [...route.stops, s]);
            setEditing(null);
            toast.success(has ? "Stop updated" : "Stop added");
          }}
        />
      )}

      <Modal open={preview} onClose={() => setPreview(false)} title={route.name || "Route preview"} description={`${route.stops.length} stops · ${formatKm(m.distanceKm)} · ${formatDuration(m.totalMin)} · starts ${formatClock(route.startMin)}`} wide>
        <RouteMap className="h-72 rounded-lg border border-line" routes={[mapRoute]} />
        <ol className="space-y-1 text-[12.5px]">
          <li className="flex justify-between gap-3"><span className="font-medium text-ink">Start · {route.start.name}</span><span>{formatClock(route.startMin)}</span></li>
          {route.stops.map((s, i) => (
            <li key={s.id} className="flex justify-between gap-3"><span className="min-w-0 truncate">{i + 1}. {s.name}</span><span className="shrink-0">{formatClock(m.arrivals[i])}</span></li>
          ))}
          <li className="flex justify-between gap-3"><span className="font-medium text-ink">Finish · {route.end?.name ?? "last stop"}</span><span>{formatClock(m.endMin)}</span></li>
        </ol>
      </Modal>

      <Confirm
        open={confirm === "clear"}
        onClose={() => setConfirm(null)}
        title="Clear this route?"
        description="All stops and entries in the form are removed. The saved copy changes only if you save again."
        action="Clear route"
        onConfirm={() => {
          setRoute({ ...blank(plan, { id: null, templateId: null, date: null }), id: route.id, status: route.status });
          setErrors({});
          toast.success("Route cleared");
        }}
      />
      <Confirm
        open={confirm === "delete"}
        onClose={() => setConfirm(null)}
        title="Delete this route?"
        description={`${route.name} (${route.id}) will be removed from the schedule, map and trips.`}
        action="Delete route"
        onConfirm={() => {
          plan.deleteRoute(route.id);
          toast.success("Route deleted");
          setRoute(blank(plan, { id: null, templateId: null, date: null }));
          router.replace("/route-planner");
        }}
      />
    </Page>
  );
}
