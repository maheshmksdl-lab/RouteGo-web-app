import type { Metadata } from "next";
import { Suspense } from "react";
import { OptimizeScreen } from "@/components/planning/screens";

export const metadata: Metadata = { title: "Route optimization" };

export default function OptimizePage() {
  return (
    <Suspense>
      <OptimizeScreen />
    </Suspense>
  );
}
