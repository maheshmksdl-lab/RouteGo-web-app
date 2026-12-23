/** Shared entities for every module. A backend should expose these shapes. */
import type { PlanRoute, Priority, RouteTemplate } from "@/lib/planning/types";

export type VehicleState = "available" | "maintenance" | "inactive";
export interface VehicleRec { id: string; name: string; reg: string; type: string; make: string; model: string; year: number; fuel: string; capacityM3: number; maxLoadKg: number; status: VehicleState; lastService: string; nextService: string; insuranceExpiry: string; registrationExpiry: string }

export type Availability = "available" | "break" | "off-duty" | "leave";
export interface DriverRec { id: string; name: string; photo: string; employeeId: string; phone: string; email: string; address: string; licenseNo: string; licenseExpiry: string; vehicleId: string; employment: "active" | "inactive"; availability: Availability; rating: number }

export interface Rep { id: string; name: string; phone: string; email: string; status: "active" | "inactive"; lat: number; lng: number }
export interface CustomerRec { id: string; name: string; company: string; contactPerson: string; phone: string; email: string; address: string; lat: number; lng: number; category: string; type: string; territoryId: string; priority: Priority; notes: string }
export interface LocationRec { id: string; name: string; address: string; lat: number; lng: number; category: string; customerId: string; notes: string }
export interface Territory { id: string; name: string; lat: number; lng: number; radiusKm: number; driverIds: string[]; repIds: string[]; notes: string }

export type VisitStatus = "scheduled" | "in-progress" | "completed" | "cancelled";
export interface Visit { id: string; customerId: string; repId: string; date: string; startMin: number; priority: Priority; objective: string; status: VisitStatus; notes: string; feedback: string; rating: number }
export interface FieldActivity { id: string; type: string; customerId: string; repId: string; date: string; summary: string }
export interface Task { id: string; title: string; description: string; assignee: string; priority: Priority; due: string; status: "todo" | "in-progress" | "done"; notes: string; attachments: string[]; customerId: string }

export interface Maintenance { id: string; vehicleId: string; type: string; date: string; status: "scheduled" | "in-progress" | "completed"; cost: number; vendor: string; notes: string }
export interface Doc { id: string; ownerId: string; type: string; number: string; expiry: string; fileName: string }

export type DeliveryStatus = "pending" | "assigned" | "in-transit" | "delivered" | "failed" | "cancelled";
export interface Delivery {
  id: string; customerId: string; customerName: string; pickup: string; address: string; lat: number; lng: number;
  driverId: string; vehicleId: string; routeId: string; stopId: string; date: string; expectedMin: number; priority: Priority; status: DeliveryStatus;
  completedMin: number | null; recipient: string; signature: string; photo: string; notes: string; failureReason: string;
  exceptionType: string; exceptionNote: string; exceptionOpen: boolean; rating: number; history: { at: string; text: string }[];
}

export interface User { id: string; name: string; email: string; roleId: string; status: "active" | "invited" | "disabled" }
export interface Role { id: string; name: string; description: string; permissions: string[] }
export interface IntegrationConfig { id: string; endpoint: string; account: string; events: string[]; updatedAt: string }
export interface LogEntry { id: string; at: string; source: string; text: string }
export interface AppEvent { id: string; at: string; category: string; title: string; detail: string; href: string }

export interface Settings {
  id: "app";
  orgName: string; legalName: string; orgEmail: string; orgPhone: string; orgAddress: string; taxId: string;
  timeFormat: "12h" | "24h"; dateFormat: string; timezone: string; distanceUnit: "km" | "mi"; currency: "INR" | "USD" | "EUR" | "GBP";
  notifyCategories: string[]; emailDigest: string;
  routeStartMin: number; serviceMin: number; maxRouteHours: number;
  serviceIntervalDays: number; expiryWarningDays: number; fuelCostPerKm: number; driverCostPerHour: number;
  requireSignature: boolean; requirePhoto: boolean; failureReasons: string;
  basemap: "muted" | "street" | "satellite";
  sessionMinutes: number; twoFactor: boolean; passwordMinLength: number;
}

export interface Collections {
  routes: PlanRoute; templates: RouteTemplate; vehicles: VehicleRec; drivers: DriverRec; reps: Rep; customers: CustomerRec; locations: LocationRec; territories: Territory;
  visits: Visit; fieldActivities: FieldActivity; tasks: Task; maintenance: Maintenance; documents: Doc; deliveries: Delivery;
  users: User; roles: Role; integrations: IntegrationConfig; logs: LogEntry; events: AppEvent; settings: Settings; read: { id: string };
}
export type Name = keyof Collections;
/** The user's edits, per collection. null = deleted. */
export type Changes = { [K in Name]?: Record<string, Collections[K] | null> };
