/** Application-wide search over the shared records. */
import { formatDate } from "@/lib/format";
import type { Seed } from "./seed";

export type HitKind = "route" | "driver" | "vehicle" | "customer" | "delivery" | "location" | "task";
export interface Hit { kind: HitKind; id: string; title: string; detail: string; href: string }

const PER_KIND = 4;

export function searchAll(db: Seed, query: string): Hit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const pick = <T,>(list: T[], text: (x: T) => string, make: (x: T) => Hit) => list.filter((x) => text(x).toLowerCase().includes(q)).slice(0, PER_KIND).map(make);
  const driver = (id: string | null) => db.drivers.find((d) => d.id === id)?.name ?? "Unassigned";
  // Newest first, so today's records lead.
  const byDate = <T extends { date: string }>(list: T[]) => [...list].sort((a, b) => b.date.localeCompare(a.date));
  return [
    ...pick(byDate(db.routes), (r) => `${r.id} ${r.name}`, (r) => ({ kind: "route", id: r.id, title: r.name, detail: `${r.id} · ${formatDate(r.date)} · ${driver(r.driverId)}`, href: `/routes/${r.id}` })),
    ...pick(db.drivers, (d) => `${d.name} ${d.employeeId} ${d.phone}`, (d) => ({ kind: "driver", id: d.id, title: d.name, detail: d.employeeId, href: `/drivers/${d.id}` })),
    ...pick(db.vehicles, (v) => `${v.reg} ${v.name} ${v.model}`, (v) => ({ kind: "vehicle", id: v.id, title: v.reg, detail: `${v.name} · ${v.model}`, href: `/vehicles/${v.id}` })),
    ...pick(db.customers, (c) => `${c.name} ${c.company} ${c.contactPerson} ${c.address}`, (c) => ({ kind: "customer", id: c.id, title: c.name, detail: c.address, href: `/customers/${c.id}` })),
    ...pick(byDate(db.deliveries), (d) => `${d.id} ${d.customerName} ${d.address}`, (d) => ({ kind: "delivery", id: d.id, title: `${d.id} · ${d.customerName}`, detail: `${formatDate(d.date)} · ${d.status}`, href: `/deliveries/${d.id}` })),
    ...pick(db.locations, (l) => `${l.name} ${l.address}`, (l) => ({ kind: "location", id: l.id, title: l.name, detail: l.address, href: `/locations/${l.id}` })),
    ...pick(db.tasks, (t) => `${t.title} ${t.assignee}`, (t) => ({ kind: "task", id: t.id, title: t.title, detail: `${t.assignee} · due ${formatDate(t.due)}`, href: `/tasks/${t.id}` })),
  ];
}
