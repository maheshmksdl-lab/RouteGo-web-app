import type { Metadata } from "next";
import { ProofListScreen } from "@/components/modules/delivery";

export const metadata: Metadata = { title: "Proof of Delivery" };

export default function Page() {
  return <ProofListScreen />;
}
