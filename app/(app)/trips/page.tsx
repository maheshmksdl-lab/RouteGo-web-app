import type { Metadata } from "next";
import { TripsScreen } from "@/components/planning/screens";

export const metadata: Metadata = { title: "Trip management" };

export default function TripsPage() {
  return <TripsScreen />;
}
