import type { Metadata } from "next";
import { TerritoryFormScreen } from "@/components/modules/field";

export const metadata: Metadata = { title: "Create territory" };

export default function Page() {
  return <TerritoryFormScreen />;
}
