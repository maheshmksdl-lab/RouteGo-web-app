import type { Metadata } from "next";
import { SettingsSectionScreen } from "@/components/modules/admin";

export const metadata: Metadata = { title: "Settings" };

export default async function Page({ params }: PageProps<"/settings/[section]">) {
  const { section } = await params;
  return <SettingsSectionScreen id={section} />;
}
