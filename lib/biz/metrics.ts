import { daysAgo, shortDate } from "@/lib/format";
import type { ResolvedRange } from "@/lib/date-range";

/** Value now, the same span before it, and the last seven days, from a function of the window (day offsets). */
export function periodKpi(range: ResolvedRange, flow: (from: number, to: number) => number) {
  const from = -range.start;
  const to = -range.end;
  return { value: flow(from, to), previous: flow(from - range.length, to - range.length), trend: Array.from({ length: 7 }, (_, i) => flow(i - 6, i - 6)), compare: range.compare };
}

/** A count held at a point in time, compared with yesterday. */
export const stockKpi = (at: (day: number) => number) => ({ value: at(0), previous: at(-1), trend: Array.from({ length: 7 }, (_, i) => at(i - 6)), compare: "vs yesterday" });

/** A count with no history in the demo data: shown without a change. */
export const nowKpi = (n: number) => ({ value: n, previous: n, trend: [], compare: "right now" });

export const within = (v: string | number, from: number, to: number) => Number(v) >= from && Number(v) <= to;

/** Chart buckets covering the range: days up to two weeks, then weeks. A single day shows the last seven. */
export function buckets(range: ResolvedRange) {
  const to = -range.end;
  const length = range.length === 1 ? 7 : range.length;
  const size = length > 14 ? 7 : 1;
  return Array.from({ length: Math.ceil(length / size) }, (_, i) => {
    const end = to - (Math.ceil(length / size) - 1 - i) * size;
    const start = Math.max(end - size + 1, to - length + 1);
    return { from: start, to: end, label: shortDate(daysAgo(-start)) };
  });
}
