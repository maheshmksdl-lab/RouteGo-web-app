import type { Metadata } from "next";
import { DeliveryListScreen } from "@/components/modules/delivery";

export const metadata: Metadata = { title: "Delivery history" };

export default function Page() {
  return <DeliveryListScreen history />;
}
