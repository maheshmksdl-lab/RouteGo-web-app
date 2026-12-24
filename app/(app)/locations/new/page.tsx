import type { Metadata } from "next";
import { LocationFormScreen } from "@/components/modules/customers";

export const metadata: Metadata = { title: "Add location" };

export default function Page() {
  return <LocationFormScreen />;
}
