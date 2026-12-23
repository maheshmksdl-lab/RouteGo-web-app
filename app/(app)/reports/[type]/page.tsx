import type { Metadata } from "next";
import { ReportScreen } from "@/components/modules/reports";

export const metadata: Metadata = { title: "Report" };

export default async function Page({ params }: PageProps<"/reports/[type]">) {
  const { type } = await params;
  return <ReportScreen id={type} />;
}
