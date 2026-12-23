import type { Metadata } from "next";
import { VisitListScreen } from "@/components/modules/field";

export const metadata: Metadata = { title: "Visit History" };

export default function Page() {
  return <VisitListScreen history />;
}
