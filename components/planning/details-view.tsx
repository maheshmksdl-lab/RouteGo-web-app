"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Copy, LayoutTemplate, MapIcon, Pencil, Sparkles, Trash2, UserRoundCog } from "lucide-react";
import { toast } from "sonner";
import { Badge, Card, CardHeader, Empty, ProgressBar } from "@/components/shared/ui";
import type { Planning } from "@/hooks/use-planning";
import { formatClock, formatDuration, formatKm, isoDate, longDate } from "@/lib/format";
import { progressOf, routeMetrics, title, nextStopIndex } from "@/lib/planning/metrics";
import { cn } from "@/lib/utils";
import type { PlanRoute } from "@/lib/planning/types";
import { toMapRoute } from "./map-routes";
import { RouteMap } from "./route-map";
import { button, Confirm, dangerButton, DriverSelect, driverName, Field, Modal, Page, primaryButton, Stats, StatusBadge, TextLink, VehicleSelect, vehicleReg } from "./ui";

export function duplicateRoute(plan: Planning, r: PlanRoute): PlanRoute {
  const id = plan.nextId("route");
  const today = isoDate(new Date());
  const copy: PlanRoute = { ...r, id, name: `${r.name} (copy)`, status: "draft", date: r.date < today ? today : r.date, stops: r.stops.map((s, i) => ({ ...s, id: `${id}-${i + 1}`, status: "pending" })) };
  plan.saveRoutes([copy]);
  return copy;
}

