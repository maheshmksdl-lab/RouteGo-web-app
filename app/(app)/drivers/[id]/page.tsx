import type { Metadata } from "next";
import { DriverProfileScreen } from "@/components/modules/drivers";

export const metadata: Metadata = { title: "Driver profile" };

export default async function Page({ params }: PageProps<"/drivers/[id]">) {
  const { id } = await params;
  return <DriverProfileScreen id={decodeURIComponent(id)} />;
}
