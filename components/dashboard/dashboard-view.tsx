"use client";

import { useState } from "react";
import { useResolvedRange, useShell } from "@/components/layout/shell-context";
import { KpiSkeleton } from "@/components/shared/kpi-card";
import { Card } from "@/components/shared/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { useHydrated } from "@/hooks/use-hydrated";
import { useOperations } from "@/hooks/use-operations";
import { longDate } from "@/lib/format";
import { CURRENT_USER, workspaceOf } from "@/lib/mock-data/workspaces";
import { BizDashboard } from "@/components/biz/biz-dashboard";
import { ROUTE_STATUSES } from "@/lib/route-meta";
import type { RouteStatus } from "@/lib/types";
import { DateRangePicker } from "./date-range-picker";
import { DriverOverview, FleetStatus, type DriverFilter } from "./fleet-overview";
import { KpiGrid } from "./kpi-grid";
import { OperationsMap } from "./operations-map";
import { QuickActions } from "./quick-actions";
import { RecentActivity } from "./recent-activity";
import { RoutePerformance } from "./route-performance";
import { UpcomingOperations } from "./upcoming-operations";

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

const greeting = (hour: number) => (hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");

function LogisticsDashboard() {
  const hydrated = useHydrated();
  const { workspaceId } = useShell();
  const range = useResolvedRange();
  const { data: ops, isError, refetch } = useOperations(workspaceId);
  const [statuses, setStatuses] = useState<RouteStatus[]>(ROUTE_STATUSES);
  const [driverFilter, setDriverFilter] = useState<DriverFilter>("all");
  const [simulate, setSimulate] = useState(false);

  return (
    <div className="mx-auto w-full max-w-[1680px] space-y-4 px-3 py-4 sm:px-5 lg:px-6 lg:py-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[22px] leading-8 font-semibold tracking-[-0.015em] text-ink sm:text-[25px]">
            {hydrated ? greeting(new Date().getHours()) : "Welcome"}, {CURRENT_USER.firstName}
          </h1>
          <p className="text-[13.5px] text-ink-muted">{hydrated ? `${longDate(new Date())} · ` : ""}Here&apos;s how your operations are running.</p>
        </div>
        {hydrated && <DateRangePicker />}
      </div>

      <QuickActions
        onTrack={() => {
          setStatuses(["active", "delayed"]);
          setSimulate(true);
          scrollTo("operations-map");
        }}
      />

      {isError ? (
        <Card className="p-8 text-center">
          <p className="mb-3 text-[13px] text-ink-muted">The dashboard couldn&apos;t be loaded.</p>
          <button type="button" onClick={() => refetch()} className="rounded-lg border border-line px-4 py-2 text-[13px] font-medium">
            Try again
          </button>
        </Card>
      ) : !hydrated || !ops ? (
        <div aria-busy="true" aria-label="Loading dashboard" className="space-y-4">
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <KpiSkeleton key={i} />
            ))}
          </div>
          <Skeleton className="h-[640px] rounded-xl" />
        </div>
      ) : (
        // Keyed by workspace so selections and simulation positions don't carry across.
        <div key={workspaceId} className="space-y-4">
          <KpiGrid
            ops={ops}
            range={range}
            actions={{
              showRoutes: (s) => {
                setStatuses(s);
                scrollTo("operations-map");
              },
              showDrivers: (s) => {
                setDriverFilter(s);
                scrollTo("drivers");
              },
              showVehicles: () => scrollTo("fleet"),
              showPerformance: () => scrollTo("performance"),
            }}
          />
          <OperationsMap ops={ops} statuses={statuses} onStatusesChange={setStatuses} simulate={simulate} onSimulateChange={setSimulate} />
          <RoutePerformance ops={ops} range={range} />
          <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <DriverOverview ops={ops} filter={driverFilter} onFilter={setDriverFilter} />
            <FleetStatus ops={ops} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <UpcomingOperations ops={ops} />
            <RecentActivity ops={ops} />
          </div>
          <p className="text-center text-[11.5px] text-ink-muted">Prototype · all tracking, driver, vehicle and performance data shown is demo data.</p>
        </div>
      )}
    </div>
  );
}

/** Each kind of workspace has its own dashboard. */
export function DashboardView() {
  const hydrated = useHydrated();
  const { workspaceId } = useShell();
  const kind = workspaceOf(workspaceId).kind;
  if (hydrated && kind !== "logistics") return <BizDashboard key={workspaceId} kind={kind} />;
  return <LogisticsDashboard />;
}
