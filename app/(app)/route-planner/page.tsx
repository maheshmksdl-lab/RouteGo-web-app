import type { Metadata } from "next";
import { Suspense } from "react";
import { PlannerScreen } from "@/components/planning/screens";

export const metadata: Metadata = { title: "Route planning" };

export default function PlannerPage() {
  return (
    <Suspense>
      <PlannerScreen />
    </Suspense>
  );
}
