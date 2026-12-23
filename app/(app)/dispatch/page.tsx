import type { Metadata } from "next";
import { DispatchScreen } from "@/components/modules/dispatch";

export const metadata: Metadata = { title: "Dispatch" };

export default function Page() {
  return <DispatchScreen />;
}
