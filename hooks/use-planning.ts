"use client";

import { useCallback, useMemo } from "react";
import { useShell } from "@/components/layout/shell-context";
import { useBaseOperations, usePlanChanges } from "./use-operations";
import { currentChanges } from "@/lib/planning/dashboard";
import { applyFleet, plannerPlaces } from "@/lib/db/fleet-overlay";
import { merge } from "@/lib/db/merge";
import { seedCustomers, seedRoutes, seedTemplates } from "@/lib/planning/seed";
import type { PlanRoute, RouteTemplate } from "@/lib/planning/types";

export function usePlanning() {
  const { workspaceId } = useShell();
  const { data: base, isError, refetch } = useBaseOperations(workspaceId);
  const [changes, setChanges] = usePlanChanges(workspaceId);
  // Drivers and vehicles as edited in Fleet; routes are still seeded from the fetched data.
  const ops = useMemo(() => base && applyFleet(base, changes), [base, changes]);

  const seed = useMemo(() => {
    if (!base) return null;
    const customers = seedCustomers(base);
    const routes = seedRoutes(base, customers);
    return { customers, routes, templates: seedTemplates(routes) };
  }, [base]);

  const routes = useMemo(() => (seed ? merge(seed.routes, currentChanges(changes.routes ?? {})) : []), [seed, changes]);
  const templates = useMemo(() => (seed ? merge(seed.templates, changes.templates) : []), [seed, changes]);
  // Customers and locations edited in their own modules appear in the planner's search.
  const customers = useMemo(() => (seed ? plannerPlaces(seed.customers, changes) : []), [seed, changes]);

  const saveRoutes = useCallback(
    (list: PlanRoute[]) => setChanges({ ...changes, routes: { ...changes.routes, ...Object.fromEntries(list.map((r) => [r.id, r])) } }),
    [changes, setChanges],
  );
  const deleteRoute = useCallback((id: string) => setChanges({ ...changes, routes: { ...changes.routes, [id]: null } }), [changes, setChanges]);
  const saveTemplate = useCallback((t: RouteTemplate) => setChanges({ ...changes, templates: { ...changes.templates, [t.id]: t } }), [changes, setChanges]);
  const deleteTemplate = useCallback((id: string) => setChanges({ ...changes, templates: { ...changes.templates, [id]: null } }), [changes, setChanges]);

  /** Next unused id; deleted ids are never handed out again. */
  const nextId = useCallback(
    (kind: "route" | "template") => {
      const prefix = kind === "route" ? `RT-${workspaceId.toUpperCase()}-` : "TPL-";
      const used = Object.keys((kind === "route" ? changes.routes : changes.templates) ?? {});
      let n = kind === "route" ? 901 : 201;
      while (used.includes(`${prefix}${n}`)) n++;
      return `${prefix}${n}`;
    },
    [workspaceId, changes],
  );

  return { ops, isError, refetch, ready: seed !== null, customers, routes, templates, saveRoutes, deleteRoute, saveTemplate, deleteTemplate, nextId };
}

export type Planning = ReturnType<typeof usePlanning>;
