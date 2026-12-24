import type { Metadata } from "next";
import { TerritoryFormScreen } from "@/components/modules/field";

export const metadata: Metadata = { title: "Edit territory" };

export default async function Page({ params }: PageProps<"/territories/[id]/edit">) {
  const { id } = await params;
  return <TerritoryFormScreen id={decodeURIComponent(id)} />;
}
