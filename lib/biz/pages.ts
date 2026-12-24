import { MODULES } from "./modules";
import type { BizKind } from "./types";

/** Module pages that are not a plain table. */
export const EXTRA_SLUGS: Record<BizKind, string[]> = {
  sales: ["map", "reports", "notifications", "integrations", "settings"],
  service: ["dispatch", "insights", "reports", "profitability", "help", "settings"],
};

export const titleOf = (kind: BizKind, slug: string) => MODULES[kind].find((m) => m.slug === slug)?.title ?? (slug === "map" ? "Sales map" : slug.replace(/^./, (c) => c.toUpperCase()));
