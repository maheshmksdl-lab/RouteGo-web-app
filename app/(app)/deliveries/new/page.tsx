import type { Metadata } from "next";
import { DeliveryFormScreen } from "@/components/modules/delivery";

export const metadata: Metadata = { title: "Create Delivery" };

export default function Page() {
  return <DeliveryFormScreen />;
}
