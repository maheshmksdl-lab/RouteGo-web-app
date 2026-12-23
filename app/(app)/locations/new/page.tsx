import type { Metadata } from "next";
import { LocationFormScreen } from "@/components/modules/customers";

export const metadata: Metadata = { title: "Add Location" };

export default function Page() {
  return <LocationFormScreen />;
}
