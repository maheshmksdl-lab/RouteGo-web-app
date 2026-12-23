import type { Metadata } from "next";
import { DriverListScreen } from "@/components/modules/drivers";

export const metadata: Metadata = { title: "Drivers" };

export default function Page() {
  return <DriverListScreen />;
}
