export const WORKSPACES = [
  { id: "blr", name: "Evoq Logistics", region: "Bengaluru" },
  { id: "hyd", name: "Evoq Field Sales", region: "Hyderabad" },
  { id: "maa", name: "Evoq Express", region: "Chennai" },
] as const;

export type WorkspaceId = (typeof WORKSPACES)[number]["id"];

/** Demo signed-in user. */
export const CURRENT_USER = { name: "Alex Morgan", firstName: "Alex", initials: "AM", role: "Operations Manager" };
