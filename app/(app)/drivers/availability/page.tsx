import type { Metadata } from "next";
import { DriverAvailabilityScreen } from "@/components/modules/drivers";

export const metadata: Metadata = { title: "Driver Availability" };

export default function Page() {
  return <DriverAvailabilityScreen />;
}
