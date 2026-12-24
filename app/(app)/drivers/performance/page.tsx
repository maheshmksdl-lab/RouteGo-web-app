import type { Metadata } from "next";
import { DriverPerformanceScreen } from "@/components/modules/drivers";

export const metadata: Metadata = { title: "Driver performance" };

export default function Page() {
  return <DriverPerformanceScreen />;
}
