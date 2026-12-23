import type { Metadata } from "next";
import { TerritoryDetailsScreen } from "@/components/modules/field";

export const metadata: Metadata = { title: "Territory Details" };

export default async function Page({ params }: PageProps<"/territories/[id]">) {
  const { id } = await params;
  return <TerritoryDetailsScreen id={decodeURIComponent(id)} />;
}
