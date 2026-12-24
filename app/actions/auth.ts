"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { clearFailures, lockedMinutes, recordFailure, verifyCredentials } from "@/lib/auth/credentials";
import { DEFAULT_MS, REMEMBER_MS, SESSION_COOKIE, encodeSession, hasSessionSecret, sessionCookieOptions } from "@/lib/auth/session";
import { DASHBOARD_ROUTE, LOGIN_ROUTE, safeRedirectPath } from "@/lib/routes";

export type LoginState = {
  errors?: { username?: string; password?: string };
  message?: string;
  username?: string;
};

export async function login(_prev: LoginState | undefined, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const errors: LoginState["errors"] = {};
  if (!username) errors.username = "Enter your username";
  else if (username.length > 100) errors.username = "Keep it under 100 characters";
  if (!password) errors.password = "Enter your password";
  else if (password.length > 128) errors.password = "Keep it under 128 characters";
  if (errors.username || errors.password) return { errors, username };

  // Host settings are missing (.env.local is not deployed): say so instead of failing with a server error.
  if (!process.env.AUTH_USERNAME || !process.env.AUTH_PASSWORD_HASH || !hasSessionSecret()) {
    console.error("Login is not configured: set AUTH_USERNAME, AUTH_PASSWORD_HASH and SESSION_SECRET (see .env.example).");
    return { message: "Sign-in isn't set up on this server yet. Ask the administrator to add the login settings.", username };
  }

  const wait = lockedMinutes(username);
  if (wait > 0) return { message: `Too many failed attempts. Try again in ${wait} minute${wait === 1 ? "" : "s"}.`, username };

  const user = await verifyCredentials(username, password);
  if (!user) {
    recordFailure(username);
    return { message: "Incorrect username or password.", username };
  }
  clearFailures(username);

  const remember = formData.get("remember") === "on";
  const exp = Date.now() + (remember ? REMEMBER_MS : DEFAULT_MS);
  // Remembered: a persistent cookie. Otherwise a browser-session cookie (the token still expires after 12h).
  (await cookies()).set(SESSION_COOKIE, encodeSession({ sub: user, exp }), sessionCookieOptions(remember ? new Date(exp) : undefined));

  redirect(safeRedirectPath(formData.get("from")) ?? DASHBOARD_ROUTE);
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect(`${LOGIN_ROUTE}?signedOut=1`);
}
