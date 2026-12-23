import type { Metadata } from "next";
import { VehicleListScreen } from "@/components/modules/fleet";

export const metadata: Metadata = { title: "Vehicles" };

export default function Page() {
  return <VehicleListScreen />;
}
