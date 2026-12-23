import type { Metadata } from "next";
import { FleetDashboardScreen } from "@/components/modules/fleet";

export const metadata: Metadata = { title: "Fleet Dashboard" };

export default function Page() {
  return <FleetDashboardScreen />;
}
