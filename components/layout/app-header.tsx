"use client";

import { usePathname, useRouter } from "next/navigation";
import { crumbs } from "./nav-config";
import { DASHBOARD_ROUTE } from "@/lib/routes";
import Link from "next/link";
import { startTransition, useState } from "react";
import { logout } from "@/app/actions/auth";
import { Bell, Briefcase, Check, Wrench, Truck, ChevronDown, CircleQuestionMark, Menu, Moon, PanelLeft, LogOut, RotateCcw, Search, Sun, UserRound, X } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useHydrated } from "@/hooks/use-hydrated";
import { Confirm } from "@/components/planning/ui";
import { put, useDb } from "@/hooks/use-db";
import { noticesOf, wanted } from "@/lib/db/notifications";
import { useTheme } from "@/hooks/use-theme";
import { CURRENT_USER, WORKSPACES, workspaceOf, type WorkspaceKind } from "@/lib/mock-data/workspaces";
import { BizNotifications } from "@/components/biz/notifications";
import { BizSearch } from "@/components/biz/search";
import { cn } from "@/lib/utils";
import { LogoMark } from "./app-logo";
import { GlobalSearch } from "./global-search";
import { useShell } from "./shell-context";

const tool = "relative inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-body transition-colors hover:bg-brand-10 hover:text-ink data-[state=open]:bg-brand-10";

const KIND_ICON: Record<WorkspaceKind, typeof Truck> = { logistics: Truck, sales: Briefcase, service: Wrench };

function WorkspaceSelect() {
  const { workspaceId, setWorkspaceId } = useShell();
  const hydrated = useHydrated();
  const router = useRouter();
  const current = workspaceOf(hydrated ? workspaceId : "blr");
  const Icon = KIND_ICON[current.kind];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`Workspace: ${current.name}, ${current.region}`} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-line px-2.5 text-left hover:bg-brand-10">
        <Icon size={16} aria-hidden className="text-brand-depth" />
        <span className="hidden sm:block">
          <span className="block text-[12.5px] leading-4 font-semibold text-ink">{current.name}</span>
          <span className="block text-[11px] leading-4 text-ink-muted">{current.region}</span>
        </span>
        <ChevronDown size={14} aria-hidden className="text-ink-muted" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(320px,calc(100vw-24px))] rounded-xl">
        <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
        {WORKSPACES.map((w) => {
          const ItemIcon = KIND_ICON[w.kind];
          return (
            <DropdownMenuItem
              key={w.id}
              className="items-start gap-3 py-2"
              onSelect={() => {
                setWorkspaceId(w.id);
                router.push(DASHBOARD_ROUTE);
              }}
            >
              <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand-depth">
                <ItemIcon size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-ink">{w.name}</span>
                <span className="block text-[11.5px] leading-4 text-ink-body">{w.description}</span>
                <span className="block text-[11px] leading-4 text-ink-muted">{w.region}</span>
              </span>
              {w.id === workspaceId && <Check aria-label="Selected" className="mt-1.5" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function NotificationsMenu() {
  const db = useDb();
  const router = useRouter();
  const hydrated = useHydrated();
  const list = hydrated && db.data ? wanted(noticesOf(db.data, db.settings), db.settings) : [];
  const unread = list.filter((n) => !n.read);
  const mark = (ids: string[]) => db.commit(ids.map((id) => put("read", { id })));
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={unread.length ? `Notifications (${unread.length} unread)` : "Notifications"} className={tool}>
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
          <DropdownMenuItem key={n.id} className="items-start gap-2.5 rounded-none px-4 py-2.5" onSelect={() => { if (!n.read) mark([n.id]); router.push(n.href); }}>
            <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-brand")} />
            <span className="min-w-0">
              <span className="block text-[13px] font-medium text-ink">{n.title}</span>
              <span className="block truncate text-[12px] text-ink-muted">{n.detail}</span>
              <span className="block text-[11px] text-ink-faint">{n.category}</span>
            </span>
          </DropdownMenuItem>
        ))}
        {!list.length && <p className="px-4 py-3 text-[12.5px] text-ink-muted">Nothing to show.</p>}
        <DropdownMenuSeparator className="my-0" />
        <DropdownMenuItem className="justify-center rounded-none py-2.5 text-[12.5px] font-semibold text-brand-depth" onSelect={() => router.push("/notifications")}>
          View all notifications
        </DropdownMenuItem>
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
  const router = useRouter();
  const { workspaceId } = useShell();
  const [resetting, setResetting] = useState(false);
  const reset = () => {
    for (const store of [localStorage, sessionStorage]) {
      Object.keys(store).filter((k) => k.startsWith("evoq-routego:")).forEach((k) => store.removeItem(k));
    }
    location.reload();
  };
  return (
    <>
    <Confirm open={resetting} onClose={() => setResetting(false)} onConfirm={reset} title="Reset all demo data?" description="Every record you added or changed, in all workspaces, and your settings are deleted from this browser." action="Reset data" />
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
        <DropdownMenuItem onSelect={() => router.push(workspaceOf(workspaceId).kind === "logistics" ? "/settings/users" : `/${workspaceOf(workspaceId).kind}/settings`)}>
          <UserRound aria-hidden /> {workspaceOf(workspaceId).kind === "logistics" ? "User accounts" : "Settings"}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={toggle}>
          {theme === "dark" ? <Sun aria-hidden /> : <Moon aria-hidden />} {theme === "dark" ? "Light theme" : "Dark theme"}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setResetting(true)}>
          <RotateCcw aria-hidden /> Reset demo data
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => startTransition(() => logout())}>
          <LogOut aria-hidden /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    </>
  );
}

