"use client";

import type { ReactNode } from "react";
import { initials } from "@/lib/format";
import type { Tone } from "@/lib/route-meta";
import { cn } from "@/lib/utils";

export function Card({ label, children, className, id }: { label?: string; children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} aria-label={label} className={cn("min-w-0 rounded-xl border border-line bg-card shadow-card", className)}>
      {children}
    </section>
  );
}

export function CardHeader({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 px-4 pt-4 pb-3 sm:px-5">
      <div className="min-w-0">
        <h2 className="text-[15px] leading-6 font-semibold text-ink">{title}</h2>
        {subtitle && <p className="text-[12px] leading-4 text-ink-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

const TONES: Record<Tone, string> = {
  info: "bg-[var(--info-bg)] text-[var(--info)]",
  success: "bg-[var(--success-bg)] text-success",
  warning: "bg-[var(--warning-bg)] text-warning",
  danger: "bg-[var(--danger-bg)] text-danger",
  neutral: "bg-[var(--neutral-bg)] text-[var(--neutral-fg)]",
};

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11.5px] leading-[18px] font-medium whitespace-nowrap", TONES[tone])}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-tint text-[11px] font-semibold text-brand-depth", className)}>
      {initials(name)}
    </span>
  );
}

export function ProgressBar({ value, color = "var(--brand)", label }: { value: number; color?: string; label: string }) {
  const pct = Math.round(value * 100);
  return (
    <span role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="block h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <span className="block h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: color }} />
    </span>
  );
}

/** Small segmented control; scrolls sideways when space is tight. */
export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number }[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex max-w-full gap-0.5 overflow-x-auto rounded-lg bg-muted p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn("rounded-md px-2.5 py-2 text-[12px] font-medium whitespace-nowrap sm:py-1", o.value === value ? "bg-card text-ink shadow-card" : "text-ink-muted hover:text-ink")}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1 tabular-nums opacity-70">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-4 py-8 text-center text-[13px] text-ink-muted">{children}</p>;
}
