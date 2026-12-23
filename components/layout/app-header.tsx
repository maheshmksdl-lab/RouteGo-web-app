"use client";

import { useState } from "react";
import { Bell, Building2, Check, ChevronDown, CircleQuestionMark, Menu, Moon, PanelLeft, RotateCcw, Search, Sun, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useHydrated } from "@/hooks/use-hydrated";
import { useOperations } from "@/hooks/use-operations";
import { useStoredState } from "@/hooks/use-stored-state";
import { useTheme } from "@/hooks/use-theme";
import { formatAgo } from "@/lib/format";
import { CURRENT_USER, WORKSPACES } from "@/lib/mock-data/workspaces";
import { cn } from "@/lib/utils";
import { LogoMark } from "./app-logo";
import { GlobalSearch } from "./global-search";
import { useShell } from "./shell-context";

const tool = "relative inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-body transition-colors hover:bg-brand-10 hover:text-ink data-[state=open]:bg-brand-10";
const NONE: string[] = [];

function WorkspaceSelect() {
  const { workspaceId, setWorkspaceId } = useShell();
  const hydrated = useHydrated();
  const current = WORKSPACES.find((w) => w.id === (hydrated ? workspaceId : "blr"))!;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`Workspace: ${current.name}, ${current.region}`} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-line px-2.5 text-left hover:bg-brand-10">
        <Building2 size={16} aria-hidden className="text-brand" />
        <span className="hidden sm:block">
          <span className="block text-[12.5px] leading-4 font-semibold text-ink">{current.name}</span>
          <span className="block text-[11px] leading-4 text-ink-muted">{current.region}</span>
        </span>
        <ChevronDown size={14} aria-hidden className="text-ink-muted" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 rounded-xl">
        <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
        {WORKSPACES.map((w) => (
          <DropdownMenuItem key={w.id} onSelect={() => setWorkspaceId(w.id)}>
            <span className="flex-1">
              <span className="block text-[13px] font-medium text-ink">{w.name}</span>
              <span className="block text-[11.5px] text-ink-muted">{w.region}</span>
            </span>
            {w.id === workspaceId && <Check aria-label="Selected" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function NotificationsMenu() {
  const { workspaceId, showOnMap } = useShell();
  const { data } = useOperations(workspaceId);
  const [seen, setSeen] = useStoredState<string[]>("evoq-routego:notifications-seen", NONE);
  const list = (data?.activities ?? []).filter((a) => a.kind === "delay" || a.kind === "vehicle" || a.kind === "assignment").map((a) => ({ ...a, key: `${workspaceId}:${a.id}` }));
  const unread = list.filter((n) => !seen.includes(n.key)).length;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={unread ? `Notifications (${unread} unread)` : "Notifications"} className={tool}>
        <Bell size={19} aria-hidden />
        {unread > 0 && (
          <span aria-hidden className="absolute top-0.5 right-0.5 min-w-4 rounded-full bg-[#c4320a] px-1 text-[10px] leading-4 font-semibold text-white">
            {unread}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(340px,calc(100vw-24px))] rounded-xl p-0">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-[14px] font-semibold text-ink">Notifications</span>
          <button type="button" disabled={!unread} onClick={() => setSeen([...seen, ...list.map((n) => n.key)])} className="rounded text-[12px] font-medium text-brand disabled:text-ink-faint">
            Mark all as read
          </button>
        </div>
        <DropdownMenuSeparator className="my-0" />
        {list.map((n) => (
          <DropdownMenuItem
            key={n.key}
            className="items-start gap-2.5 rounded-none px-4 py-2.5"
            onSelect={() => {
              if (!seen.includes(n.key)) setSeen([...seen, n.key]);
              const route = n.detail.match(/RT-[A-Z]{3}-\d+/)?.[0];
              if (route) showOnMap("route", route);
            }}
          >
            <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", seen.includes(n.key) ? "bg-transparent" : "bg-brand")} />
            <span>
              <span className="block text-[13px] font-medium text-ink">{n.title}</span>
              <span className="block text-[12px] text-ink-muted">{n.detail}</span>
              <span className="block text-[11px] text-ink-faint">{formatAgo(n.minutesAgo)}</span>
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function HelpMenu() {
  const rows = [["Search everything", "Ctrl K"], ["Focus search", "/"], ["Zoom map", "+ / −"]];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Help and support" className={cn(tool, "hidden sm:inline-flex")}>
        <CircleQuestionMark size={19} aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 rounded-xl">
        <DropdownMenuLabel>Keyboard shortcuts</DropdownMenuLabel>
        {rows.map(([label, key]) => (
          <p key={label} className="flex justify-between px-2 py-1 text-[12.5px]">
            {label} <kbd className="rounded border border-line px-1.5 font-sans text-[11px] text-ink-muted">{key}</kbd>
          </p>
        ))}
        <DropdownMenuSeparator />
        <p className="px-2 py-1.5 text-[12px] leading-4 text-ink-muted">
          Prototype: all vehicles, drivers, positions and figures are demo data. No live GPS feed is connected, and support channels are not set up yet.
        </p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AccountMenu() {
  const { theme, toggle } = useTheme();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`Account menu for ${CURRENT_USER.name}`} className="inline-flex shrink-0 items-center gap-2 rounded-lg p-0.5 hover:bg-brand-10 sm:pr-1.5">
        <span aria-hidden className="inline-flex size-8 items-center justify-center rounded-full bg-brand-tint text-[12px] font-semibold text-brand-depth">
          {CURRENT_USER.initials}
        </span>
        <span className="hidden text-left 2xl:block">
          <span className="block text-[13px] leading-4 font-semibold text-ink">{CURRENT_USER.name}</span>
          <span className="block text-[11.5px] leading-4 text-ink-muted">{CURRENT_USER.role}</span>
        </span>
        <ChevronDown size={14} aria-hidden className="hidden text-ink-muted sm:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 rounded-xl">
        <DropdownMenuLabel>
          <span className="block text-[14px] font-semibold text-ink">{CURRENT_USER.name}</span>
          <span className="block text-[12px] font-normal text-ink-muted">{CURRENT_USER.role} · Demo account</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => toast("My profile is coming in a later phase")}>
          <UserRound aria-hidden /> My profile
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={toggle}>
          {theme === "dark" ? <Sun aria-hidden /> : <Moon aria-hidden />} {theme === "dark" ? "Light theme" : "Dark theme"}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            for (const store of [localStorage, sessionStorage]) {
              Object.keys(store).filter((k) => k.startsWith("evoq-routego:")).forEach((k) => store.removeItem(k));
            }
            location.reload();
          }}
        >
          <RotateCcw aria-hidden /> Reset demo preferences
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppHeader() {
  const { setDrawerOpen, toggleCollapsed, collapsed } = useShell();
  const { theme, toggle } = useTheme();
  const [mobileSearch, setMobileSearch] = useState(false);

  return (
    <header className="fixed top-0 right-0 left-0 z-30 flex h-[60px] items-center gap-2 border-b border-line bg-card px-3 sm:gap-3 sm:px-5 lg:left-[var(--sidebar-w)] lg:h-[var(--header-h)] lg:px-6 lg:transition-[left] lg:duration-200 lg:group-data-[sidebar=collapsed]/shell:left-[var(--sidebar-w-collapsed)]">
      <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Open menu" className={cn(tool, "lg:hidden")}>
        <Menu size={20} aria-hidden />
      </button>
      <button type="button" onClick={toggleCollapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed} className={cn(tool, "hidden lg:inline-flex")}>
        <PanelLeft size={19} aria-hidden />
      </button>
      <LogoMark className="size-8 lg:hidden" />
      <span className="hidden text-[15px] font-semibold text-ink xl:block">Dashboard</span>

      <GlobalSearch className="mx-auto hidden w-full max-w-[440px] flex-1 md:block" />
      <div className="flex-1 md:hidden" />

      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        <button type="button" onClick={() => setMobileSearch(true)} aria-label="Search" className={cn(tool, "md:hidden")}>
          <Search size={19} aria-hidden />
        </button>
        <WorkspaceSelect />
        <button type="button" onClick={toggle} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} className={cn(tool, "hidden sm:inline-flex")}>
          {theme === "dark" ? <Sun size={19} aria-hidden /> : <Moon size={19} aria-hidden />}
        </button>
        <NotificationsMenu />
        <HelpMenu />
        <AccountMenu />
      </div>

      {mobileSearch && (
        <div className="absolute inset-0 flex items-center gap-2 bg-card px-3 md:hidden">
          <GlobalSearch autoFocus onDone={() => setMobileSearch(false)} className="flex-1" />
          <button type="button" onClick={() => setMobileSearch(false)} aria-label="Close search" className={tool}>
            <X size={18} aria-hidden />
          </button>
        </div>
      )}
    </header>
  );
}
