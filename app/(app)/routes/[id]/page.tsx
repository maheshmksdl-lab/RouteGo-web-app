import type { Metadata } from "next";
import { DetailsScreen } from "@/components/planning/screens";

export const metadata: Metadata = { title: "Route Details" };

export default async function RouteDetailsPage({ params }: PageProps<"/routes/[id]">) {
  const { id } = await params;
  return <DetailsScreen id={decodeURIComponent(id)} />;
}
