import type { Metadata } from "next";
import { LocationDetailsScreen } from "@/components/modules/customers";

export const metadata: Metadata = { title: "Location details" };

export default async function Page({ params }: PageProps<"/locations/[id]">) {
  const { id } = await params;
  return <LocationDetailsScreen id={decodeURIComponent(id)} />;
}
