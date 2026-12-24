import type { Metadata } from "next";
import { DeliveryDetailsScreen } from "@/components/modules/delivery";

export const metadata: Metadata = { title: "Delivery details" };

export default async function Page({ params }: PageProps<"/deliveries/[id]">) {
  const { id } = await params;
  return <DeliveryDetailsScreen id={decodeURIComponent(id)} />;
}
