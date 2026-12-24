import type { Metadata } from "next";
import { DriverAvailabilityScreen } from "@/components/modules/drivers";

export const metadata: Metadata = { title: "Driver availability" };

export default function Page() {
  return <DriverAvailabilityScreen />;
}
