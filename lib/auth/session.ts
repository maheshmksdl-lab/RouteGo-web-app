/**
 * Stateless sessions: a small payload signed with HMAC-SHA256 under
 * SESSION_SECRET and kept in an httpOnly cookie. Server-side only — imported by
 * `proxy.ts` and the auth Server Actions, never by client components.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "evoq_routego_session";

/** Session length when "Keep me signed in" is ticked, and when it isn't (the cookie then also ends with the browser). */
export const REMEMBER_MS = 7 * 24 * 60 * 60 * 1000;
export const DEFAULT_MS = 12 * 60 * 60 * 1000;

export type SessionPayload = { sub: string; exp: number };

/** False when the server has no usable SESSION_SECRET: nobody can then be signed in. */
export const hasSessionSecret = () => (process.env.SESSION_SECRET?.length ?? 0) >= 32;

function secret(): Buffer {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) {
    throw new Error("SESSION_SECRET is missing or shorter than 32 characters. Set it in .env.local (see .env.example).");
  }
  return Buffer.from(value, "utf8");
}

const sign = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

export function encodeSession(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${data}.${sign(data)}`;
}

/** The payload if the token is well-formed, correctly signed and not expired; otherwise null. */
export function decodeSession(token: string | undefined): SessionPayload | null {
  // A leftover cookie on an unconfigured server must not crash every page.
  if (!token || !hasSessionSecret()) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const data = token.slice(0, dot);
  const given = Buffer.from(token.slice(dot + 1), "base64url");
  const expected = Buffer.from(sign(data), "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as Partial<SessionPayload>;
    if (typeof payload.sub !== "string" || typeof payload.exp !== "number" || payload.exp <= Date.now()) return null;
    return { sub: payload.sub, exp: payload.exp };
  } catch {
    return null;
  }
}

/** Cookie options: httpOnly, SameSite=Lax, Secure outside local development. */
export const sessionCookieOptions = (expires?: Date) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  ...(expires ? { expires } : {}),
});
