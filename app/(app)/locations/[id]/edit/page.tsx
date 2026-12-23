import type { Metadata } from "next";
import { LocationFormScreen } from "@/components/modules/customers";

export const metadata: Metadata = { title: "Edit Location" };

export default async function Page({ params }: PageProps<"/locations/[id]/edit">) {
  const { id } = await params;
  return <LocationFormScreen id={decodeURIComponent(id)} />;
}
