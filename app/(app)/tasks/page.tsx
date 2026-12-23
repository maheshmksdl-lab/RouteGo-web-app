import type { Metadata } from "next";
import { TaskListScreen } from "@/components/modules/field";

export const metadata: Metadata = { title: "Tasks" };

export default function Page() {
  return <TaskListScreen />;
}
