"use client";

import { useState, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { Badge, Card, CardHeader, Empty, Segmented } from "@/components/shared/ui";
import { useShell, type MapFocus } from "@/components/layout/shell-context";
import { formatClock, formatKm } from "@/lib/format";
import type { Operations } from "@/lib/types";

export type UpcomingTab = "routes" | "deliveries" | "delayed" | "drivers" | "tasks";

interface Row {
  key: string;
  title: string;
  detail: string;
  end: ReactNode;
  target?: [MapFocus["kind"], string];
}

function rowsFor(ops: Operations, tab: UpcomingTab, done: string[]): Row[] {
  const driver = (id: string | null) => ops.drivers.find((d) => d.id === id)?.name ?? "Unassigned";
  if (tab === "routes")
    return ops.routes
      .filter((r) => r.status === "pending")
      .sort((a, b) => a.startMin - b.startMin)
      .map((r) => ({ key: r.id, title: `${r.id} · ${r.name}`, detail: `${driver(r.driverId)} · ${r.stops.length} stops · ${formatKm(r.distanceKm)}`, end: formatClock(r.startMin), target: ["route", r.id] }));
  if (tab === "deliveries")
    return ops.routes
      .filter((r) => r.status !== "completed")
      .flatMap((r) => r.stops.filter((_, i) => r.progress < (i + 1) / r.stops.length).map((s) => ({ s, r })))
      .sort((a, b) => a.s.eta + a.r.delayMin - (b.s.eta + b.r.delayMin))
      .map(({ s, r }) => ({ key: s.id, title: s.customer, detail: `${s.area} · ${r.id}`, end: `ETA ${formatClock(s.eta + r.delayMin)}`, target: ["stop", s.id] }));
  if (tab === "delayed")
    return ops.routes
      .filter((r) => r.status === "delayed")
      .map((r) => ({ key: r.id, title: `${r.id} · ${r.name}`, detail: driver(r.driverId), end: <Badge tone="danger">{r.delayMin} min late</Badge>, target: ["route", r.id] }));
  if (tab === "drivers")
    return ops.drivers
      .filter((d) => d.status === "available" && !ops.routes.some((r) => r.driverId === d.id && r.status === "pending"))
      .map((d) => ({ key: d.id, title: d.name, detail: `${d.id} · free for assignment`, end: <Badge tone="success">Available</Badge> }));
  return ops.tasks
    .filter((t) => !done.includes(t.id))
    .map((t) => ({ key: t.id, title: t.title, detail: `${t.detail} · ${t.due}`, end: <Badge tone={t.priority === "high" ? "danger" : t.priority === "medium" ? "warning" : "neutral"}>{t.priority}</Badge> }));
}

const TABS: { value: UpcomingTab; label: string }[] = [
  { value: "routes", label: "Scheduled" },
  { value: "deliveries", label: "Deliveries" },
  { value: "delayed", label: "Delayed" },
  { value: "drivers", label: "Unassigned drivers" },
  { value: "tasks", label: "Tasks" },
];

export function UpcomingOperations({ ops }: { ops: Operations }) {
  const { showOnMap } = useShell();
  const [tab, setTab] = useState<UpcomingTab>("routes");
  const [done, setDone] = useState<string[]>([]);
  const rows = rowsFor(ops, tab, done);

  return (
    <Card label="Upcoming and pending operations">
      <CardHeader title="Upcoming & pending" subtitle="Today's queue" />
      <div className="px-4 pb-3 sm:px-5">
        <Segmented label="Queue" value={tab} onChange={setTab} options={TABS.map((t) => ({ ...t, count: rowsFor(ops, t.value, done).length }))} />
      </div>
      <ul className="max-h-[316px] overflow-y-auto border-t border-line scrollbar-thin">
        {rows.map((row) => {
          const body = (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-semibold text-ink">{row.title}</span>
                <span className="block truncate text-[12px] text-ink-muted">{row.detail}</span>
              </span>
              <span className="shrink-0 text-[12px] text-ink-body capitalize">{row.end}</span>
            </>
          );
          const cls = "flex w-full items-center gap-3 border-b border-line-soft px-4 py-2.5 text-left sm:px-5";
          return (
            <li key={row.key}>
              {row.target ? (
                <button
                  type="button"
                  className={`${cls} hover:bg-brand-surface`}
                  onClick={() => {
                    showOnMap(...row.target!);
                    document.getElementById("operations-map")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  {body}
                  <ChevronRight size={14} aria-hidden className="text-ink-faint" />
                </button>
              ) : tab === "tasks" ? (
                <label className={`${cls} cursor-pointer hover:bg-brand-surface`}>
                  <input type="checkbox" className="size-4 accent-[var(--brand)]" checked={false} onChange={() => setDone([...done, row.key])} aria-label={`Mark "${row.title}" done`} />
                  {body}
                </label>
              ) : (
                <div className={cls}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
      {rows.length === 0 && <Empty>Nothing waiting here.</Empty>}
      {tab === "tasks" && done.length > 0 && (
        <button type="button" onClick={() => setDone([])} className="w-full px-5 py-2.5 text-left text-[12px] font-medium text-brand-depth">
          Undo {done.length} completed
        </button>
      )}
    </Card>
  );
}
