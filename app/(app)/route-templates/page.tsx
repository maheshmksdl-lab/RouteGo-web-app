import type { Metadata } from "next";
import { TemplatesScreen } from "@/components/planning/screens";

export const metadata: Metadata = { title: "Route Templates" };

export default function TemplatesPage() {
  return <TemplatesScreen />;
}
