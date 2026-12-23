import type { Metadata } from "next";
import { FieldActivitiesScreen } from "@/components/modules/field";

export const metadata: Metadata = { title: "Field Activities" };

export default function Page() {
  return <FieldActivitiesScreen />;
}
