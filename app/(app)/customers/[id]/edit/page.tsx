import type { Metadata } from "next";
import { CustomerFormScreen } from "@/components/modules/customers";

export const metadata: Metadata = { title: "Edit Customer" };

export default async function Page({ params }: PageProps<"/customers/[id]/edit">) {
  const { id } = await params;
  return <CustomerFormScreen id={decodeURIComponent(id)} />;
}
