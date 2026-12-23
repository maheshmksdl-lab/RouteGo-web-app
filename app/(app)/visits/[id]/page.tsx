import type { Metadata } from "next";
import { VisitDetailsScreen } from "@/components/modules/field";

export const metadata: Metadata = { title: "Visit Details" };

export default async function Page({ params }: PageProps<"/visits/[id]">) {
  const { id } = await params;
  return <VisitDetailsScreen id={decodeURIComponent(id)} />;
}
