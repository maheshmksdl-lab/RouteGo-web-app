import type { Metadata } from "next";
import { DeliveryFormScreen } from "@/components/modules/delivery";

export const metadata: Metadata = { title: "Create delivery" };

export default function Page() {
  return <DeliveryFormScreen />;
}
