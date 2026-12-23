import type { Metadata } from "next";
import { DeliveryDashboardScreen } from "@/components/modules/delivery";

export const metadata: Metadata = { title: "Delivery Dashboard" };

export default function Page() {
  return <DeliveryDashboardScreen />;
}
