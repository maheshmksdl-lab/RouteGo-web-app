import type { Metadata } from "next";
import { TripsScreen } from "@/components/planning/screens";

export const metadata: Metadata = { title: "Trip Management" };

export default function TripsPage() {
  return <TripsScreen />;
}
