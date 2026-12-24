"use client";

import { CircleCheckBig, Clock3, Navigation, PackageCheck, Route, Truck, UserRoundCheck, UsersRound } from "lucide-react";
import { KpiCard, type Kpi } from "@/components/shared/kpi-card";
import type { ResolvedRange } from "@/lib/date-range";
import { before, inRange, sum, trendDays } from "@/lib/metrics";
import type { DriverStatus, Operations, RouteStatus } from "@/lib/types";

export interface KpiActions {
  showRoutes: (statuses: RouteStatus[]) => void;
  showDrivers: (status: DriverStatus | "all") => void;
  showVehicles: () => void;
  showPerformance: () => void;
}

export function KpiGrid({ ops, range, actions }: { ops: Operations; range: ResolvedRange; actions: KpiActions }) {
  const h = ops.history;
  const now = inRange(h, range);
  const prev = before(h, range);
  const trend = trendDays(h, range);
  const today = h[0];
  const yesterday = h[1];
  const series = (k: "totalRoutes" | "completed" | "pending" | "deliveries" | "activeRoutes" | "activeDrivers" | "totalDrivers" | "totalVehicles") => trend.map((d) => d[k]);
  // Totals cover the selected range; "now" figures are live and ignore it.
  const total = (k: "totalRoutes" | "completed" | "pending" | "deliveries") => ({ value: sum(now, k), previous: sum(prev, k), trend: series(k), compare: range.compare });
  const live = (k: "activeRoutes" | "activeDrivers") => ({ value: today[k], previous: yesterday[k], trend: series(k), compare: "vs yesterday" });
  const roster = (k: "totalDrivers" | "totalVehicles") => ({ value: today[k], previous: h[range.start + 1][k], trend: series(k), compare: `since ${range.length === 1 ? "yesterday" : "period start"}` });

  const kpis: Kpi[] = [
    { key: "total", label: "Total routes", icon: Route, ...total("totalRoutes"), action: "Show all routes on the map", onSelect: () => actions.showRoutes(["active", "delayed", "completed", "pending"]) },
    { key: "active", label: "Active routes (now)", icon: Navigation, ...live("activeRoutes"), action: "Show routes on the road", onSelect: () => actions.showRoutes(["active", "delayed"]) },
    { key: "completed", label: "Completed routes", icon: CircleCheckBig, ...total("completed"), action: "Show completed routes", onSelect: () => actions.showRoutes(["completed"]) },
    { key: "pending", label: "Pending routes", icon: Clock3, ...total("pending"), lowerIsBetter: true, action: "Show pending routes", onSelect: () => actions.showRoutes(["pending"]) },
    { key: "drivers", label: "Total drivers", icon: UsersRound, ...roster("totalDrivers"), action: "Show all drivers", onSelect: () => actions.showDrivers("all") },
    { key: "activeDrivers", label: "Active drivers (now)", icon: UserRoundCheck, ...live("activeDrivers"), action: "Show drivers on route", onSelect: () => actions.showDrivers("on-route") },
    { key: "vehicles", label: "Total vehicles", icon: Truck, ...roster("totalVehicles"), action: "Show vehicle status", onSelect: actions.showVehicles },
    { key: "deliveries", label: "Deliveries completed", icon: PackageCheck, ...total("deliveries"), action: "Show route performance", onSelect: actions.showPerformance },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-4">
      {kpis.map((k) => (
        <KpiCard key={k.key} kpi={k} />
      ))}
    </div>
  );
}
