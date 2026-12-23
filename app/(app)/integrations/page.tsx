import type { Metadata } from "next";
import { IntegrationsScreen } from "@/components/modules/admin";

export const metadata: Metadata = { title: "Integrations" };

export default function Page() {
  return <IntegrationsScreen />;
}
