import type { Metadata } from "next";
import { DriverFormScreen } from "@/components/modules/drivers";

export const metadata: Metadata = { title: "Add driver" };

export default function Page() {
  return <DriverFormScreen />;
}
