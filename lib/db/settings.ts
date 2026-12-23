import type { Settings } from "./types";

export const SETTINGS_KEY = "evoq-routego:settings";

export const DEFAULT_SETTINGS: Settings = {
  id: "app",
  orgName: "Evoq Logistics", legalName: "Evoq Logistics Pvt Ltd (demo)", orgEmail: "ops@example.com", orgPhone: "+91 80 4000 0000", orgAddress: "Peenya Industrial Area, Bengaluru", taxId: "",
  timeFormat: "12h", dateFormat: "D MMM YYYY", timezone: "Asia/Kolkata", distanceUnit: "km", currency: "INR",
  notifyCategories: ["Route", "Driver", "Vehicle", "Delivery", "Maintenance", "Task", "System"], emailDigest: "daily",
  routeStartMin: 540, serviceMin: 15, maxRouteHours: 10,
  serviceIntervalDays: 90, expiryWarningDays: 30, fuelCostPerKm: 14, driverCostPerHour: 180,
  requireSignature: true, requirePhoto: false, failureReasons: "Customer unavailable, Incorrect address, Damaged goods, Refused by customer, Vehicle breakdown",
  basemap: "muted",
  sessionMinutes: 60, twoFactor: false, passwordMinLength: 10,
};
