import type { Metadata } from "next";
import { FieldActivitiesScreen } from "@/components/modules/field";

export const metadata: Metadata = { title: "Field activities" };

export default function Page() {
  return <FieldActivitiesScreen />;
}
