import type { Metadata } from "next";
import { TaskDetailsScreen } from "@/components/modules/field";

export const metadata: Metadata = { title: "Task Details" };

export default async function Page({ params }: PageProps<"/tasks/[id]">) {
  const { id } = await params;
  return <TaskDetailsScreen id={decodeURIComponent(id)} />;
}
