import type { Metadata } from "next";
import { CustomerFormScreen } from "@/components/modules/customers";

export const metadata: Metadata = { title: "Add Customer" };

export default function Page() {
  return <CustomerFormScreen />;
}
