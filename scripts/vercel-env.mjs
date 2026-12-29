// Usage: node scripts/vercel-env.mjs [--dry-run]
// Adds the three login settings to the linked Vercel project (Production).
// Values go to the Vercel CLI on stdin, so they are never printed or passed as arguments.
import { spawnSync } from "node:child_process";
import { randomBytes, scryptSync } from "node:crypto";
import { readFileSync } from "node:fs";

const dryRun = process.argv.includes("--dry-run");

const local = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split(/\r?\n/)
    .map((line) => line.match(/^([A-Z_]+)=(.*)$/))
    .filter(Boolean)
    .map(([, key, value]) => [key, value.trim().replace(/^(["'])(.*)\1$/, "$2")]),
);

/** Reads a line without showing what is typed. */
function askHidden(question) {
  if (!process.stdin.isTTY) return Promise.resolve("");
  process.stdout.write(question);
  process.stdin.setRawMode(true);
  process.stdin.setEncoding("utf8");
  return new Promise((resolve) => {
    let typed = "";
    const onData = (chunk) => {
      for (const c of chunk) {
        if (c === "\u0003") process.exit(1); // Ctrl+C
        if (c === "\r" || c === "\n") {
          process.stdin.off("data", onData);
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdout.write("\n");
          return resolve(typed);
        }
        typed = c === "\b" || c === "\u007f" ? typed.slice(0, -1) : typed + c;
      }
    };
    process.stdin.on("data", onData);
  });
}

function hashPassword(password) {
  const N = 16384, r = 8, p = 1;
  const salt = randomBytes(16);
  return `scrypt:${N}:${r}:${p}:${salt.toString("hex")}:${scryptSync(password, salt, 64, { N, r, p }).toString("hex")}`;
}

const password = await askHidden("New password for the live site (press Enter to reuse your local one): ");
if (password && (password.length < 8 || password.length > 128)) {
  console.error("Use 8 to 128 characters. Nothing was sent.");
  process.exit(1);
}

const values = {
  AUTH_USERNAME: local.AUTH_USERNAME,
  AUTH_PASSWORD_HASH: password ? hashPassword(password) : local.AUTH_PASSWORD_HASH,
  // The live site gets its own signing secret, separate from this computer's.
  SESSION_SECRET: randomBytes(32).toString("base64url"),
};

const missing = Object.keys(values).filter((key) => !values[key]);
if (missing.length) {
  console.error(`Missing in .env.local: ${missing.join(", ")}. Nothing was sent.`);
  process.exit(1);
}

for (const [name, value] of Object.entries(values)) {
  if (dryRun) {
    console.log(`Would add ${name}`);
    continue;
  }
  // The command is fixed text; only stdin carries the value.
  const result = spawnSync(`npx vercel env add ${name} production --force --sensitive --yes`, {
    input: value,
    shell: true,
    stdio: ["pipe", "inherit", "inherit"],
  });
  if (result.status !== 0) {
    console.error(`Could not add ${name}. Stopped.`);
    process.exit(1);
  }
}

console.log(dryRun ? "Dry run: nothing was sent." : "Done. Now redeploy so the site picks them up.");
