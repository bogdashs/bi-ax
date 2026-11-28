import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type Sql = ReturnType<typeof postgres>;
type Db = PostgresJsDatabase<typeof schema>;

/**
 * The client is created lazily so a missing DATABASE_URL only breaks pages
 * that actually touch the database (and not `next build` of the static ones).
 * Dev HMR reloads modules, so the connection lives on globalThis.
 */
const globalForDb = globalThis as unknown as {
  __biaxSql?: Sql;
  __biaxDb?: Db;
};

function connect(): Db {
  if (globalForDb.__biaxDb) return globalForDb.__biaxDb;

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Run `pnpm db:dev` and add the URL to .env.local.",
    );
  }

  // prepare: false keeps us compatible with transaction poolers (Supabase,
  // PgBouncer) and is fine for this workload.
  globalForDb.__biaxSql ??= postgres(url, { max: 5, prepare: false });
  globalForDb.__biaxDb = drizzle(globalForDb.__biaxSql, { schema });

  return globalForDb.__biaxDb;
}

export function db(): Db {
  return connect();
}

export { schema };
