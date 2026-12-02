import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { profiles } from "@/lib/db/schema";

/**
 * Server-side pro lookup for code that only has a user id (uploads, limits).
 *
 * The shop writes `profiles.data.proUntil`; everything else reads it. A short
 * in-process cache keeps a split upload from asking the database on every
 * 6 KB slice. The trade is a 30 s window where a just-bought subscription
 * still sees the free limits — acceptable for uploads, and the shop clears the
 * entry on purchase anyway.
 */
const TTL_MS = 30_000;
const MAX_ENTRIES = 5_000;

const cache = new Map<string, { pro: boolean; at: number }>();

export async function proForUser(userId: string): Promise<boolean> {
  const hit = cache.get(userId);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.pro;

  const rows = await db()
    .select({
      pro: sql<boolean>`case
        when (${profiles.data} ->> 'proUntil') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}'
          then (${profiles.data} ->> 'proUntil')::timestamptz > now()
        else false
      end`,
    })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);

  const pro = rows[0]?.pro ?? false;

  if (cache.size >= MAX_ENTRIES) cache.clear();
  cache.set(userId, { pro, at: Date.now() });

  return pro;
}

/** Called by the shop so a fresh purchase is visible immediately. */
export function forgetPro(userId: string): void {
  cache.delete(userId);
}
