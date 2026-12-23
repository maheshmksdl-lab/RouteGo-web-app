import type { Metadata } from "next";
import { DeliveryListScreen } from "@/components/modules/delivery";

export const metadata: Metadata = { title: "Delivery History" };

export default function Page() {
  return <DeliveryListScreen history />;
}
