import type { Metadata } from "next";
import { DocumentsScreen } from "@/components/modules/fleet";

export const metadata: Metadata = { title: "Documents" };

export default function Page() {
  return <DocumentsScreen />;
}
