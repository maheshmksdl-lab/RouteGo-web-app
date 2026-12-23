import type { ResolvedRange } from "./date-range";
import type { DayStat } from "./types";

type Key = keyof Omit<DayStat, "offset">;

/** Days inside the range, oldest first. */
export const inRange = (history: DayStat[], r: ResolvedRange) => history.slice(r.end, r.start + 1).reverse();

/** The period of the same length just before the range. */
export const before = (history: DayStat[], r: ResolvedRange) => history.slice(r.start + 1, r.start + 1 + r.length).reverse();

export const sum = (days: DayStat[], key: Key) => days.reduce((n, d) => n + d[key], 0);
export const mean = (days: DayStat[], key: Key) => (days.length ? sum(days, key) / days.length : 0);

/** Days for a trend line: the range itself, or the last week when the range is shorter. */
export const trendDays = (history: DayStat[], r: ResolvedRange) => history.slice(r.end, r.end + Math.max(7, r.length)).reverse();

export const percentChange = (now: number, then: number) => (then ? ((now - then) / then) * 100 : now ? 100 : 0);
