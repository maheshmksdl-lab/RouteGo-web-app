import type { Metadata } from "next";
import { FleetDashboardScreen } from "@/components/modules/fleet";

export const metadata: Metadata = { title: "Fleet dashboard" };

export default function Page() {
  return <FleetDashboardScreen />;
}
