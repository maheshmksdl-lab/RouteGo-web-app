import type { Metadata } from "next";
import { LocationListScreen } from "@/components/modules/customers";

export const metadata: Metadata = { title: "Locations" };

export default function Page() {
  return <LocationListScreen />;
}
