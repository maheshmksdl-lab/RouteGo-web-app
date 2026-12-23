"use client";

import { useCallback, useMemo } from "react";
import { useShell } from "@/components/layout/shell-context";
import { useBaseOperations, usePlanChanges } from "./use-operations";
import { mergeAll } from "@/lib/db/merge";
import { buildSeed } from "@/lib/db/seed";
import type { AppEvent, Changes, Collections, Name, Settings } from "@/lib/db/types";
import { DEFAULT_SETTINGS, SETTINGS_KEY } from "@/lib/db/settings";
import { useStoredState } from "./use-stored-state";

export interface Patch {
  collection: Name;
  id: string;
  /** null deletes. */
  value: Collections[Name] | null;
}
export const put = <K extends Name>(collection: K, value: Collections[K]): Patch => ({ collection, id: value.id, value });
export const drop = (collection: Name, id: string): Patch => ({ collection, id, value: null });
export type NewEvent = Omit<AppEvent, "id" | "at">;

const NO_SETTINGS: Partial<Settings> = {};

/** Settings apply to every workspace. */
export function useSettings() {
  const [stored, setStored] = useStoredState<Partial<Settings>>(SETTINGS_KEY, NO_SETTINGS);
  const settings = useMemo(() => ({ ...DEFAULT_SETTINGS, ...stored }), [stored]);
  const saveSettings = useCallback((patch: Partial<Settings>) => setStored({ ...stored, ...patch }), [stored, setStored]);
  return { settings, saveSettings };
}

export function useDb() {
  const { workspaceId } = useShell();
  const { data: ops, isError, refetch } = useBaseOperations(workspaceId);
  const [changes, setChanges] = usePlanChanges(workspaceId);
  const seed = useMemo(() => (ops ? buildSeed(ops) : null), [ops]);
  const data = useMemo(() => (seed && ops ? mergeAll(seed, changes, ops.depot.name) : null), [seed, ops, changes]);

  /** Every related write in one step, with an optional entry in the notification feed. */
  const commit = useCallback(
    (patches: Patch[], event?: NewEvent) => {
      const next = { ...changes } as Record<string, Record<string, unknown>>;
      for (const p of patches) next[p.collection] = { ...next[p.collection], [p.id]: p.value };
      if (event) {
        const id = `EVT-${Date.now()}-${Math.round(Math.random() * 1e4)}`;
        next.events = { ...next.events, [id]: { ...event, id, at: new Date().toISOString() } };
      }
      setChanges(next as Changes);
    },
    [changes, setChanges],
  );

  /** Next unused id such as VEH-901. Deleted ids are never reused. */
  const nextId = useCallback(
    (collection: Name, prefix: string, taken: { id: string }[] = []) => {
      const used = new Set([...Object.keys(changes[collection] ?? {}), ...taken.map((t) => t.id)]);
      let n = 901;
      while (used.has(`${prefix}-${n}`)) n++;
      return `${prefix}-${n}`;
    },
    [changes],
  );

  const { settings, saveSettings } = useSettings();
  return { workspaceId, ops, data, settings, saveSettings, commit, nextId, changes, setChanges, isError, refetch };
}

export type Db = Omit<ReturnType<typeof useDb>, "data" | "ops"> & { data: NonNullable<ReturnType<typeof useDb>["data"]>; ops: NonNullable<ReturnType<typeof useDb>["ops"]> };
