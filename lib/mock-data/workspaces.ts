/** `kind` decides the menus, dashboard and data a workspace gets. */
export type WorkspaceKind = "logistics" | "sales" | "service";

export const WORKSPACES = [
  { id: "blr", kind: "logistics", name: "Evoq Logistics", description: "Route, Fleet & Delivery Operations", region: "Bengaluru" },
  { id: "hyd", kind: "sales", name: "Evoq Field Sales", description: "CRM & Field Sales Management", region: "Hyderabad" },
  { id: "svc", kind: "service", name: "Evoq Field Service", description: "Service & Technician Operations", region: "New York area" },
  { id: "maa", kind: "logistics", name: "Evoq Express", description: "Express delivery operations", region: "Chennai" },
] as const satisfies readonly { id: string; kind: WorkspaceKind; name: string; description: string; region: string }[];

export type WorkspaceId = (typeof WORKSPACES)[number]["id"];
/** Workspaces that run routes, fleet and deliveries. */
export type LogisticsId = Extract<(typeof WORKSPACES)[number], { kind: "logistics" }>["id"];

export const workspaceOf = (id: string) => WORKSPACES.find((w) => w.id === id) ?? WORKSPACES[0];

/** Demo signed-in user. */
export const CURRENT_USER = { name: "Alex Morgan", firstName: "Alex", initials: "AM", role: "Operations Manager" };

/** Logistics data exists only for logistics workspaces; others fall back to Bengaluru. */
export const logisticsId = (id: WorkspaceId): LogisticsId => (workspaceOf(id).kind === "logistics" ? (id as LogisticsId) : "blr");
