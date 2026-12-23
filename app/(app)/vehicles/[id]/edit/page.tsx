import type { Metadata } from "next";
import { VehicleFormScreen } from "@/components/modules/fleet";

export const metadata: Metadata = { title: "Edit Vehicle" };

export default async function Page({ params }: PageProps<"/vehicles/[id]/edit">) {
  const { id } = await params;
  return <VehicleFormScreen id={decodeURIComponent(id)} />;
}
