import type { Metadata } from "next";
import { NotificationsScreen } from "@/components/modules/admin";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return <NotificationsScreen />;
}
