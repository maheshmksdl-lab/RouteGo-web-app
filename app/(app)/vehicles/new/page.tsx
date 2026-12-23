import type { Metadata } from "next";
import { VehicleFormScreen } from "@/components/modules/fleet";

export const metadata: Metadata = { title: "Add Vehicle" };

export default function Page() {
  return <VehicleFormScreen />;
}
