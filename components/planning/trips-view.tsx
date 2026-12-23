"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Card, Empty } from "@/components/shared/ui";
import type { Planning } from "@/hooks/use-planning";
import { formatClock, isoDate, shortDate } from "@/lib/format";
import { progressOf, routeMetrics } from "@/lib/planning/metrics";
import type { PlanRoute } from "@/lib/planning/types";
import { cn } from "@/lib/utils";
import { matches, NO_FILTERS, RouteFilters } from "./filters";
import { button, driverName, input, Modal, Page, StatusBadge, TextLink, vehicleReg } from "./ui";

const PAGE = 10;

/** A trip is one dated run of a published route. Actual times are demo values. */
function toTrip(plan: Planning, r: PlanRoute) {
  const m = routeMetrics(r);
  const started = r.status === "in-progress" || r.status === "delayed" || r.status === "completed";
  const actual = started ? r.startMin + (Number(r.id.slice(-2)) % 7) + (r.status === "delayed" ? 12 : 0) : null;
  return {
    route: r,
    id: r.id.replace(/^RT/, "TR"),
    name: r.name,
    driver: driverName(plan, r.driverId),
    vehicle: vehicleReg(plan, r.vehicleId),
    from: r.start.name,
    to: r.end?.name ?? r.stops.at(-1)?.name ?? "—",
    scheduled: `${r.date} ${String(r.startMin).padStart(4, "0")}`,
    actual,
    eta: m.endMin + (actual === null ? 0 : actual - r.startMin),
    status: r.status,
  };
}
type Trip = ReturnType<typeof toTrip>;

const day = (d: string) => shortDate(new Date(`${d}T00:00`));
const COLUMNS: { key: string; label: string; sort: (t: Trip) => string | number; cell: (t: Trip) => string }[] = [
  { key: "id", label: "Trip ID", sort: (t) => t.id, cell: (t) => t.id },
  { key: "status", label: "Status", sort: (t) => t.status, cell: (t) => t.status },
  { key: "name", label: "Route", sort: (t) => t.name, cell: (t) => t.name },
  { key: "driver", label: "Driver", sort: (t) => t.driver, cell: (t) => t.driver },
  { key: "vehicle", label: "Vehicle", sort: (t) => t.vehicle, cell: (t) => t.vehicle },
  { key: "from", label: "Start location", sort: (t) => t.from, cell: (t) => t.from },
  { key: "to", label: "Destination", sort: (t) => t.to, cell: (t) => t.to },
  { key: "scheduled", label: "Scheduled start", sort: (t) => t.scheduled, cell: (t) => `${day(t.route.date)}, ${formatClock(t.route.startMin)}` },
  { key: "actual", label: "Actual start", sort: (t) => t.actual ?? 9999, cell: (t) => (t.actual === null ? "—" : formatClock(t.actual)) },
  { key: "eta", label: "Est. arrival", sort: (t) => t.eta, cell: (t) => formatClock(t.eta) },
];

