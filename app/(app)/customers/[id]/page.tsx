import type { Metadata } from "next";
import { CustomerDetailsScreen } from "@/components/modules/customers";

export const metadata: Metadata = { title: "Customer Details" };

export default async function Page({ params }: PageProps<"/customers/[id]">) {
  const { id } = await params;
  return <CustomerDetailsScreen id={decodeURIComponent(id)} />;
}