export function DetailsView({ plan, id }: { plan: Planning; id: string }) {
  const router = useRouter();
  const route = plan.routes.find((r) => r.id === id);
  const [reassign, setReassign] = useState<{ driverId: string | null; vehicleId: string | null } | null>(null);
  const [confirm, setConfirm] = useState<"cancel" | "delete" | null>(null);

  if (!route)
    return (
      <Page title="Route not found" subtitle={`No route with ID ${id} in this workspace.`}>
        <Card className="p-8 text-center text-[13px]">
          <TextLink href="/route-planner">Plan a new route</TextLink> or <TextLink href="/schedule">open the schedule</TextLink>.
        </Card>
      </Page>
    );

  const m = routeMetrics(route);
  const p = progressOf(route);
  const closed = route.status === "completed" || route.status === "cancelled";

  return (
    <Page
      title={route.name}
      subtitle={
        <>
          {route.id} · {longDate(new Date(`${route.date}T00:00`))} · {title(route.priority)} priority
        </>
      }
      actions={
        <>
          <button type="button" className={primaryButton} onClick={() => router.push(`/route-planner?id=${route.id}`)}>
            <Pencil size={14} aria-hidden /> Edit route
          </button>
          <button type="button" className={button} disabled={closed || route.stops.length < 2} onClick={() => router.push(`/route-optimization?ids=${route.id}`)}>
            <Sparkles size={14} aria-hidden /> Optimize route
          </button>
          <button
            type="button"
            className={button}
            onClick={() => {
              const copy = duplicateRoute(plan, route);
              toast.success(`Duplicated as ${copy.id}`);
              router.push(`/routes/${copy.id}`);
            }}
          >
            <Copy size={14} aria-hidden /> Duplicate
          </button>
          <button type="button" className={button} disabled={closed} onClick={() => setReassign({ driverId: route.driverId, vehicleId: route.vehicleId })}>
            <UserRoundCog size={14} aria-hidden /> Reassign driver
          </button>
          <button type="button" className={button} onClick={() => router.push(`/map-view?id=${route.id}`)}>
            <MapIcon size={14} aria-hidden /> View on map
          </button>
          <button
            type="button"
            className={button}
            disabled={!route.stops.length}
            onClick={() => {
              plan.saveTemplate({ id: plan.nextId("template"), name: route.name, start: route.start, end: route.end, stops: route.stops.map((s) => ({ ...s, status: "pending" })), createdOn: isoDate(new Date()) });
              toast.success("Saved as a template");
            }}
          >
            <LayoutTemplate size={14} aria-hidden /> Save as template
          </button>
          <button type="button" className={dangerButton} disabled={closed} onClick={() => setConfirm("cancel")}>
            <Ban size={14} aria-hidden /> Cancel route
          </button>
          <button type="button" className={dangerButton} onClick={() => setConfirm("delete")}>
            <Trash2 size={14} aria-hidden /> Delete
          </button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
        <StatusBadge status={route.status} />
        <span>Driver: <b className="text-ink">{driverName(plan, route.driverId)}</b></span>
        <span>Vehicle: <b className="text-ink">{vehicleReg(plan, route.vehicleId)}</b></span>
      </div>
      <Stats
        className="md:grid-cols-3 xl:grid-cols-6"
        items={[
          { label: "Total distance", value: formatKm(m.distanceKm), hint: m.road ? "Road distance" : "Straight-line estimate" },
          { label: "Estimated duration", value: formatDuration(m.totalMin) },
          { label: "Completed stops", value: p.completed },
          { label: "Pending stops", value: p.pending },
          { label: "Delayed stops", value: p.delayed },
          { label: "Completion", value: `${p.pct}%`, hint: <ProgressBar value={p.pct / 100} label="Route completion" /> },
        ]}
      />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card label="Route map" className="overflow-hidden">
          <RouteMap className="h-[380px] sm:h-[480px] lg:h-[640px]" routes={[toMapRoute(route)]} />
        </Card>
        <Card label="Stop timeline">
          <CardHeader title="Stop timeline" subtitle={`${route.stops.length} stops · starts ${formatClock(route.startMin)} from ${route.start.name}`} />
          {!route.stops.length && <Empty>This route has no stops yet.</Empty>}
          <ol className="px-4 pb-4 sm:px-5">
            {route.stops.map((s, i) => (
              <li key={s.id} className="relative flex gap-3 pb-4 last:pb-0">
                {i < route.stops.length - 1 && <span aria-hidden className="absolute top-7 bottom-0 left-[13px] w-px bg-line" />}
                <span className={cn("z-10 flex size-7 shrink-0 items-center justify-center rounded-full text-[11.5px] font-bold", i === nextStopIndex(route) ? "bg-signal text-signal-foreground ring-4 ring-signal-tint" : "bg-brand text-primary-foreground")}>{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-2">
                    <span className="text-[13px] font-semibold text-ink">{s.customer || s.name}{i === nextStopIndex(route) && <span className="ml-2 rounded-full bg-signal-tint px-2 py-0.5 text-[11px] text-signal-ink">Next</span>}</span>
                    <Badge tone={s.status === "completed" ? "success" : s.status === "delayed" ? "danger" : "neutral"}>{title(s.status)}</Badge>
                  </div>
                  <p className="text-[12px] text-ink-muted">{s.address}</p>
                  <p className="text-[12px] text-ink-body">Arrive {formatClock(m.arrivals[i])} · service {s.serviceMin} min · {title(s.type)}</p>
                  {s.notes && <p className="text-[12px] text-ink-muted">Note: {s.notes}</p>}
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <Modal open={reassign !== null} onClose={() => setReassign(null)} title="Reassign driver" description={`Choose who runs ${route.name}.`}>
        {reassign && (
          <>
            <Field label="Driver">{(fid) => <DriverSelect id={fid} plan={plan} value={reassign.driverId} onChange={(driverId) => setReassign({ ...reassign, driverId })} />}</Field>
            <Field label="Vehicle">{(fid) => <VehicleSelect id={fid} plan={plan} value={reassign.vehicleId} onChange={(vehicleId) => setReassign({ ...reassign, vehicleId })} />}</Field>
            <div className="flex justify-end gap-2">
              <button type="button" className={button} onClick={() => setReassign(null)}>Cancel</button>
              <button
                type="button"
                className={primaryButton}
                onClick={() => {
                  if (!reassign.driverId && route.status !== "draft") return void toast.error("Choose a driver");
                  plan.saveRoutes([{ ...route, ...reassign }]);
                  setReassign(null);
                  toast.success(`Assigned to ${driverName(plan, reassign.driverId)}`);
                }}
              >
                Save assignment
              </button>
            </div>
          </>
        )}
      </Modal>
      <Confirm
        open={confirm === "cancel"}
        onClose={() => setConfirm(null)}
        title="Cancel this route?"
        description={`${route.name} stays on record with status Cancelled. You can reschedule it by editing and saving it.`}
        action="Cancel route"
        onConfirm={() => {
          plan.saveRoutes([{ ...route, status: "cancelled" }]);
          toast.success("Route cancelled");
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
          router.push("/schedule");
        }}
      />
    </Page>
  );
}
