import type { Metadata } from "next";
import { VisitCalendarScreen } from "@/components/modules/field";

export const metadata: Metadata = { title: "Visit Calendar" };

export default function Page() {
  return <VisitCalendarScreen />;
}
