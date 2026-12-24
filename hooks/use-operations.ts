"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useStoredState } from "./use-stored-state";
import { fetchOperations } from "@/lib/api/operations";
import { logisticsId, type WorkspaceId } from "@/lib/mock-data/workspaces";
import { applyPlan } from "@/lib/planning/dashboard";
import { applyFleet } from "@/lib/db/fleet-overlay";
import type { Changes } from "@/lib/db/types";

const EMPTY: Changes = {};

/** The demo seed is rebuilt on each load; only the user's changes are stored. */
export const usePlanChanges = (workspaceId: WorkspaceId) => useStoredState<Changes>(`evoq-routego:plans:${logisticsId(workspaceId)}`, EMPTY);

/** Operations as fetched, before any plan edits. Planning seeds itself from this. */
export function useBaseOperations(workspaceId: WorkspaceId) {
  const id = logisticsId(workspaceId);
  return useQuery({ queryKey: ["operations", id], queryFn: () => fetchOperations(id) });
}

/** Operations including the user's plan for today. */
export function useOperations(workspaceId: WorkspaceId) {
  const query = useBaseOperations(workspaceId);
  const [changes] = usePlanChanges(workspaceId);
  const data = useMemo(() => query.data && applyPlan(applyFleet(query.data, changes), changes.routes ?? {}), [query.data, changes]);
  return { ...query, data };
}
