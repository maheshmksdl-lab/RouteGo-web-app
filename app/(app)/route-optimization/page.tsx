import type { Metadata } from "next";
import { Suspense } from "react";
import { OptimizeScreen } from "@/components/planning/screens";

export const metadata: Metadata = { title: "Route Optimization" };

export default function OptimizePage() {
  return (
    <Suspense>
      <OptimizeScreen />
    </Suspense>
  );
}
