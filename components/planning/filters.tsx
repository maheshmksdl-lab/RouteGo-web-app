"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import type { Planning } from "@/hooks/use-planning";
import { PLAN_META, PLAN_STATUSES } from "@/lib/planning/metrics";
import type { PlanRoute } from "@/lib/planning/types";
import { cn } from "@/lib/utils";
import { button, Pick } from "./ui";

export interface RouteFilterValue {
  driver: string;
  vehicle: string;
  status: string;
}
export const NO_FILTERS: RouteFilterValue = { driver: "", vehicle: "", status: "" };

export const matches = (r: PlanRoute, f: RouteFilterValue) => (!f.driver || r.driverId === f.driver) && (!f.vehicle || r.vehicleId === f.vehicle) && (!f.status || r.status === f.status);

/** Driver, vehicle and status filters; collapsible below the desktop breakpoint. */
export function RouteFilters({ plan, value, onChange, className }: { plan: Planning; value: RouteFilterValue; onChange: (v: RouteFilterValue) => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const active = Object.values(value).filter(Boolean).length;
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <button type="button" className={cn(button, "lg:hidden")} aria-expanded={open} onClick={() => setOpen(!open)}>
        <SlidersHorizontal size={14} aria-hidden /> Filters{active ? ` (${active})` : ""}
      </button>
      <div className={cn("w-full flex-wrap items-center gap-2 lg:flex lg:w-auto", open ? "flex" : "hidden")}>
        <Pick label="Filter by driver" className="w-full sm:w-44" value={value.driver} onChange={(driver) => onChange({ ...value, driver })} options={[{ value: "", label: "All drivers" }, ...plan.ops!.drivers.map((d) => ({ value: d.id, label: d.name }))]} />
        <Pick label="Filter by vehicle" className="w-full sm:w-44" value={value.vehicle} onChange={(vehicle) => onChange({ ...value, vehicle })} options={[{ value: "", label: "All vehicles" }, ...plan.ops!.vehicles.map((v) => ({ value: v.id, label: v.reg }))]} />
        <Pick label="Filter by status" className="w-full sm:w-44" value={value.status} onChange={(status) => onChange({ ...value, status })} options={[{ value: "", label: "All statuses" }, ...PLAN_STATUSES.map((s) => ({ value: s, label: PLAN_META[s].label }))]} />
        {active > 0 && (
          <button type="button" className={button} onClick={() => onChange(NO_FILTERS)}>Clear filters</button>
        )}
      </div>
    </div>
  );
}
