import type { Metadata } from "next";
import { Suspense } from "react";
import { VisitFormScreen } from "@/components/modules/field";

export const metadata: Metadata = { title: "Schedule Visit" };

export default function Page() {
  return <Suspense><VisitFormScreen /></Suspense>;
}
