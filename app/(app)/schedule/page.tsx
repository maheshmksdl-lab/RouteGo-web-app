import type { Metadata } from "next";
import { ScheduleScreen } from "@/components/planning/screens";

export const metadata: Metadata = { title: "Route Schedule" };

export default function SchedulePage() {
  return <ScheduleScreen />;
}
