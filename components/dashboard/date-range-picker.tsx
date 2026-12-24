"use client";

import { useState, type FormEvent } from "react";
import { CalendarDays, Check, ChevronDown } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useShell } from "@/components/layout/shell-context";
import { MAX_DAYS_BACK, RANGE_LABELS, resolveRange, type RangePreset } from "@/lib/date-range";
import { daysAgo, isoDate } from "@/lib/format";

export function DateRangePicker() {
  const { range, setRange } = useShell();
  const [open, setOpen] = useState(false);
  const min = isoDate(daysAgo(MAX_DAYS_BACK));
  const max = isoDate(new Date());

  const apply = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setRange({ preset: "custom", from: String(form.get("from")), to: String(form.get("to")) });
    setOpen(false);
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-card px-3 text-[13px] font-medium text-ink hover:bg-brand-10">
        <CalendarDays size={16} aria-hidden className="text-brand-depth" />
        <span className="sr-only">Date range:</span>
        {resolveRange(range).label}
        <ChevronDown size={14} aria-hidden className="text-ink-muted" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 rounded-xl">
        {(Object.keys(RANGE_LABELS) as Exclude<RangePreset, "custom">[]).map((p) => (
          <DropdownMenuItem key={p} onSelect={() => setRange({ preset: p })}>
            <span className="flex-1">{RANGE_LABELS[p]}</span>
            {range.preset === p && <Check aria-label="Selected" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        {/* Keys stay inside the form, so the menu's type-ahead doesn't take focus. */}
        <form onSubmit={apply} onKeyDown={(e) => e.key !== "Escape" && e.stopPropagation()} className="space-y-2 px-2 py-1.5">
          <p className="text-[12px] font-semibold text-ink">Custom range</p>
          {(["from", "to"] as const).map((name) => (
            <label key={name} className="flex items-center justify-between gap-2 text-[12px] text-ink-muted capitalize">
              {name}
              <input type="date" name={name} required min={min} max={max} defaultValue={range[name] ?? max} className="h-8 rounded-md border border-line bg-card px-2 text-[12px] text-ink" />
            </label>
          ))}
          <button type="submit" className="w-full rounded-md bg-brand py-1.5 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-press">
            Apply
          </button>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
