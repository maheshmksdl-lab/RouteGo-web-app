import { nextStopIndex, PLAN_META, routePath } from "@/lib/planning/metrics";
import type { PlanRoute } from "@/lib/planning/types";
import type { MapRoute } from "./route-map-canvas";

/** A plan route as the map draws it; stop markers take the colour of their status. */
export function toMapRoute(r: PlanRoute, color?: string): MapRoute {
  const meta = PLAN_META[r.status];
  const last = r.stops.at(-1);
  const next = nextStopIndex(r);
  return {
    id: r.id,
    label: r.name || "New route",
    color: color ?? meta.color,
    dash: color ? undefined : meta.dash,
    path: routePath(r),
    start: r.start,
    end: r.end ?? (last ? { name: last.name, lat: last.lat, lng: last.lng } : null),
    stops: r.stops.map((s, i) => ({ next: i === next, lat: s.lat, lng: s.lng, label: s.name, color: color ?? (s.status === "completed" ? PLAN_META.completed.color : s.status === "delayed" ? PLAN_META.delayed.color : meta.color) })),
  };
}