export function TripsView({ plan }: { plan: Planning }) {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(NO_FILTERS);
  const [when, setWhen] = useState(() => isoDate(new Date()));
  const [sort, setSort] = useState({ key: "scheduled", dir: 1 });
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<Trip | null>(null);

  const all = plan.routes.filter((r) => r.status !== "draft" && matches(r, filters) && (!when || r.date === when)).map((r) => toTrip(plan, r));
  const q = query.trim().toLowerCase();
  const column = COLUMNS.find((c) => c.key === sort.key)!;
  const list = all
    .filter((t) => !q || `${t.id} ${t.name} ${t.driver} ${t.vehicle} ${t.from} ${t.to}`.toLowerCase().includes(q))
    .sort((a, b) => (column.sort(a) > column.sort(b) ? 1 : column.sort(a) < column.sort(b) ? -1 : 0) * sort.dir);
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const current = Math.min(page, pages - 1);
  const rows = list.slice(current * PAGE, (current + 1) * PAGE);
  const sortBy = (key: string) => (setSort({ key, dir: sort.key === key ? -sort.dir : 1 }), setPage(0));

  return (
    <Page title="Trip Management" subtitle="Scheduled, ongoing and past trips. Drafts are not trips yet.">
      <div className="flex flex-wrap items-center gap-2">
        <input type="search" aria-label="Search trips" placeholder="Search trip, route, driver, vehicle…" className={cn(input, "w-full sm:w-72")} value={query} onChange={(e) => (setQuery(e.target.value), setPage(0))} />
        <input type="date" aria-label="Filter by trip date" className={cn(input, "w-40")} value={when} onChange={(e) => (setWhen(e.target.value), setPage(0))} />
        {when && <button type="button" className={button} onClick={() => (setWhen(""), setPage(0))}>All dates</button>}
        <RouteFilters plan={plan} value={filters} onChange={(f) => (setFilters(f), setPage(0))} />
      </div>
      <Card label="Trips" className="overflow-hidden">
        {/* Table on wide screens, cards on phones and tablets. */}
        <div className="relative hidden overflow-x-auto lg:block">
          <table className="w-full text-left text-[12.5px]">
            <thead className="border-b border-line text-[11.5px] text-ink-muted">
              <tr>
                {COLUMNS.map((c) => (
                  <th key={c.key} scope="col" aria-sort={sort.key === c.key ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className="px-3 py-2 font-semibold whitespace-nowrap">
                    <button type="button" onClick={() => sortBy(c.key)} className="inline-flex items-center gap-1 rounded hover:text-ink">
                      {c.label}
                      {sort.key !== c.key ? <ArrowUpDown size={11} aria-hidden /> : sort.dir === 1 ? <ArrowUp size={11} aria-hidden /> : <ArrowDown size={11} aria-hidden />}
                    </button>
                  </th>
                ))}
                <th scope="col" className="px-3 py-2"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id} className="border-b border-line-soft last:border-0 hover:bg-brand-surface">
                  {COLUMNS.map((c) => (
                    <td key={c.key} className={cn("px-3 py-2.5", c.key === "name" || c.key === "from" || c.key === "to" ? "max-w-36 truncate" : "whitespace-nowrap")} title={c.cell(t)}>
                      {c.key === "status" ? <StatusBadge status={t.status} /> : c.cell(t)}
                    </td>
                  ))}
                  <td className="px-3 py-1.5"><button type="button" className={button} aria-label={`View trip ${t.id}`} onClick={() => setOpen(t)}>View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="divide-y divide-line lg:hidden">
          {rows.map((t) => (
            <li key={t.id}>
              <button type="button" onClick={() => setOpen(t)} className="block w-full px-4 py-3 text-left hover:bg-brand-surface">
                <span className="flex items-center justify-between gap-2"><span className="text-[12.5px] font-semibold text-ink">{t.id}</span><StatusBadge status={t.status} /></span>
                <span className="block truncate text-[13px] text-ink">{t.name}</span>
                <span className="block truncate text-[12px] text-ink-muted">{t.driver} · {day(t.route.date)}, {formatClock(t.route.startMin)} → {formatClock(t.eta)}</span>
              </button>
            </li>
          ))}
        </ul>
        {!rows.length && <Empty>No trips match.</Empty>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-[12.5px]">
          <span aria-live="polite">{list.length ? `${current * PAGE + 1}–${current * PAGE + rows.length} of ${list.length} trips` : "0 trips"}</span>
          <span className="flex items-center gap-2">
            <button type="button" className={button} disabled={current === 0} onClick={() => setPage(current - 1)}>Previous</button>
            <span>Page {current + 1} of {pages}</span>
            <button type="button" className={button} disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>Next</button>
          </span>
        </div>
      </Card>

      <Modal open={open !== null} onClose={() => setOpen(null)} title={open ? `Trip ${open.id}` : "Trip"} description={open?.name ?? ""}>
        {open && (
          <>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px]">
              {COLUMNS.filter((c) => c.key !== "id" && c.key !== "name").map((c) => (
                <div key={c.key} className="contents">
                  <dt className="text-ink-muted">{c.label}</dt>
                  <dd className="text-ink">{c.key === "status" ? <StatusBadge status={open.status} /> : c.cell(open)}</dd>
                </div>
              ))}
              <dt className="text-ink-muted">Stops done</dt>
              <dd className="text-ink">{progressOf(open.route).completed} of {open.route.stops.length}</dd>
            </dl>
            <div className="flex gap-4 text-[13px]">
              <TextLink href={`/routes/${open.route.id}`}>Route details</TextLink>
              <TextLink href={`/map-view?id=${open.route.id}`}>View on map</TextLink>
            </div>
          </>
        )}
      </Modal>
    </Page>
  );
}
