import {
  Activity, Bell, Building2, CalendarDays, ChartColumn, ClipboardCheck, FileText, Gauge, History, LayoutDashboard, LayoutTemplate, ListTodo, Map as MapIcon,
  MapPin, MapPinCheck, Package, PackageSearch, Plug, Route, Settings, Shapes, Sparkles, Truck, TriangleAlert, UserCheck, UserRound, Waypoints, Wrench, type LucideIcon,
} from "lucide-react";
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
    label: "Planning & Operations",
    items: [
      { label: "Route Planning", href: "/route-planner", icon: Route },
      { label: "Route Optimization", href: "/route-optimization", icon: Sparkles },
      { label: "Route Schedule", href: "/schedule", icon: CalendarDays },
      { label: "Map View", href: "/map-view", icon: MapIcon },
      { label: "Trip Management", href: "/trips", icon: History },
      { label: "Route Templates", href: "/route-templates", icon: LayoutTemplate },
    ],
  },
  {
    label: "Fleet & Drivers",
    items: [
      { label: "Fleet Dashboard", href: "/fleet", icon: Gauge },
      { label: "Vehicles", href: "/vehicles", icon: Truck },
      { label: "Maintenance", href: "/vehicles/maintenance", icon: Wrench },
      { label: "Documents", href: "/vehicles/documents", icon: FileText },
      { label: "Drivers", href: "/drivers", icon: UserRound },
      { label: "Driver Performance", href: "/drivers/performance", icon: ChartColumn },
      { label: "Availability", href: "/drivers/availability", icon: UserCheck },
    ],
  },
  {
    label: "Customers & Field",
    items: [
      { label: "Customers", href: "/customers", icon: Building2 },
      { label: "Locations", href: "/locations", icon: MapPin },
      { label: "Territories", href: "/territories", icon: Shapes },
      { label: "Field Visits", href: "/visits", icon: MapPinCheck },
      { label: "Field Activities", href: "/field-activities", icon: Activity },
      { label: "Tasks", href: "/tasks", icon: ListTodo },
    ],
  },
  {
    label: "Delivery & Dispatch",
    items: [
      { label: "Delivery Dashboard", href: "/delivery-dashboard", icon: PackageSearch },
      { label: "Deliveries", href: "/deliveries", icon: Package },
      { label: "Dispatch", href: "/dispatch", icon: Waypoints },
      { label: "Proof of Delivery", href: "/proof-of-delivery", icon: ClipboardCheck },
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

/** The menu entry a path belongs to: the longest matching href. */
export function activeNav(pathname: string) {
  const path = pathname.startsWith("/routes/") ? "/route-planner" : pathname;
  return NAV_GROUPS.flatMap((g) => g.items.map((item) => ({ group: g.label, item })))
    .filter(({ item }) => path === item.href || path.startsWith(`${item.href}/`))
    .sort((a, b) => b.item.href.length - a.item.href.length)[0];
}

const LEAF: Record<string, string> = { new: "New", edit: "Edit", history: "History", calendar: "Calendar", proof: "Proof" };

/** Header breadcrumb: group, module, then what kind of sub-page. */
export function crumbs(pathname: string) {
  const match = activeNav(pathname);
  if (!match) return [{ label: "RouteGo" }];
  const rest: string[] = pathname.startsWith("/routes/") ? ["Route Details"] : pathname.slice(match.item.href.length).split("/").filter(Boolean).map((s) => LEAF[s] ?? "Details");
  // Report and settings sub-pages are named after their section.
  if (["/reports", "/settings"].includes(match.item.href) && rest.length) rest[0] = pathname.split("/")[2].replace(/^./, (c) => c.toUpperCase());
  return [{ label: match.group }, { label: match.item.label, href: rest.length ? match.item.href : undefined }, ...rest.map((label) => ({ label }))];
}
