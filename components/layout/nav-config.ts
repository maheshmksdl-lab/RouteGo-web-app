import {
  Bell, Building2, CalendarDays, ChartColumn, ClipboardCheck, History, LayoutDashboard, ListTodo, MapPinCheck, Package, Plug,
  Radar, Route, Settings, Shapes, Truck, TrendingUp, UserRound, UsersRound, Waypoints, type LucideIcon,
} from "lucide-react";
import { DASHBOARD_ROUTE } from "@/lib/routes";

/**
 * One entry per module. To ship a module: add its page at `href` and set
 * `ready: true`. Until then the sidebar shows it as "Soon" and does not link.
 */
export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  ready?: boolean;
  summary: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", href: DASHBOARD_ROUTE, icon: LayoutDashboard, ready: true, summary: "Operations at a glance." },
      { label: "Live Map", href: "/live-map", icon: Radar, summary: "Full-screen GPS tracking of vehicles, drivers and field reps." },
    ],
  },
  {
    label: "Planning & Operations",
    items: [
      { label: "Route Planner", href: "/route-planner", icon: Route, summary: "Build routes and optimise stop order, time windows and capacity." },
      { label: "Dispatch Board", href: "/dispatch", icon: Waypoints, summary: "Assign routes to drivers and handle same-day changes." },
      { label: "Trips & History", href: "/trips", icon: History, summary: "Past trips with planned versus actual playback." },
      { label: "Schedule", href: "/schedule", icon: CalendarDays, summary: "Recurring routes and visit schedules." },
    ],
  },
  {
    label: "Fleet & Workforce",
    items: [
      { label: "Fleet Management", href: "/vehicles", icon: Truck, summary: "Vehicle register, documents and service schedule." },
      { label: "Drivers", href: "/drivers", icon: UserRound, summary: "Driver profiles, shifts and performance." },
      { label: "Field Team", href: "/field-team", icon: UsersRound, summary: "Field reps, attendance and check-ins." },
    ],
  },
  {
    label: "Customers & Sales",
    items: [
      { label: "Customers & Sites", href: "/customers", icon: Building2, summary: "Accounts and their delivery and visit locations." },
      { label: "Territories", href: "/territories", icon: Shapes, summary: "Draw, balance and assign territories." },
      { label: "Field Visits", href: "/visits", icon: MapPinCheck, summary: "Plan visits and verify check-ins." },
      { label: "Sales Activities", href: "/sales-activities", icon: TrendingUp, summary: "Calls, orders and follow-ups from the field." },
    ],
  },
  {
    label: "Delivery & Service",
    items: [
      { label: "Deliveries", href: "/deliveries", icon: Package, summary: "Orders from pending through delivered or failed." },
      { label: "Tasks", href: "/tasks", icon: ListTodo, summary: "Operational to-dos and service jobs." },
      { label: "Proof of Delivery", href: "/proof-of-delivery", icon: ClipboardCheck, summary: "Signatures, photos and OTP confirmations." },
    ],
  },
  { label: "Insights", items: [{ label: "Reports & Analytics", href: "/reports", icon: ChartColumn, summary: "Route, driver, fleet and delivery reports." }] },
  {
    label: "Administration",
    items: [
      { label: "Notifications", href: "/notifications", icon: Bell, summary: "Alert rules for drivers, staff and customers." },
      { label: "Integrations", href: "/integrations", icon: Plug, summary: "CRM, order systems, telematics and API." },
      { label: "Settings", href: "/settings", icon: Settings, summary: "Organisation, depots, users and permissions." },
    ],
  },
];

