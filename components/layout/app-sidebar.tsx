"use client";

import type { ReactElement } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronsLeft, ChevronsRight, X } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useStoredState } from "@/hooks/use-stored-state";
import { cn } from "@/lib/utils";
import { AppLogo } from "./app-logo";
import { NAV_GROUPS, type NavItem } from "./nav-config";
import { useShell } from "./shell-context";

const NONE: string[] = [];

function SideTip({ show, label, children }: { show: boolean; label: string; children: ReactElement }) {
  if (!show) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

function NavRow({ item, collapsed, onNavigate }: { item: NavItem; collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = item.ready && (pathname === item.href || pathname.startsWith(`${item.href}/`));
  const Icon = item.icon;
  const cls = cn(
    "group relative flex items-center rounded-lg text-[13.5px] leading-5 transition-colors focus-visible:-outline-offset-2",
    collapsed ? "mx-auto size-9 justify-center" : "h-[34px] w-full gap-3 px-3",
    active
      ? cn("bg-brand-10 font-semibold text-ink", !collapsed && "before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-r-full before:bg-signal")
      : "text-ink-body hover:bg-brand-10 hover:text-ink",
  );
  const body = (
    <>
      <Icon size={18} aria-hidden className={cn("shrink-0", active ? "text-brand" : "text-ink-muted group-hover:text-ink")} />
      <span className={collapsed ? "sr-only" : "truncate"}>{item.label}</span>
      {!item.ready && !collapsed && <span className="ml-auto shrink-0 rounded bg-muted px-1 text-[10px] leading-4 font-medium text-ink-muted">Soon</span>}
    </>
  );

  return (
    <SideTip show={collapsed} label={item.ready ? item.label : `${item.label} (soon)`}>
      {item.ready ? (
        <Link href={item.href} onClick={onNavigate} aria-current={active ? "page" : undefined} className={cls}>
          {body}
        </Link>
      ) : (
        <button type="button" className={cls} onClick={() => toast(`${item.label} is coming in a later phase`, { description: item.summary })}>
          {body}
        </button>
      )}
    </SideTip>
  );
}

function Nav({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const [closed, setClosed] = useStoredState<string[]>("evoq-routego:nav-closed", NONE);
  return (
    <nav aria-label="Main navigation" className={cn("flex-1 overflow-x-hidden overflow-y-auto pb-3 scrollbar-thin", collapsed ? "px-2" : "px-3")}>
      {NAV_GROUPS.map((group, i) => {
        // The icon rail has no headings, so every group shows there.
        const open = collapsed || !closed.includes(group.label);
        return (
          <div key={group.label} className={cn(i > 0 && (collapsed ? "mt-2 border-t border-line-soft pt-2" : "mt-3"))}>
            {!collapsed && (
              <h2>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setClosed(open ? [...closed, group.label] : closed.filter((g) => g !== group.label))}
                  className="mb-1 flex w-full items-center justify-between rounded-md px-3 py-1 text-[11px] font-semibold tracking-[0.06em] text-brand uppercase hover:bg-brand-10"
                >
                  {group.label}
                  <ChevronDown size={13} aria-hidden className={cn("transition-transform", !open && "-rotate-90")} />
                </button>
              </h2>
            )}
            {open && (
              <ul className="space-y-0.5" aria-label={group.label}>
                {group.items.map((item) => (
                  <li key={item.href}>
                    <NavRow item={item} collapsed={collapsed} onNavigate={onNavigate} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );
}

/** Desktop: fixed rail that collapses to icons. Phones / tablets: overlay drawer. */
export function AppSidebar() {
  const { collapsed, toggleCollapsed, drawerOpen, setDrawerOpen } = useShell();
  const close = () => setDrawerOpen(false);

  return (
    <>
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line bg-sidebar transition-[width] duration-200 select-none lg:flex",
          collapsed ? "w-[var(--sidebar-w-collapsed)]" : "w-[var(--sidebar-w)]",
        )}
      >
        <div className={cn("flex h-[var(--header-h)] shrink-0 items-center", collapsed ? "justify-center" : "px-5")}>
          <AppLogo compact={collapsed} />
        </div>
        <Nav collapsed={collapsed} />
        <div className={cn("shrink-0 border-t border-line-soft py-2.5", collapsed ? "px-2" : "px-3")}>
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn("flex items-center rounded-lg text-[13.5px] text-ink-body hover:bg-brand-10 hover:text-ink", collapsed ? "mx-auto size-9 justify-center" : "h-[34px] w-full gap-3 px-3")}
          >
            {collapsed ? <ChevronsRight size={16} aria-hidden /> : <ChevronsLeft size={16} aria-hidden />}
            {!collapsed && "Collapse"}
          </button>
        </div>
      </aside>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" showCloseButton={false} className="w-[min(280px,85vw)] gap-0 border-none bg-sidebar p-0 lg:hidden">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">EVOQ RouteGo modules</SheetDescription>
          <div className="flex h-[60px] shrink-0 items-center justify-between px-5">
            <AppLogo />
            <button type="button" onClick={close} aria-label="Close menu" className="flex size-9 items-center justify-center rounded-lg text-ink hover:bg-brand-10">
              <X size={18} aria-hidden />
            </button>
          </div>
          <Nav collapsed={false} onNavigate={close} />
        </SheetContent>
      </Sheet>
    </>
  );
}
