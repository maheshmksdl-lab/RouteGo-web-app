"use client";

import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useBiz } from "@/hooks/use-biz";
import { useHydrated } from "@/hooks/use-hydrated";
import { useStoredState } from "@/hooks/use-stored-state";
import { bizNotices } from "@/lib/biz/notices";
import type { BizKind } from "@/lib/biz/types";
import { cn } from "@/lib/utils";

const NONE: string[] = [];

export function useNotices(kind: BizKind) {
  const { data } = useBiz(kind);
  const [read, setRead] = useStoredState<string[]>(`evoq-routego:biz-read:${kind}`, NONE);
  const list = useHydrated() ? bizNotices(kind, data).map((n) => ({ ...n, read: read.includes(n.id) })) : [];
  return { list, unread: list.filter((n) => !n.read), mark: (ids: string[]) => setRead([...new Set([...read, ...ids])]) };
}

export function BizNotifications({ kind }: { kind: BizKind }) {
  const { list, unread, mark } = useNotices(kind);
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={unread.length ? `Notifications (${unread.length} unread)` : "Notifications"} className="relative inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-body hover:bg-brand-10 hover:text-ink">
        <Bell size={19} aria-hidden />
        {unread.length > 0 && (
          <span aria-hidden className="absolute top-0.5 right-0.5 min-w-4 rounded-full bg-[#991b1b] px-1 text-[10px] leading-4 font-semibold text-white">
            {unread.length > 99 ? "99+" : unread.length}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(340px,calc(100vw-24px))] rounded-xl p-0">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-[14px] font-semibold text-ink">Notifications</span>
          <button type="button" disabled={!unread.length} onClick={() => mark(unread.map((n) => n.id))} className="rounded text-[12px] font-medium text-brand-depth disabled:text-ink-faint">
            Mark all as read
          </button>
        </div>
        <DropdownMenuSeparator className="my-0" />
        {list.slice(0, 6).map((n) => (
          <DropdownMenuItem
            key={n.id}
            className="items-start gap-2.5 rounded-none px-4 py-2.5"
            onSelect={() => {
              mark([n.id]);
              router.push(n.href);
            }}
          >
            <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-brand")} />
            <span className="min-w-0">
              <span className="block text-[13px] font-medium text-ink">{n.title}</span>
              <span className="block truncate text-[12px] text-ink-muted">{n.detail}</span>
            </span>
          </DropdownMenuItem>
        ))}
        {!list.length && <p className="px-4 py-3 text-[12.5px] text-ink-muted">Nothing to show.</p>}
        <DropdownMenuSeparator className="my-0" />
        <DropdownMenuItem className="justify-center rounded-none py-2.5 text-[12.5px] font-semibold text-brand-depth" onSelect={() => router.push(kind === "sales" ? "/sales/notifications" : "/service/dispatch")}>
          {kind === "sales" ? "View all notifications" : "Open Dispatch"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
