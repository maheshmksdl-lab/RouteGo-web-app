import type { MapFocus } from "@/components/layout/shell-context";
import type { Operations } from "./types";

export interface SearchHit {
  kind: MapFocus["kind"];
  id: string;
  title: string;
  detail: string;
}

export function searchOperations(ops: Operations, query: string, limit = 8): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const all: SearchHit[] = [
    ...ops.routes.map((r) => ({ kind: "route" as const, id: r.id, title: r.id, detail: r.name })),
    ...ops.drivers.map((d) => ({ kind: "driver" as const, id: d.id, title: d.name, detail: d.routeId ?? "No route today" })),
    ...ops.vehicles.map((v) => ({ kind: "vehicle" as const, id: v.id, title: v.reg, detail: v.model })),
    ...ops.routes.flatMap((r) => r.stops.map((s) => ({ kind: "stop" as const, id: s.id, title: s.customer, detail: `${s.area} · ${r.id}` }))),
    ...ops.reps.map((p) => ({ kind: "rep" as const, id: p.id, title: p.name, detail: p.activity })),
  ];
  return all.filter((h) => `${h.title} ${h.detail}`.toLowerCase().includes(q)).slice(0, limit);
}
