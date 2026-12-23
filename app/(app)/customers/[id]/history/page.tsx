import type { Metadata } from "next";
import { CustomerHistoryScreen } from "@/components/modules/customers";

export const metadata: Metadata = { title: "Customer Activity" };

export default async function Page({ params }: PageProps<"/customers/[id]/history">) {
  const { id } = await params;
  return <CustomerHistoryScreen id={decodeURIComponent(id)} />;
}
