"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useStoredState } from "@/hooks/use-stored-state";
import { resolveRange, type DateRange } from "@/lib/date-range";
import { WORKSPACES, type WorkspaceId } from "@/lib/mock-data/workspaces";

/** A "show this on the map" request from search, lists or quick actions. `nonce` lets the same target be asked for twice. */
export interface MapFocus {
  kind: "route" | "driver" | "vehicle" | "stop" | "rep";
  id: string;
  nonce: number;
}

const DEFAULT_RANGE: DateRange = { preset: "today" };

interface ShellState {
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  collapsed: boolean;
  toggleCollapsed: () => void;
  workspaceId: WorkspaceId;
  setWorkspaceId: (id: WorkspaceId) => void;
  range: DateRange;
  setRange: (r: DateRange) => void;
  focus: MapFocus | null;
  showOnMap: (kind: MapFocus["kind"], id: string) => void;
}

const ShellContext = createContext<ShellState | null>(null);

export function ShellProvider({ children }: { children: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useStoredState("evoq-routego:sidebar-collapsed", false);
  const [storedWorkspace, setWorkspace] = useStoredState<WorkspaceId>("evoq-routego:workspace", "blr");
  const [range, setRange] = useStoredState<DateRange>("evoq-routego:range", DEFAULT_RANGE, "session");
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const workspaceId = WORKSPACES.some((w) => w.id === storedWorkspace) ? storedWorkspace : "blr";

  const showOnMap = useCallback((kind: MapFocus["kind"], id: string) => setFocus((f) => ({ kind, id, nonce: (f?.nonce ?? 0) + 1 })), []);
  const setWorkspaceId = useCallback(
    (id: WorkspaceId) => {
      setFocus(null);
      setWorkspace(id);
    },
    [setWorkspace],
  );

  const value = useMemo(
    () => ({ drawerOpen, setDrawerOpen, collapsed, toggleCollapsed: () => setCollapsed(!collapsed), workspaceId, setWorkspaceId, range, setRange, focus, showOnMap }),
    [drawerOpen, collapsed, setCollapsed, workspaceId, setWorkspaceId, range, setRange, focus, showOnMap],
  );
  return (
    <ShellContext.Provider value={value}>
      <div data-sidebar={collapsed ? "collapsed" : "expanded"} className="group/shell">
        {children}
      </div>
    </ShellContext.Provider>
  );
}

export function useShell() {
  const ctx = useContext(ShellContext);
  if (!ctx) throw new Error("useShell must be used inside ShellProvider");
  return ctx;
}

export function useResolvedRange() {
  return resolveRange(useShell().range);
}
