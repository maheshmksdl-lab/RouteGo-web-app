import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from "lucide-react";
import { percentChange } from "@/lib/metrics";
import { cn } from "@/lib/utils";
import { Sparkline } from "./sparkline";
import { Skeleton } from "@/components/ui/skeleton";

export interface Kpi {
  key: string;
  label: string;
  icon: LucideIcon;
  value: number;
  previous: number;
  trend: number[];
  /** "vs previous day" etc. */
  compare: string;
  /** For counts such as pending work, a rise is bad news. */
  lowerIsBetter?: boolean;
  /** Money and percentages; counts need none. */
  format?: (n: number) => string;
  onSelect: () => void;
  action: string;
}

export function KpiCard({ kpi }: { kpi: Kpi }) {
  const diff = kpi.value - kpi.previous;
  const pct = percentChange(kpi.value, kpi.previous);
  const good = diff === 0 ? null : diff > 0 !== Boolean(kpi.lowerIsBetter);
  const Arrow = diff === 0 ? Minus : diff > 0 ? ArrowUpRight : ArrowDownRight;
  const Icon = kpi.icon;
  return (
    <button
      type="button"
      onClick={kpi.onSelect}
      title={kpi.action}
      className="group flex min-w-0 flex-col gap-2 rounded-xl border border-line bg-card p-3.5 text-left shadow-card transition hover:-translate-y-0.5 hover:border-brand-soft hover:shadow-pop sm:p-4"
    >
      <span className="flex items-center gap-2.5">
        <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand-depth">
          <Icon size={17} />
        </span>
        <span className="min-w-0 text-[12.5px] leading-4 font-medium text-ink-body">{kpi.label}</span>
      </span>
      <span className="flex items-end justify-between gap-2">
        <span className="text-[26px] leading-8 font-semibold tracking-[-0.02em] text-ink">{kpi.format ? kpi.format(kpi.value) : kpi.value.toLocaleString("en-IN")}</span>
        <Sparkline data={kpi.trend} />
      </span>
      <span className="flex flex-wrap items-center gap-x-1.5 text-[11.5px] leading-4 text-ink-muted">
        <span className={cn("inline-flex items-center gap-0.5 font-semibold", good === null ? "text-ink-muted" : good ? "text-success" : "text-danger")}>
          <Arrow size={13} aria-hidden />
          <span className="sr-only">{diff > 0 ? "up" : diff < 0 ? "down" : "no change"}</span>
          {kpi.previous === 0 && diff !== 0 ? "New" : `${Math.abs(pct).toFixed(diff === 0 ? 0 : 1)}%`}
        </span>
        <span>
          {diff === 0 ? "no change" : `${diff > 0 ? "+" : "−"}${kpi.format ? kpi.format(Math.abs(diff)) : Math.abs(diff).toLocaleString("en-IN")}`} {kpi.compare}
        </span>
      </span>
    </button>
  );
}

export function KpiSkeleton() {
  return <Skeleton className="h-[126px] rounded-xl" />;
}
