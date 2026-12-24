import {
  Activity, Bell, Building2, CalendarDays, ChartColumn, ClipboardCheck, FileText, Gauge, History, LayoutDashboard, LayoutTemplate, ListTodo, Map as MapIcon,
  MapPin, MapPinCheck, Package, PackageSearch, Plug, Route, Settings, Shapes, Sparkles, Truck, TriangleAlert, UserCheck, UserRound, Waypoints, Wrench, type LucideIcon,
} from "lucide-react";
import { BookOpen, CalendarCheck, CircleDollarSign, CircleQuestionMark, Clock, Contact, Handshake, Inbox, Lightbulb, MessageSquareText, PhoneCall, Receipt, Bot, Zap, ClipboardList } from "lucide-react";
import type { WorkspaceKind } from "@/lib/mock-data/workspaces";
import { DASHBOARD_ROUTE } from "@/lib/routes";

/** One entry per module page; detail and form pages sit under their entry's path. */
export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  { label: "Overview", items: [{ label: "Dashboard", href: DASHBOARD_ROUTE, icon: LayoutDashboard }] },
  {
    label: "Planning & operations",
    items: [
      { label: "Route planning", href: "/route-planner", icon: Route },
      { label: "Route optimization", href: "/route-optimization", icon: Sparkles },
      { label: "Route schedule", href: "/schedule", icon: CalendarDays },
      { label: "Map view", href: "/map-view", icon: MapIcon },
      { label: "Trip management", href: "/trips", icon: History },
      { label: "Route templates", href: "/route-templates", icon: LayoutTemplate },
    ],
  },
  {
    label: "Fleet & drivers",
    items: [
      { label: "Fleet dashboard", href: "/fleet", icon: Gauge },
      { label: "Vehicles", href: "/vehicles", icon: Truck },
      { label: "Maintenance", href: "/vehicles/maintenance", icon: Wrench },
      { label: "Documents", href: "/vehicles/documents", icon: FileText },
      { label: "Drivers", href: "/drivers", icon: UserRound },
      { label: "Driver performance", href: "/drivers/performance", icon: ChartColumn },
      { label: "Availability", href: "/drivers/availability", icon: UserCheck },
    ],
  },
  {
    label: "Customers & field",
    items: [
      { label: "Customers", href: "/customers", icon: Building2 },
      { label: "Locations", href: "/locations", icon: MapPin },
      { label: "Territories", href: "/territories", icon: Shapes },
      { label: "Field visits", href: "/visits", icon: MapPinCheck },
      { label: "Field activities", href: "/field-activities", icon: Activity },
      { label: "Tasks", href: "/tasks", icon: ListTodo },
    ],
  },
  {
    label: "Delivery & dispatch",
    items: [
      { label: "Delivery dashboard", href: "/delivery-dashboard", icon: PackageSearch },
      { label: "Deliveries", href: "/deliveries", icon: Package },
      { label: "Dispatch", href: "/dispatch", icon: Waypoints },
      { label: "Proof of delivery", href: "/proof-of-delivery", icon: ClipboardCheck },
      { label: "Exceptions", href: "/delivery-exceptions", icon: TriangleAlert },
    ],
  },
  { label: "Insights", items: [{ label: "Reports", href: "/reports", icon: ChartColumn }] },
  {
    label: "Administration",
    items: [
      { label: "Notifications", href: "/notifications", icon: Bell },
      { label: "Integrations", href: "/integrations", icon: Plug },
      { label: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

const item = (label: string, href: string, icon: LucideIcon): NavItem => ({ label, href, icon });

/** Field Sales: EVOQ CRM's own modules, plus the field tools it lacks (map, visits, follow-ups, territories). */
const SALES_NAV: NavGroup[] = [
  { label: "Overview", items: [item("Dashboard", DASHBOARD_ROUTE, LayoutDashboard)] },
  { label: "CRM", items: [item("Leads", "/sales/leads", Zap), item("Deals", "/sales/deals", Handshake), item("Contacts", "/sales/contacts", Contact), item("Accounts", "/sales/accounts", Building2), item("Tasks", "/sales/tasks", ListTodo), item("Customer Comms", "/sales/comms", MessageSquareText)] },
  { label: "Field operations", items: [item("Sales map", "/sales/map", MapIcon), item("Field visits", "/sales/visits", MapPinCheck), item("Follow-ups", "/sales/followups", PhoneCall), item("Territories", "/sales/territories", Shapes)] },
  { label: "Insights", items: [item("Reports", "/sales/reports", ChartColumn)] },
  { label: "Administration", items: [item("Notifications", "/sales/notifications", Bell), item("Integrations", "/sales/integrations", Plug), item("Settings", "/sales/settings", Settings)] },
];

/** Field Service: EVOQ ServiceOps' menu, group for group. */
const SERVICE_NAV: NavGroup[] = [
  { label: "Overview", items: [item("Home", DASHBOARD_ROUTE, LayoutDashboard)] },
  { label: "Work", items: [item("Requests", "/service/requests", Inbox), item("Work Orders", "/service/work-orders", ClipboardList), item("Dispatch", "/service/dispatch", Truck), item("Jobs", "/service/jobs", Wrench)] },
  { label: "AI", items: [item("AI hub", "/service/ai-hub", Bot)] },
  { label: "Records", items: [item("Customers", "/service/customers", Building2), item("Partners", "/service/partners", Handshake), item("Assets", "/service/assets", Package), item("Inventory", "/service/inventory", PackageSearch), item("Catalog", "/service/catalog", BookOpen), item("Plans", "/service/plans", CalendarCheck)] },
  { label: "Business", items: [item("Billing", "/service/billing", Receipt), item("Insights", "/service/insights", Lightbulb), item("Timesheets", "/service/timesheets", Clock), item("Reports", "/service/reports", ChartColumn), item("Profitability", "/service/profitability", CircleDollarSign)] },
  { label: "Help & settings", items: [item("Help", "/service/help", CircleQuestionMark), item("Settings", "/service/settings", Settings)] },
];

export const navFor = (kind: WorkspaceKind) => ({ logistics: NAV_GROUPS, sales: SALES_NAV, service: SERVICE_NAV })[kind];

/** Which workspace kind a page belongs to; null for pages every workspace has. */
export const pathKind = (pathname: string): WorkspaceKind | null =>
  pathname === DASHBOARD_ROUTE ? null : pathname.startsWith("/sales/") ? "sales" : pathname.startsWith("/service/") ? "service" : "logistics";

/** The menu entry a path belongs to: the longest matching href. */
export function activeNav(pathname: string, kind: WorkspaceKind = pathKind(pathname) ?? "logistics") {
  const path = pathname.startsWith("/routes/") ? "/route-planner" : pathname;
  return navFor(kind).flatMap((g) => g.items.map((item) => ({ group: g.label, item })))
    .filter(({ item }) => path === item.href || path.startsWith(`${item.href}/`))
    .sort((a, b) => b.item.href.length - a.item.href.length)[0];
}

const LEAF: Record<string, string> = { new: "New", edit: "Edit", history: "History", calendar: "Calendar", proof: "Proof" };

/** Header breadcrumb: group, module, then what kind of sub-page. */
export function crumbs(pathname: string, kind?: WorkspaceKind) {
  const match = activeNav(pathname, pathKind(pathname) ?? kind);
  if (!match) return [{ label: "RouteGo" }];
  const rest: string[] = pathname.startsWith("/routes/") ? ["Route details"] : pathname.slice(match.item.href.length).split("/").filter(Boolean).map((s) => LEAF[s] ?? "Details");
  // Report and settings sub-pages are named after their section.
  if (["/reports", "/settings"].includes(match.item.href) && rest.length && !pathname.startsWith("/sales/") && !pathname.startsWith("/service/")) rest[0] = pathname.split("/")[2].replace(/^./, (c) => c.toUpperCase());
  return [{ label: match.group }, { label: match.item.label, href: rest.length ? match.item.href : undefined }, ...rest.map((label) => ({ label }))];
}
