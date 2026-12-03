import { sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { demoViews } from "@/lib/db/schema";

/**
 * Demo pages have no profile row to hold a counter, so their total is still a
 * `count(*)` over `demo_views`. Cache the grouped query briefly; the view
 * buffer adds its pending deltas on read and invalidates this cache after a
 * flush, so the number never jumps backwards.
 *
 * The cache lives on `globalThis` because Next can put the page and the route
 * handler in separate server chunks; a module-local cache would invalidate only
 * the copy that flushed.
 */
const TTL_MS = 10_000;

type DemoCountsState = {
  cache: { at: number; counts: Record<string, number> } | null;
  version: number;
};

const globalForDemoCounts = globalThis as typeof globalThis & {
  __biaxDemoCounts?: DemoCountsState;
};

const state: DemoCountsState = (globalForDemoCounts.__biaxDemoCounts ??= {
  cache: null,
  version: 0,
});

export async function getDemoCountsFromDb(): Promise<Record<string, number>> {
  const now = Date.now();
  if (state.cache && now - state.cache.at < TTL_MS) return state.cache.counts;

  const atVersion = state.version;
  const rows = await db()
    .select({
      slug: demoViews.slug,
      views: sql<number>`count(*)::int`,
    })
    .from(demoViews)
    .groupBy(demoViews.slug);

  const counts = Object.fromEntries(rows.map((row) => [row.slug, row.views]));
  // Do not cache a snapshot that raced a flush; the next read will retry.
  if (state.version === atVersion) state.cache = { at: now, counts };
  return counts;
}

export function invalidateDemoCounts(): void {
  state.cache = null;
  state.version += 1;
}
