import type { Metadata } from "next";
import { DeliveryDashboardScreen } from "@/components/modules/delivery";

export const metadata: Metadata = { title: "Delivery dashboard" };

export default function Page() {
  return <DeliveryDashboardScreen />;
}
