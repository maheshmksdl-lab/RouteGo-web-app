import type { Metadata } from "next";
import { Suspense } from "react";
import { MapScreen } from "@/components/planning/screens";

export const metadata: Metadata = { title: "Map view" };

export default function MapPage() {
  return (
    <Suspense>
      <MapScreen />
    </Suspense>
  );
}
