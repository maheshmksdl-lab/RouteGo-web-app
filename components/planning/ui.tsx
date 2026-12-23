"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import Link from "next/link";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge, Card } from "@/components/shared/ui";
import { useHydrated } from "@/hooks/use-hydrated";
import { usePlanning, type Planning } from "@/hooks/use-planning";
import { useShell } from "@/components/layout/shell-context";
import { capacityKg, PLAN_META } from "@/lib/planning/metrics";
import type { PlanStatus } from "@/lib/planning/types";
import { cn } from "@/lib/utils";

export const button = "inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-line bg-card px-3 text-[12.5px] font-semibold whitespace-nowrap text-ink hover:border-brand-soft hover:bg-brand-surface disabled:pointer-events-none disabled:opacity-50";
export const primaryButton = cn(button, "border-brand bg-brand text-primary-foreground hover:border-brand-press hover:bg-brand-press");
export const signalButton = cn(button, "border-signal bg-signal text-signal-foreground hover:border-signal-press hover:bg-signal-press");
export const dangerButton = cn(button, "text-danger hover:border-danger hover:bg-[var(--danger-bg)]");
export const iconButton = "inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-body hover:bg-brand-10 hover:text-ink disabled:pointer-events-none disabled:opacity-35";
export const input = "h-9 w-full min-w-0 rounded-lg border border-line bg-card px-3 text-[13px] text-ink outline-none placeholder:text-ink-muted focus:border-brand focus:ring-3 focus:ring-brand-10 aria-invalid:border-danger";

export function Field({ label, error, children, className }: { label: string; error?: string; children: (id: string) => ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={cn("min-w-0 space-y-1", className)}>
      <label htmlFor={id} className="block text-[12px] font-medium text-ink-body">
        {label}
      </label>
      {children(id)}
      {error && (
        <p role="alert" className="text-[11.5px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export interface Option {
  value: string;
  label: string;
  disabled?: boolean;
}

/** The shared Select, with "" allowed as a value. */
export function Pick({ value, onChange, options, label, id, className, invalid }: { value: string; onChange: (v: string) => void; options: Option[]; label: string; id?: string; className?: string; invalid?: boolean }) {
  return (
    <Select value={value || "__none"} onValueChange={(v) => onChange(v === "__none" ? "" : v)}>
      <SelectTrigger id={id} aria-label={label} aria-invalid={invalid} className={cn("w-full min-w-0 border-line bg-card text-[13px] text-ink data-[size=default]:h-9", className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" className="max-h-72">
        {options.map((o) => (
          <SelectItem key={o.value || "__none"} value={o.value || "__none"} disabled={o.disabled} className="text-[13px]">
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

type PeopleProps = { plan: Planning; value: string | null; onChange: (id: string | null) => void; id?: string; invalid?: boolean };

export function DriverSelect({ plan, value, onChange, id, invalid }: PeopleProps) {
  return (
    <Pick
      id={id}
      invalid={invalid}
      label="Driver"
      value={value ?? ""}
      onChange={(v) => onChange(v || null)}
      options={[{ value: "", label: "Unassigned" }, ...(plan.ops?.drivers ?? []).map((d) => ({ value: d.id, label: d.status === "offline" ? `${d.name} (unavailable)` : d.name, disabled: d.status === "offline" && d.id !== value }))]}
    />
  );
}

export function VehicleSelect({ plan, value, onChange, id, invalid }: PeopleProps) {
  return (
    <Pick
      id={id}
      invalid={invalid}
      label="Vehicle"
      value={value ?? ""}
      onChange={(v) => onChange(v || null)}
      options={[
        { value: "", label: "No vehicle" },
        ...(plan.ops?.vehicles ?? []).map((v) => ({ value: v.id, label: v.status === "maintenance" ? `${v.reg} (in maintenance)` : `${v.reg} · ${v.capacityKg ?? capacityKg(v.model)} kg`, disabled: v.status === "maintenance" })),
      ]}
    />
  );
}

export const driverName = (plan: Planning, id: string | null) => plan.ops?.drivers.find((d) => d.id === id)?.name ?? "Unassigned";
export const vehicleReg = (plan: Planning, id: string | null) => plan.ops?.vehicles.find((v) => v.id === id)?.reg ?? "No vehicle";

export function StatusBadge({ status }: { status: PlanStatus }) {
  return <Badge tone={PLAN_META[status].tone}>{PLAN_META[status].label}</Badge>;
}

export function Stats({ items, className }: { items: { label: string; value: ReactNode; hint?: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line shadow-card md:grid-cols-4", className)}>
      {items.map((s) => (
        <div key={s.label} className="min-w-0 bg-card px-3.5 py-2.5">
          <dt className="text-[11.5px] leading-4 text-ink-muted">{s.label}</dt>
          <dd className="truncate text-[17px] leading-7 font-semibold text-ink">{s.value}</dd>
          {s.hint && <dd className="text-[11.5px] leading-4 text-ink-muted">{s.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}

export function Modal({ open, onClose, title, description, children, wide }: { open: boolean; onClose: () => void; title: string; description: string; children: ReactNode; wide?: boolean }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={cn("max-h-[90dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto", wide ? "sm:max-w-3xl" : "sm:max-w-lg")}>
        <DialogTitle className="pr-8 text-ink">{title}</DialogTitle>
        <DialogDescription className="text-[13px]">{description}</DialogDescription>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function Confirm({ open, onClose, onConfirm, title, description, action }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; description: string; action: string }) {
  return (
    <Modal open={open} onClose={onClose} title={title} description={description}>
      <div className="flex justify-end gap-2">
        <button type="button" className={button} onClick={onClose}>
          Keep it
        </button>
        <button
          type="button"
          className={cn(button, "border-[#b42318] bg-[#b42318] text-white hover:bg-[#912018]")}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {action}
        </button>
      </div>
    </Modal>
  );
}

export function Page({ title, subtitle, actions, children }: { title: ReactNode; subtitle: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[1680px] space-y-4 px-3 py-4 sm:px-5 lg:px-6 lg:py-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[22px] leading-8 font-semibold tracking-[-0.015em] text-ink sm:text-[25px]">{title}</h1>
          <p className="text-[13.5px] text-ink-muted">
            <span className="mr-1.5 inline-block rounded bg-[var(--warning-bg)] px-1.5 text-[12px] font-semibold text-warning">Demo data</span>
            {subtitle}
          </p>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

/** Loads the shared plan store, then renders. Keyed by workspace so form state never crosses over. */
export function PlanningGate({ children }: { children: (plan: Planning) => ReactNode }) {
  const plan = usePlanning();
  const { workspaceId } = useShell();
  const hydrated = useHydrated();
  if (plan.isError)
    return (
      <Card className="m-4 p-8 text-center">
        <p className="mb-3 text-[13px] text-ink-muted">Planning data couldn&apos;t be loaded.</p>
        <button type="button" className={button} onClick={() => plan.refetch()}>
          Try again
        </button>
      </Card>
    );
  if (!hydrated || !plan.ready)
    return (
      <div aria-busy="true" aria-label="Loading" className="space-y-4 p-4 lg:p-6">
        <Skeleton className="h-12 w-72 rounded-lg" />
        <Skeleton className="h-[560px] rounded-xl" />
      </div>
    );
  return <div key={workspaceId}>{children(plan)}</div>;
}

export function TextLink({ className, ...props }: ComponentProps<typeof Link>) {
  return <Link className={cn("font-semibold text-brand hover:underline", className)} {...props} />;
}
