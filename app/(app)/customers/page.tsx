import type { Metadata } from "next";
import { CustomerListScreen } from "@/components/modules/customers";

export const metadata: Metadata = { title: "Customers" };

export default function Page() {
  return <CustomerListScreen />;
}
