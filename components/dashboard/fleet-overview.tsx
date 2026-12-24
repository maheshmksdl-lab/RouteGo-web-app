"use client";

import { Wrench } from "lucide-react";
import { Avatar, Badge, Card, CardHeader, Empty, ProgressBar, Segmented } from "@/components/shared/ui";
import { useShell } from "@/components/layout/shell-context";
import { DRIVER_META, ROUTE_META, VEHICLE_META } from "@/lib/route-meta";
import type { DriverStatus, Operations, VehicleStatus } from "@/lib/types";

export type DriverFilter = DriverStatus | "all";

const DRIVER_ORDER: DriverStatus[] = ["on-route", "available", "break", "offline"];
const VEHICLE_ORDER: VehicleStatus[] = ["in-use", "available", "maintenance"];

export function DriverOverview({ ops, filter, onFilter }: { ops: Operations; filter: DriverFilter; onFilter: (f: DriverFilter) => void }) {
  const { showOnMap } = useShell();
  const count = (s: DriverStatus) => ops.drivers.filter((d) => d.status === s).length;
  const rows = ops.drivers.filter((d) => filter === "all" || d.status === filter).sort((a, b) => DRIVER_ORDER.indexOf(a.status) - DRIVER_ORDER.indexOf(b.status));

  return (
    <Card id="drivers" label="Drivers" className="flex scroll-mt-20 flex-col">
      <CardHeader
        title="Drivers"
        subtitle="Live roster · demo data"
        action={
          <Segmented
            label="Filter drivers by status"
            value={filter}
            onChange={onFilter}
            options={[{ value: "all" as DriverFilter, label: "All", count: ops.drivers.length }, ...DRIVER_ORDER.map((s) => ({ value: s as DriverFilter, label: DRIVER_META[s].label, count: count(s) }))]}
          />
        }
      />
      <div className="max-h-[360px] overflow-auto border-t border-line scrollbar-thin">
        <table className="w-full text-left text-[12.5px]">
          <thead className="sticky top-0 z-10 bg-card text-ink-muted">
            <tr>
              <th scope="col" className="border-b border-line px-4 py-2 font-medium sm:px-5">Driver</th>
              <th scope="col" className="hidden border-b border-line px-3 py-2 font-medium md:table-cell">Vehicle</th>
              <th scope="col" className="border-b border-line px-3 py-2 font-medium">Status</th>
              <th scope="col" className="hidden border-b border-line px-3 py-2 font-medium sm:table-cell">Route progress</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((d) => {
              const vehicle = ops.vehicles.find((v) => v.id === d.vehicleId);
              const route = ops.routes.find((r) => r.id === d.routeId);
              return (
                <tr key={d.id} className="border-b border-line-soft hover:bg-brand-surface">
                  <td className="px-4 py-2 sm:px-5">
                    <span className="flex items-center gap-2.5">
                      <Avatar name={d.name} />
                      <span className="min-w-0">
                        <span className="block font-semibold text-ink">{d.name}</span>
                        <span className="block text-[11.5px] text-ink-muted">{d.id}</span>
                      </span>
                    </span>
                  </td>
                  <td className="hidden px-3 py-2 md:table-cell">
                    {vehicle ? (
                      <>
                        <span className="block whitespace-nowrap text-ink tabular-nums">{vehicle.reg}</span>
                        <span className="block text-[11.5px] text-ink-muted">{vehicle.model}</span>
                      </>
                    ) : (
                      <span className="text-ink-faint">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={DRIVER_META[d.status].tone}>{DRIVER_META[d.status].label}</Badge>
                  </td>
                  <td className="hidden w-[200px] px-3 py-2 sm:table-cell">
                    {route ? (
                      <button
                        type="button"
                        onClick={() => {
                          showOnMap("route", route.id);
                          document.getElementById("operations-map")?.scrollIntoView({ behavior: "smooth" });
                        }}
                        aria-label={`Show ${route.id} on the map`}
                        className="block w-full rounded text-left"
                      >
                        <span className="mb-1 flex justify-between gap-2 text-[11.5px]">
                          <span className="font-medium text-brand-depth tabular-nums">{route.id}</span>
                          <span className="text-ink-muted">{route.status === "pending" ? "Not started" : `${Math.round(route.progress * 100)}%`}</span>
                        </span>
                        <ProgressBar value={route.progress} color={ROUTE_META[route.status].color} label={`${route.id} progress`} />
                      </button>
                    ) : (
                      <span className="text-ink-faint">No route</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <Empty>No drivers with this status.</Empty>}
      </div>
    </Card>
  );
}

export function FleetStatus({ ops }: { ops: Operations }) {
  const { showOnMap } = useShell();
  const by = (s: VehicleStatus) => ops.vehicles.filter((v) => v.status === s);
  const color: Record<VehicleStatus, string> = { "in-use": "var(--route-active)", available: "var(--route-completed)", maintenance: "var(--series-pending)" };
  return (
    <Card id="fleet" label="Fleet status" className="scroll-mt-20">
      <CardHeader title="Fleet" subtitle={`${ops.vehicles.length} vehicles · demo data`} />
      <div className="px-4 pb-4 sm:px-5">
        <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-full">
          {VEHICLE_ORDER.map((s) => (
            <span key={s} style={{ flexGrow: by(s).length, background: color[s] }} />
          ))}
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-2">
          {VEHICLE_ORDER.map((s) => (
            <div key={s}>
              <dt className="flex items-center gap-1.5 text-[11.5px] text-ink-muted">
                <span aria-hidden className="size-2 rounded-full" style={{ background: color[s] }} />
                {VEHICLE_META[s].label}
              </dt>
              <dd className="text-[20px] leading-7 font-semibold text-ink">{by(s).length}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="border-t border-line px-4 py-3 sm:px-5">
        <h3 className="mb-2 text-[12px] font-semibold text-ink">In maintenance</h3>
        <ul className="space-y-2.5">
          {by("maintenance").map((v) => (
            <li key={v.id} className="flex items-start gap-2.5">
              <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--warning-bg)] text-warning">
                <Wrench size={15} />
              </span>
              <span className="text-[12.5px]">
                <span className="block font-semibold text-ink">{v.reg} · {v.model}</span>
                <span className="block text-ink-muted">{v.note}</span>
              </span>
            </li>
          ))}
        </ul>
        <h3 className="mt-4 mb-2 text-[12px] font-semibold text-ink">Ready to dispatch</h3>
        <ul className="flex flex-wrap gap-1.5">
          {by("available").map((v) => {
            const onMap = ops.routes.some((r) => r.vehicleId === v.id && r.status === "pending");
            return (
              <li key={v.id} title={v.model} className="rounded-md border border-line px-2 py-2 text-[11.5px] text-ink-body sm:py-1">
                {onMap ? (
                  <button
                    type="button"
                    className="font-medium text-brand-depth"
                    onClick={() => {
                      showOnMap("vehicle", v.id);
                      document.getElementById("operations-map")?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    {v.reg} · booked
                  </button>
                ) : (
                  v.reg
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}
