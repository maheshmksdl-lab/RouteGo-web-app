// Usage: node scripts/hash-password.mjs "<password>"
// Prints an AUTH_PASSWORD_HASH value for .env.local (scrypt, random salt).
import { randomBytes, scryptSync } from "node:crypto";

const password = process.argv[2];
if (!password) {
  console.error('Usage: node scripts/hash-password.mjs "<password>"');
  process.exit(1);
}
const N = 16384, r = 8, p = 1;
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64, { N, r, p });
console.log(`scrypt:${N}:${r}:${p}:${salt.toString("hex")}:${hash.toString("hex")}`);
