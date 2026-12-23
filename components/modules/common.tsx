"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Card } from "@/components/shared/ui";
import { button, Confirm, Modal, Page } from "@/components/planning/ui";
import { RecordForm, type FieldDef, type Values } from "@/components/crud/record-form";
import { Skeleton } from "@/components/ui/skeleton";
import { useDb, type Db } from "@/hooks/use-db";
import { useHydrated } from "@/hooks/use-hydrated";
import { dayFrom } from "@/lib/db/seed";
import type { DriverRec, VehicleRec } from "@/lib/db/types";
import type { PlanRoute } from "@/lib/planning/types";

/** Loads the shared store, then renders. Keyed by workspace so form state never crosses over. */
export function DbGate({ children }: { children: (db: Db) => ReactNode }) {
  const db = useDb();
  const hydrated = useHydrated();
  if (db.isError)
    return (
      <Card className="m-4 p-8 text-center">
        <p className="mb-3 text-[13px] text-ink-muted">Data couldn&apos;t be loaded.</p>
        <button type="button" className={button} onClick={() => db.refetch()}>Try again</button>
      </Card>
    );
  if (!hydrated || !db.data)
    return (
      <div aria-busy="true" aria-label="Loading" className="space-y-4 p-4 lg:p-6">
        <Skeleton className="h-12 w-72 rounded-lg" />
        <Skeleton className="h-[520px] rounded-xl" />
      </div>
    );
  return <div key={db.workspaceId}>{children(db as Db)}</div>;
}

export const screen = (render: (db: Db) => ReactNode) => <DbGate>{render}</DbGate>;
export { Page };

export const byId = <T extends { id: string }>(list: T[], id: string) => list.find((x) => x.id === id);
export const nameOf = (list: { id: string; name: string }[], id: string | null | undefined, none = "Unassigned") => list.find((x) => x.id === id)?.name ?? none;
export const regOf = (db: Db, id: string | null | undefined) => db.data.vehicles.find((v) => v.id === id)?.reg ?? "No vehicle";

export const isRunning = (r: PlanRoute) => r.date === dayFrom(0) && (r.status === "in-progress" || r.status === "delayed");
export const isUpcoming = (r: PlanRoute) => r.date >= dayFrom(0) && (r.status === "scheduled" || r.status === "draft");

export function vehicleState(db: Db, v: VehicleRec) {
  if (v.status !== "available") return v.status;
  return db.data.routes.some((r) => r.vehicleId === v.id && isRunning(r)) ? "on-route" : "available";
}
export function driverState(db: Db, d: DriverRec) {
  if (d.employment === "inactive") return "inactive";
  return db.data.routes.some((r) => r.driverId === d.id && isRunning(r)) ? "on-route" : d.availability;
}
/** May this driver or vehicle take new work? */
export const canDrive = (d: DriverRec) => d.employment === "active" && (d.availability === "available" || d.availability === "break");

export const expiryState = (date: string, warnDays: number) => (!date ? "" : date < dayFrom(0) ? "overdue" : date <= dayFrom(warnDays) ? "high" : "");

/** A form in a dialog, for records without their own page. */
export function FormModal({ title, description, fields, initial, onSave, onClose, submit }: { title: string; description: string; fields: FieldDef[]; initial: Values | null; onSave: (v: Values) => void; onClose: () => void; submit?: string }) {
  return (
    <Modal open={initial !== null} onClose={onClose} title={title} description={description} wide>
      {initial && <RecordForm bare fields={fields} initial={initial} onSave={(v) => { onSave(v); onClose(); }} onCancel={onClose} submit={submit} />}
    </Modal>
  );
}

/** `ask({...})` shows a confirmation; render `dialog` once. */
export function useConfirm() {
  const [state, ask] = useState<{ title: string; description: string; action: string; run: () => void } | null>(null);
  const dialog = <Confirm open={state !== null} onClose={() => ask(null)} title={state?.title ?? ""} description={state?.description ?? ""} action={state?.action ?? "Confirm"} onConfirm={() => state?.run()} />;
  return { ask, dialog };
}

export const saved = (what: string, detail?: string) => toast.success(what, detail ? { description: detail } : undefined);