export function AppHeader() {
  const { setDrawerOpen, toggleCollapsed, collapsed } = useShell();
  const { theme, toggle } = useTheme();
  const [mobileSearch, setMobileSearch] = useState(false);
  const pathname = usePathname();
  const { workspaceId } = useShell();
  const hydrated = useHydrated();
  const kind = hydrated ? workspaceOf(workspaceId).kind : "logistics";
  const trail = crumbs(pathname, kind);

  return (
    <header className="fixed top-0 right-0 left-0 z-30 flex h-[60px] items-center gap-2 border-b border-line bg-card px-3 sm:gap-3 sm:px-5 lg:left-[var(--sidebar-w)] lg:h-[var(--header-h)] lg:px-6 lg:transition-[left] lg:duration-200 lg:group-data-[sidebar=collapsed]/shell:left-[var(--sidebar-w-collapsed)]">
      <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Open menu" className={cn(tool, "lg:hidden")}>
        <Menu size={20} aria-hidden />
      </button>
      <button type="button" onClick={toggleCollapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed} className={cn(tool, "hidden lg:inline-flex")}>
        <PanelLeft size={19} aria-hidden />
      </button>
      <LogoMark className="size-8 lg:hidden" />
      <nav aria-label="Breadcrumb" className="hidden min-w-0 shrink-0 xl:block">
        <ol className="flex items-center gap-1.5 text-[13px] whitespace-nowrap text-ink-muted">
          {trail.map((c, i) => (
            <li key={i} className="flex items-center gap-1.5">
              {i > 0 && <span aria-hidden>/</span>}
              {"href" in c && c.href ? <Link href={c.href} className="hover:text-ink hover:underline">{c.label}</Link> : <span aria-current={i === trail.length - 1 ? "page" : undefined} className={i === trail.length - 1 ? "font-semibold text-ink" : undefined}>{c.label}</span>}
            </li>
          ))}
        </ol>
      </nav>

      {kind === "logistics" ? <GlobalSearch className="mx-auto hidden w-full max-w-[440px] flex-1 md:block" /> : <BizSearch key={kind} kind={kind} className="mx-auto hidden w-full max-w-[440px] flex-1 md:block" />}
      <div className="flex-1 md:hidden" />

      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        <button type="button" onClick={() => setMobileSearch(true)} aria-label="Search" className={cn(tool, "md:hidden")}>
          <Search size={19} aria-hidden />
        </button>
        <WorkspaceSelect />
        <button type="button" onClick={toggle} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} className={cn(tool, "hidden sm:inline-flex")}>
          {theme === "dark" ? <Sun size={19} aria-hidden /> : <Moon size={19} aria-hidden />}
        </button>
        {kind === "logistics" ? <NotificationsMenu /> : <BizNotifications key={kind} kind={kind} />}
        <HelpMenu />
        <AccountMenu />
      </div>

      {mobileSearch && (
        <div className="absolute inset-0 flex items-center gap-2 bg-card px-3 md:hidden">
          {kind === "logistics" ? <GlobalSearch autoFocus onDone={() => setMobileSearch(false)} className="flex-1" /> : <BizSearch kind={kind} autoFocus onDone={() => setMobileSearch(false)} className="flex-1" />}
          <button type="button" onClick={() => setMobileSearch(false)} aria-label="Close search" className={tool}>
            <X size={18} aria-hidden />
          </button>
        </div>
      )}
    </header>
  );
}
