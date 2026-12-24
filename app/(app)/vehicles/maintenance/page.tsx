import type { Metadata } from "next";
import { MaintenanceScreen } from "@/components/modules/fleet";

export const metadata: Metadata = { title: "Vehicle maintenance" };

export default function Page() {
  return <MaintenanceScreen />;
}
