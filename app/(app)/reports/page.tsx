import type { Metadata } from "next";
import { ReportIndexScreen } from "@/components/modules/reports";

export const metadata: Metadata = { title: "Reports" };

export default function Page() {
  return <ReportIndexScreen />;
}
