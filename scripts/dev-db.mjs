/**
 * Dev-only Postgres. Runs PostgreSQL from the embedded-postgres package inside
 * .data/pg, so the app can be developed on a machine without a system
 * PostgreSQL or Docker. Production uses a normal DATABASE_URL.
 *
 *   pnpm db:dev     # keep this running in its own terminal
 */
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const databaseDir = path.join(root, ".data", "pg");
const port = Number(process.env.PG_DEV_PORT ?? 55432);
const database = process.env.PG_DEV_DB ?? "biax";

const pg = new EmbeddedPostgres({
  databaseDir,
  port,
  user: "postgres",
  password: "postgres",
  persistent: true,
  authMethod: "scram-sha-256",
  autoRehydrateSymlinks: true,
});

if (!existsSync(path.join(databaseDir, "PG_VERSION"))) {
  console.log(`[db] initialising cluster in ${databaseDir}`);
  await pg.initialise();
}

try {
  await pg.start();
  console.log(`[db] postgres listening on 127.0.0.1:${port}`);
} catch (error) {
  // Most likely a cluster is already running from a previous invocation.
  console.log(`[db] could not start (${String(error)}); assuming it is up`);
}

try {
  await pg.createDatabase(database);
  console.log(`[db] created database "${database}"`);
} catch {
  console.log(`[db] database "${database}" already exists`);
}

console.log(
  `[db] DATABASE_URL=postgres://postgres:postgres@127.0.0.1:${port}/${database}`,
);

async function shutdown(signal) {
  console.log(`\n[db] ${signal}, stopping postgres…`);
  try {
    await pg.stop();
  } finally {
    process.exit(0);
  }
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
