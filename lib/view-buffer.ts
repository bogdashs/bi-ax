import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { demoViews, profileViews, profiles } from "@/lib/db/schema";
import { invalidateDemoCounts } from "@/lib/demo-counts";
import {
  VIEW_DEDUPE_MS,
  VIEW_FLUSH_MS,
  VIEW_TOKEN_TTL_MS,
} from "@/lib/view-constants";

/**
 * In-memory view buffer.
 *
 * The API must not UPDATE Postgres on every view: a burst takes row locks and
 * makes the public page wait. Instead a counted view is:
 *
 *  1. deduped in `dedupe` (`profileKey|salted IP+UA hash`, 24h TTL);
 *  2. appended to `pending` with only the token hash and UTC day;
 *
 * and a timer flushes the pending events in batches. The counter update and
 * the `profile_views` rows are one transaction, so the total and the daily
 * stats cannot drift apart.
 *
 * Everything here is per process. That is the same trade as the rate limiter:
 * a restart loses up to 15 seconds of buffered views and resets the 24h dedupe.
 * The deployment is a single long-lived Node server; moving this to Redis would
 * make it multi-instance-safe.
 */

type PendingEvent = {
  /** SHA-256 of the render token; also the row's replay key. */
  viewKey: string;
  /** UTC day the page was rendered. */
  day: string;
};

type PendingMap = Map<string, PendingEvent[]>;

type ViewBufferState = {
  /** `${profileKey}|${visitorHash}` -> expiry timestamp. */
  dedupe: Map<string, number>;
  /** Spent token ids -> expiry timestamp. */
  spent: Map<string, number>;
  /** Pending events, keyed by `user:<uuid>` or `demo:<slug>`. */
  pending: PendingMap;
  /** A batch currently being flushed; still counted by readers. */
  flushing: PendingMap | null;
  pendingCount: number;
  timer: NodeJS.Timeout | null;
  flushingNow: boolean;
};

const MAX_DEDUPE = 50_000;
const MAX_PENDING = 10_000;
const CHUNK = 2000;

const globalForViews = globalThis as typeof globalThis & {
  __biaxViewBuffer?: ViewBufferState;
};

const state: ViewBufferState = (globalForViews.__biaxViewBuffer ??= {
  dedupe: new Map(),
  spent: new Map(),
  pending: new Map(),
  flushing: null,
  pendingCount: 0,
  timer: null,
  flushingNow: false,
});

function prune(
  map: Map<string, number>,
  now: number,
  max: number,
): void {
  for (const [key, expiry] of map) {
    if (expiry > now) break; // insertion order == expiry order
    map.delete(key);
  }

  while (map.size > max) {
    const oldest = map.keys().next();
    if (oldest.done) break;
    map.delete(oldest.value);
  }
}

function countForKey(map: PendingMap, key: string): number {
  return map.get(key)?.length ?? 0;
}

function pendingForKey(key: string): number {
  return (
    countForKey(state.pending, key) +
    (state.flushing ? countForKey(state.flushing, key) : 0)
  );
}

/** DB count + buffered events, for a public profile page. */
export function pendingProfileViews(userId: string): number {
  return pendingForKey(`user:${userId}`);
}

/** DB count + buffered events, for a demo page. */
export function pendingDemoViews(slug: string): number {
  return pendingForKey(`demo:${slug}`);
}

/** Pending demo deltas for the landing cards. */
export function pendingDemoTotals(): Record<string, number> {
  const totals: Record<string, number> = {};

  for (const map of [state.pending, state.flushing]) {
    if (!map) continue;
    for (const [key, events] of map) {
      if (!key.startsWith("demo:")) continue;
      const slug = key.slice(5);
      totals[slug] = (totals[slug] ?? 0) + events.length;
    }
  }

  return totals;
}

/** Pending profile deltas for the landing total. */
export function pendingProfileTotal(): number {
  let total = 0;
  for (const map of [state.pending, state.flushing]) {
    if (!map) continue;
    for (const [key, events] of map) {
      if (key.startsWith("user:")) total += events.length;
    }
  }
  return total;
}

/**
 * Claims a view for a profile/demo. Returns false when this client already
 * counted this profile in the last 24 hours, or when the token was already
 * spent. Synchronous: the API does not wait for Postgres.
 */
