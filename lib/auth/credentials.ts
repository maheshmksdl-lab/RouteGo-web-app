/**
 * Checks a username and password against the account configured in the
 * environment: AUTH_USERNAME and AUTH_PASSWORD_HASH (a scrypt hash made with
 * `node scripts/hash-password.mjs`). The plain password is never stored.
 * Server-side only.
 */
import { scrypt, timingSafeEqual, type BinaryLike, type ScryptOptions } from "node:crypto";

const scryptAsync = (password: BinaryLike, salt: BinaryLike, keylen: number, options: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) => scrypt(password, salt, keylen, options, (err, key) => (err ? reject(err) : resolve(key))));

/** Format: `scrypt:N:r:p:<salt hex>:<hash hex>` — no `$`, so .env files don't try to expand it. */
async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(":");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, saltHex, hashHex] = parts;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scryptAsync(password, Buffer.from(saltHex, "hex"), expected.length, { N: Number(n), r: Number(r), p: Number(p), maxmem: 256 * 1024 * 1024 });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function sameText(a: string, b: string): boolean {
  const x = Buffer.from(a.toLowerCase(), "utf8");
  const y = Buffer.from(b.toLowerCase(), "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
}

/** The canonical username when the credentials match, otherwise null. Usernames are case-insensitive. */
export async function verifyCredentials(username: string, password: string): Promise<string | null> {
  const configuredUser = process.env.AUTH_USERNAME;
  const configuredHash = process.env.AUTH_PASSWORD_HASH;
  if (!configuredUser || !configuredHash) {
    throw new Error("AUTH_USERNAME and AUTH_PASSWORD_HASH must be set in .env.local (see .env.example).");
  }
  // Always run the hash, even for an unknown username, so response time doesn't reveal which part was wrong.
  const passwordOk = await verifyPassword(password, configuredHash);
  return passwordOk && sameText(username, configuredUser) ? configuredUser : null;
}

// ── Brute-force throttle ─────────────────────────────────────────────
// In-memory, per username: after MAX_FAILURES wrong attempts within WINDOW_MS,
// further attempts are refused until the window passes. Resets on server restart.

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const failures = new Map<string, { count: number; first: number }>();

/** Minutes until the username may try again, or 0 when it isn't locked. */
export function lockedMinutes(username: string): number {
  const entry = failures.get(username.toLowerCase());
  if (!entry) return 0;
  const left = entry.first + WINDOW_MS - Date.now();
  if (left <= 0) {
    failures.delete(username.toLowerCase());
    return 0;
  }
  return entry.count >= MAX_FAILURES ? Math.ceil(left / 60000) : 0;
}

export function recordFailure(username: string) {
  const key = username.toLowerCase();
  const entry = failures.get(key);
  if (!entry || entry.first + WINDOW_MS <= Date.now()) failures.set(key, { count: 1, first: Date.now() });
  else entry.count += 1;
}

export const clearFailures = (username: string) => failures.delete(username.toLowerCase());
