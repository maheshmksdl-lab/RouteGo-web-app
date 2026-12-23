import type { Metadata } from "next";
import { ProofFormScreen } from "@/components/modules/delivery";

export const metadata: Metadata = { title: "Proof of Delivery" };

export default async function Page({ params }: PageProps<"/deliveries/[id]/proof">) {
  const { id } = await params;
  return <ProofFormScreen id={decodeURIComponent(id)} />;
}
