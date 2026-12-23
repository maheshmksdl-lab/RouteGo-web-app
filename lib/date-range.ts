import { isoDate, shortDate, daysAgo } from "./format";

export type RangePreset = "today" | "7d" | "30d" | "90d" | "custom";

export interface DateRange {
  preset: RangePreset;
  /** yyyy-mm-dd, only for `custom`. */
  from?: string;
  to?: string;
}

export const RANGE_LABELS: Record<Exclude<RangePreset, "custom">, string> = {
  today: "Today",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
};

/** How far back a custom range may start; history holds twice this for comparisons. */
export const MAX_DAYS_BACK = 89;

const offsetOf = (iso: string) => {
  const today = new Date(`${isoDate(new Date())}T00:00:00`).getTime();
  return Math.round((today - new Date(`${iso}T00:00:00`).getTime()) / 86_400_000);
};

const clamp = (n: number) => Math.min(MAX_DAYS_BACK, Math.max(0, n));

/** The range as day offsets from today: `end` is the newer side. */
export function resolveRange(range: DateRange) {
  let start = { today: 0, "7d": 6, "30d": 29, "90d": 89, custom: 0 }[range.preset];
  let end = 0;
  if (range.preset === "custom" && range.from && range.to) {
    const a = clamp(offsetOf(range.from));
    const b = clamp(offsetOf(range.to));
    start = Math.max(a, b);
    end = Math.min(a, b);
  }
  const length = start - end + 1;
  const label =
    range.preset !== "custom" ? RANGE_LABELS[range.preset] : start === end ? shortDate(daysAgo(start)) : `${shortDate(daysAgo(start))} – ${shortDate(daysAgo(end))}`;
  const compare = length === 1 ? (end === 0 ? "vs full yesterday" : "vs day before") : `vs previous ${length} days`;
  return { start, end, length, label, compare };
}

export type ResolvedRange = ReturnType<typeof resolveRange>;
