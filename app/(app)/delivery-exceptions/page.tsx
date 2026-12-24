import type { Metadata } from "next";
import { ExceptionsScreen } from "@/components/modules/delivery";

export const metadata: Metadata = { title: "Delivery exceptions" };

export default function Page() {
  return <ExceptionsScreen />;
}
