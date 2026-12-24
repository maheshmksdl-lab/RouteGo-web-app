export const DASHBOARD_ROUTE = "/dashboard";

export const LOGIN_ROUTE = "/login";

/** A same-app path to return to after signing in, or null. */
export function safeRedirectPath(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  return value.split(/[?#]/)[0] === LOGIN_ROUTE ? null : value;
}
