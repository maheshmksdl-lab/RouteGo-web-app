import type { DriverStatus, RouteStatus, VehicleStatus } from "./types";

export type Tone = "info" | "success" | "warning" | "danger" | "neutral";

export const ROUTE_STATUSES: RouteStatus[] = ["active", "delayed", "completed", "pending"];

/** `dash` gives each status a line style, so colour is never the only cue. */
export const ROUTE_META: Record<RouteStatus, { label: string; tone: Tone; color: string; dash?: string }> = {
  active: { label: "On track", tone: "info", color: "var(--route-active)" },
  delayed: { label: "Delayed", tone: "danger", color: "var(--route-delayed)", dash: "10 7" },
  completed: { label: "Completed", tone: "success", color: "var(--route-completed)" },
  pending: { label: "Pending", tone: "neutral", color: "var(--route-pending)", dash: "2 8" },
};

export const DRIVER_META: Record<DriverStatus, { label: string; tone: Tone }> = {
  "on-route": { label: "On route", tone: "info" },
  available: { label: "Available", tone: "success" },
  break: { label: "On break", tone: "warning" },
  offline: { label: "Offline", tone: "neutral" },
};

export const VEHICLE_META: Record<VehicleStatus, { label: string; tone: Tone }> = {
  "in-use": { label: "In use", tone: "info" },
  available: { label: "Available", tone: "success" },
  maintenance: { label: "Maintenance", tone: "warning" },
};
