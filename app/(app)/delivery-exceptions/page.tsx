import type { Metadata } from "next";
import { ExceptionsScreen } from "@/components/modules/delivery";

export const metadata: Metadata = { title: "Delivery Exceptions" };

export default function Page() {
  return <ExceptionsScreen />;
}
