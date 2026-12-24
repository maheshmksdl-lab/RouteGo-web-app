import type { Metadata } from "next";
import { VehicleDetailsScreen } from "@/components/modules/fleet";

export const metadata: Metadata = { title: "Vehicle details" };

export default async function Page({ params }: PageProps<"/vehicles/[id]">) {
  const { id } = await params;
  return <VehicleDetailsScreen id={decodeURIComponent(id)} />;
}
