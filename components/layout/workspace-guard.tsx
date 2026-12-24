"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { primaryButton, button } from "@/components/planning/ui";
import { Card } from "@/components/shared/ui";
import { useHydrated } from "@/hooks/use-hydrated";
import { WORKSPACES, workspaceOf } from "@/lib/mock-data/workspaces";
import { DASHBOARD_ROUTE } from "@/lib/routes";
import { pathKind } from "./nav-config";
import { useShell } from "./shell-context";

/** Keeps one workspace's pages (and data) from showing inside another. */
export function WorkspaceGuard({ children }: { children: ReactNode }) {
  const kind = pathKind(usePathname());
  const { workspaceId, setWorkspaceId } = useShell();
  const hydrated = useHydrated();
  if (!kind) return children;
  if (!hydrated) return null;
  const current = workspaceOf(workspaceId);
  if (current.kind === kind) return children;
  const owner = WORKSPACES.find((w) => w.kind === kind)!;
  return (
    <Card className="mx-auto mt-10 w-[min(520px,calc(100%-24px))] p-6 text-center">
      <h1 className="text-[18px] font-semibold text-ink">This page is part of {owner.name}</h1>
      <p className="mt-1 text-[13px] text-ink-muted">You are in {current.name}, which doesn&apos;t include it.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button type="button" className={primaryButton} onClick={() => setWorkspaceId(owner.id)}>
          Switch to {owner.name}
        </button>
        <Link href={DASHBOARD_ROUTE} className={button}>
          Go to dashboard
        </Link>
      </div>
    </Card>
  );
}
