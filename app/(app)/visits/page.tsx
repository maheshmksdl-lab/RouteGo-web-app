import type { Metadata } from "next";
import { VisitListScreen } from "@/components/modules/field";

export const metadata: Metadata = { title: "Field visits" };

export default function Page() {
  return <VisitListScreen />;
}
