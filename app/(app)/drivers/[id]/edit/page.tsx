import type { Metadata } from "next";
import { DriverFormScreen } from "@/components/modules/drivers";

export const metadata: Metadata = { title: "Edit driver" };

export default async function Page({ params }: PageProps<"/drivers/[id]/edit">) {
  const { id } = await params;
  return <DriverFormScreen id={decodeURIComponent(id)} />;
}
