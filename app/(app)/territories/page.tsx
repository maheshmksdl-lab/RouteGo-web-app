import type { Metadata } from "next";
import { TerritoryListScreen } from "@/components/modules/field";

export const metadata: Metadata = { title: "Territories" };

export default function Page() {
  return <TerritoryListScreen />;
}
