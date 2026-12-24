"use client";

import { useBiz } from "@/hooks/use-biz";
import type { BizKind } from "@/lib/biz/types";
import { SalesDashboard } from "./sales-dashboard";
import { ServiceDashboard } from "./service-dashboard";

export function BizDashboard({ kind }: { kind: BizKind }) {
  const { data } = useBiz(kind);
  return kind === "sales" ? <SalesDashboard data={data} /> : <ServiceDashboard data={data} />;
}
