"use client";

import { useState } from "react";
import { PackageCheck, Route, Sparkles, TriangleAlert, Truck, UserPlus, type LucideIcon } from "lucide-react";
import { Card, CardHeader, Empty, Segmented } from "@/components/shared/ui";
import { formatAgo } from "@/lib/format";
import type { ActivityKind, Operations } from "@/lib/types";
import { cn } from "@/lib/utils";

const KIND: Record<ActivityKind, { icon: LucideIcon; cls: string; label: string }> = {
  route: { icon: Route, cls: "bg-brand-tint text-brand-depth", label: "Route" },
  assignment: { icon: UserPlus, cls: "bg-[var(--info-bg)] text-[var(--info)]", label: "Assignment" },
  delivery: { icon: PackageCheck, cls: "bg-[var(--success-bg)] text-success", label: "Delivery" },
  optimization: { icon: Sparkles, cls: "bg-brand-tint text-brand-depth", label: "Optimization" },
  vehicle: { icon: Truck, cls: "bg-[var(--warning-bg)] text-warning", label: "Vehicle" },
  delay: { icon: TriangleAlert, cls: "bg-[var(--danger-bg)] text-danger", label: "Delay" },
};

type Filter = "all" | "alerts" | "deliveries";

export function RecentActivity({ ops }: { ops: Operations }) {
  const [filter, setFilter] = useState<Filter>("all");
  const rows = ops.activities.filter((a) => filter === "all" || (filter === "alerts" ? a.kind === "delay" || a.kind === "vehicle" : a.kind === "delivery"));
  return (
    <Card label="Recent activity">
      <CardHeader
        title="Recent activity"
        action={<Segmented label="Filter activity" value={filter} onChange={setFilter} options={[{ value: "all", label: "All" }, { value: "alerts", label: "Alerts" }, { value: "deliveries", label: "Deliveries" }]} />}
      />
      <ol className="max-h-[360px] overflow-y-auto border-t border-line py-1 scrollbar-thin">
        {rows.map((a) => {
          const k = KIND[a.kind];
          const Icon = k.icon;
          return (
            <li key={a.id} className="flex gap-3 px-4 py-2.5 sm:px-5">
              <span role="img" aria-label={k.label} className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-full", k.cls)}>
                <Icon size={15} aria-hidden />
              </span>
              <span className="min-w-0 text-[12.5px]">
                <span className="block font-semibold text-ink">{a.title}</span>
                <span className="block text-ink-body">{a.detail}</span>
                <span className="block text-[11.5px] text-ink-muted">{formatAgo(a.minutesAgo)}</span>
              </span>
            </li>
          );
        })}
      </ol>
      {rows.length === 0 && <Empty>No activity of this type.</Empty>}
    </Card>
  );
}
