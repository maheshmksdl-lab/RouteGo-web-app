"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchOperations } from "@/lib/api/operations";
import type { WorkspaceId } from "@/lib/mock-data/workspaces";

export function useOperations(workspaceId: WorkspaceId) {
  return useQuery({ queryKey: ["operations", workspaceId], queryFn: () => fetchOperations(workspaceId) });
}
