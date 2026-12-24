/** Mock API. This is the file to replace when a backend exists. */
import { buildOperations } from "@/lib/mock-data/operations";
import type { LogisticsId } from "@/lib/mock-data/workspaces";
import type { Operations } from "@/lib/types";

export async function fetchOperations(workspaceId: LogisticsId): Promise<Operations> {
  await new Promise((resolve) => setTimeout(resolve, 250));
  return buildOperations(workspaceId, new Date().getDay());
}
