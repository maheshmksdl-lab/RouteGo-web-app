import type { Metadata } from "next";
import { DeliveryListScreen } from "@/components/modules/delivery";

export const metadata: Metadata = { title: "Deliveries" };

export default function Page() {
  return <DeliveryListScreen />;
}
