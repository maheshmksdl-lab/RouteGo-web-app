import type { Metadata } from "next";
import { DeliveryFormScreen } from "@/components/modules/delivery";

export const metadata: Metadata = { title: "Edit Delivery" };

export default async function Page({ params }: PageProps<"/deliveries/[id]/edit">) {
  const { id } = await params;
  return <DeliveryFormScreen id={decodeURIComponent(id)} />;
}
