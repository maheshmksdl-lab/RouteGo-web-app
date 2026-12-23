import type { Metadata } from "next";
import { SettingsIndexScreen } from "@/components/modules/admin";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return <SettingsIndexScreen />;
}