export function claimView(input: {
  profileKey: string;
  visitorHash: string;
  viewKey: string;
  day: string;
}): boolean {
  if (state.pendingCount >= MAX_PENDING) {
    void flushViews();
    // If a flush cannot keep up, drop new claims rather than grow without a
    // bound. The rate limits should make this unreachable in normal traffic.
    if (state.pendingCount >= MAX_PENDING * 2) return false;
  }

  const now = Date.now();

  if (state.dedupe.size >= MAX_DEDUPE) {
    prune(state.dedupe, now, MAX_DEDUPE);
  }
  if (state.spent.size >= MAX_DEDUPE) {
    prune(state.spent, now, MAX_DEDUPE);
  }

  const spent = state.spent.get(input.viewKey);
  if (spent && spent > now) return false;

  // Spend the render token even when the 24h visitor check rejects the view.
  // Otherwise one rendered token could be replayed by a different client.
  state.spent.set(input.viewKey, now + VIEW_TOKEN_TTL_MS);

  const dedupeKey = `${input.profileKey}|${input.visitorHash}`;
  const seen = state.dedupe.get(dedupeKey);
  if (seen && seen > now) return false;

  state.dedupe.set(dedupeKey, now + VIEW_DEDUPE_MS);

  const events = state.pending.get(input.profileKey) ?? [];
  events.push({ viewKey: input.viewKey, day: input.day });
  state.pending.set(input.profileKey, events);
  state.pendingCount += 1;

  ensureTimer();
  if (state.pendingCount >= MAX_PENDING / 2) {
    void flushViews();
  }

  return true;
}

function ensureTimer(): void {
  if (state.timer) return;
  state.timer = setInterval(() => {
    void flushViews();
  }, VIEW_FLUSH_MS);
  state.timer.unref?.();
}

async function flushProfiles(
  userId: string,
  events: PendingEvent[],
): Promise<void> {
  for (let start = 0; start < events.length; start += CHUNK) {
    const chunk = events.slice(start, start + CHUNK);
    await db().transaction(async (tx) => {
      const inserted = await tx
        .insert(profileViews)
        .values(
          chunk.map((event) => ({
            profileUserId: userId,
            viewKey: event.viewKey,
            viewedOn: event.day,
          })),
        )
        .onConflictDoNothing()
        .returning({ id: profileViews.id });

      if (!inserted.length) return;

      await tx
        .update(profiles)
        .set({ views: sql`${profiles.views} + ${inserted.length}` })
        .where(eq(profiles.userId, userId));
    });
  }
}

async function flushDemos(
  slug: string,
  events: PendingEvent[],
): Promise<void> {
  for (let start = 0; start < events.length; start += CHUNK) {
    const chunk = events.slice(start, start + CHUNK);
    await db()
      .insert(demoViews)
      .values(
        chunk.map((event) => ({
          slug,
          viewKey: event.viewKey,
          viewedOn: event.day,
        })),
      )
      .onConflictDoNothing();
  }

  invalidateDemoCounts();
}

/**
 * Flushes both profile and demo events. A failed group is put back into the
 * pending map; the next tick retries. Already inserted rows conflict as no-ops
 * on the retry, so the counter is not incremented twice.
 */
export async function flushViews(): Promise<void> {
  if (state.flushingNow || state.pending.size === 0) return;

  state.flushingNow = true;
  const batch = state.pending;
  state.pending = new Map();
  state.pendingCount = 0;
  state.flushing = batch;
  const failed: PendingMap = new Map();

  try {
    for (const [key, events] of batch) {
      try {
        if (key.startsWith("user:")) {
          await flushProfiles(key.slice(5), events);
        } else if (key.startsWith("demo:")) {
          await flushDemos(key.slice(5), events);
        }
        // The DB now includes this group; stop counting it as buffered so
        // readers do not see the same views twice during a long flush.
        state.flushing?.delete(key);
      } catch (error) {
        // The account was deleted between claim and flush; retrying forever
        // would only spam the log.
        if ((error as { code?: string })?.code === "23503") continue;

        console.error("[views] flush failed for", key, error);
        failed.set(key, events);
      }
    }
  } finally {
    state.flushing = null;
    state.flushingNow = false;

    for (const [key, events] of failed) {
      const existing = state.pending.get(key) ?? [];
      state.pending.set(key, [...events, ...existing]);
      state.pendingCount += events.length;
    }
  }
}
