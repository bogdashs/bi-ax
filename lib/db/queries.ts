import { and, desc, eq, gt, gte, isNull, lt, sql } from "drizzle-orm";
import { cache } from "react";
import type { AvatarShape, BiaProfile } from "@/lib/profile";
import { pauseActive, type ModerationSnapshot } from "@/lib/moderation";
import { MAX_HANDLES } from "@/lib/username";
import { db } from "./client";
import {
  banRequests,
  demoViews,
  emailCodes,
  moderationLog,
  profileHandles,
  profiles,
  profileViews,
  reports,
  sessions,
  users,
} from "./schema";

export type Account = {
  id: string;
  email: string;
  passwordHash: string;
};

/** Case-insensitive lookup; emails are stored lowercased. */
export async function getAccountByEmail(email: string): Promise<Account | null> {
  const rows = await db()
    .select({
      id: users.id,
      email: users.email,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(eq(users.email, email.toLowerCase()))
    .limit(1);

  return rows[0] ?? null;
}

export async function getAccountById(id: string): Promise<Account | null> {
  const rows = await db()
    .select({
      id: users.id,
      email: users.email,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  return rows[0] ?? null;
}

/** Called only after a reset link was verified. */
export async function updatePassword(
  userId: string,
  passwordHash: string,
): Promise<void> {
  await db()
    .update(users)
    .set({ passwordHash, updatedAt: new Date() })
    .where(eq(users.id, userId));
}

/** A password change must invalidate every other signed-in device. */
export async function deleteSessionsForUser(userId: string): Promise<void> {
  await db().delete(sessions).where(eq(sessions.userId, userId));
}

/**
 * Deletes the account. Profiles, sessions and views follow via `on delete
 * cascade`; uploads on disk are removed by the caller. Returns false when the
 * row was already gone, so a replayed link cannot report success.
 */
export async function deleteAccount(userId: string): Promise<boolean> {
  const rows = await db()
    .delete(users)
    .where(eq(users.id, userId))
    .returning({ id: users.id });

  return rows.length > 0;
}

/**
 * Creates the user and their first profile in one transaction. Throws with
 * Postgres code 23505 when the email or handle is already taken.
 */
export async function createAccount(input: {
  email: string;
  passwordHash: string;
  handle: string;
  profile: BiaProfile;
  consentAt: Date;
  consentVersion: string;
  /** True only when the address was actually proven, e.g. via SMTP. */
  emailVerified: boolean;
}): Promise<string> {
  return db().transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({
        email: input.email.toLowerCase(),
        passwordHash: input.passwordHash,
        emailVerified: input.emailVerified,
        consentAt: input.consentAt,
        consentVersion: input.consentVersion,
      })
      .returning({ id: users.id });

    await tx.insert(profiles).values({
      userId: user.id,
      handle: input.handle,
      data: { ...input.profile, handle: input.handle },
    });

    await tx.insert(profileHandles).values({
      userId: user.id,
      handle: input.handle,
      isPrimary: true,
    });

    return user.id;
  });
}

/** Replaces any previous code for the same email + purpose. */
export async function upsertEmailCode(input: {
  email: string;
  purpose: string;
  codeHash: string;
  expiresAt: Date;
}): Promise<string> {
  const [row] = await db()
    .insert(emailCodes)
    .values({
      email: input.email.toLowerCase(),
      purpose: input.purpose,
      codeHash: input.codeHash,
      expiresAt: input.expiresAt,
    })
    .onConflictDoUpdate({
      target: [emailCodes.email, emailCodes.purpose],
      set: {
        codeHash: input.codeHash,
        attempts: 0,
        expiresAt: input.expiresAt,
        createdAt: new Date(),
      },
    })
    .returning({ id: emailCodes.id });

  return row.id;
}

export async function getEmailCode(
  email: string,
  purpose: string,
): Promise<{
  id: string;
  codeHash: string;
  attempts: number;
  expiresAt: Date;
} | null> {
  const rows = await db()
    .select({
      id: emailCodes.id,
      codeHash: emailCodes.codeHash,
      attempts: emailCodes.attempts,
      expiresAt: emailCodes.expiresAt,
    })
    .from(emailCodes)
    .where(
      and(
        eq(emailCodes.email, email.toLowerCase()),
        eq(emailCodes.purpose, purpose),
      ),
    )
    .limit(1);

  return rows[0] ?? null;
}

/** Returns the new attempt count so the caller can lock the code out. */
export async function bumpEmailCodeAttempts(id: string): Promise<number> {
  const rows = await db()
    .update(emailCodes)
    .set({ attempts: sql`${emailCodes.attempts} + 1` })
    .where(eq(emailCodes.id, id))
    .returning({ attempts: emailCodes.attempts });

  return rows[0]?.attempts ?? 0;
}

export async function deleteEmailCode(id: string): Promise<void> {
  await db().delete(emailCodes).where(eq(emailCodes.id, id));
}

export async function deleteEmailCodesForEmail(email: string): Promise<void> {
  await db()
    .delete(emailCodes)
    .where(eq(emailCodes.email, email.toLowerCase()));
}

/** Housekeeping: expired rows are inert but still occupy the table. */
export async function deleteExpiredEmailCodes(now: Date): Promise<void> {
  await db().delete(emailCodes).where(lt(emailCodes.expiresAt, now));
}

export type ProfileLookup = {
  profile: BiaProfile;
  /** Set by an admin; the public page must not render the profile then. */
  bannedAt: Date | null;
  banReason: string | null;
  /** Lighter than a ban: hidden temporarily, still counted as an account. */
  suspendedAt: Date | null;
  suspendReason: string | null;
  /** Null = indefinite admin pause. */
  suspendUntil: Date | null;
  /** Owner and the authoritative server-side view counter. */
  userId: string;
  /** Primary handle first, then aliases. */
  handles: string[];
  views: number;
  /** Extra address slots from the curator perk; never part of `views`. */
  handleBonus: number;
};

export async function getProfileByHandle(
  handle: string,
): Promise<ProfileLookup | null> {
  const primary = await db()
    .select({
      userId: profiles.userId,
      handle: profiles.handle,
      data: profiles.data,
      views: profiles.views,
      handleBonus: profiles.handleBonus,
      bannedAt: profiles.bannedAt,
      banReason: profiles.banReason,
      suspendedAt: profiles.suspendedAt,
      suspendReason: profiles.suspendReason,
      suspendUntil: profiles.suspendUntil,
    })
    .from(profiles)
    .where(eq(profiles.handle, handle))
    .limit(1);

  const row =
    primary[0] ??
    (
      await db()
        .select({
          userId: profiles.userId,
          handle: profiles.handle,
          data: profiles.data,
          views: profiles.views,
          handleBonus: profiles.handleBonus,
          bannedAt: profiles.bannedAt,
          banReason: profiles.banReason,
          suspendedAt: profiles.suspendedAt,
          suspendReason: profiles.suspendReason,
          suspendUntil: profiles.suspendUntil,
        })
        .from(profileHandles)
        .innerJoin(profiles, eq(profiles.userId, profileHandles.userId))
        .where(eq(profileHandles.handle, handle))
        .limit(1)
    )[0];

  if (!row) return null;

  const owned = await db()
    .select({ handle: profileHandles.handle })
    .from(profileHandles)
    .where(eq(profileHandles.userId, row.userId))
    .orderBy(desc(profileHandles.isPrimary), profileHandles.createdAt);

  return {
    profile: row.data,
    bannedAt: row.bannedAt,
    banReason: row.banReason,
    suspendedAt: row.suspendedAt,
    suspendReason: row.suspendReason,
    suspendUntil: row.suspendUntil,
    userId: row.userId,
    handles: [
      row.handle,
      ...owned.map((item) => item.handle).filter((h) => h !== row.handle),
    ],
    views: row.views,
    handleBonus: row.handleBonus,
  };
}

/**
 * Request-scoped alias of `getProfileByHandle()`.
 *
 * A public page resolves the same handle twice in one render: once in
 * `generateMetadata` for the link tags and once in the page body. React's
 * `cache()` keeps that to a single query for the request, so the tags cost no
 * extra database round-trip. Outside a render (route handlers, server actions)
 * it simply calls through.
 */
export const getProfileByHandleCached = cache(getProfileByHandle);

export async function getProfileForUser(
  userId: string,
): Promise<BiaProfile | null> {
  const rows = await db()
    .select({
      data: profiles.data,
      views: profiles.views,
      handleBonus: profiles.handleBonus,
    })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);

  const row = rows[0];
  return row ? { ...row.data, views: row.views } : null;
}

/**
 * The shop's only write: buy or revert the "remove the r1x.lol badge" perk.
 * Returns false when the account has no page yet.
 */
export async function setBrandingRemovalForUser(
  userId: string,
  enabled: boolean,
): Promise<boolean> {
  const rows = await db()
    .update(profiles)
    .set({
      data: sql`${profiles.data} || ${JSON.stringify({
        brandingRemoved: enabled,
        brandingRemovedAt: enabled ? new Date().toISOString() : null,
      })}::jsonb`,
      updatedAt: new Date(),
    })
    .where(eq(profiles.userId, userId))
    .returning({ userId: profiles.userId });

  return rows.length > 0;
}

/**
 * Adds paid days to the current period. One statement, because two clicks in a
 * row must not read the same old value and overwrite each other. The timestamp
 * is written in UTC with millisecond precision so `Date.parse` reads it back
 * exactly; only the shop action writes it.
 */
export async function extendProForUser(
  userId: string,
  days: number,
): Promise<string | null> {
  const rows = await db()
    .update(profiles)
    .set({
      data: sql`jsonb_set(
        ${profiles.data},
        '{proUntil}',
        to_jsonb(to_char(
          (
            greatest(
              now(),
              case
                when (${profiles.data} ->> 'proUntil') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}'
                  then (${profiles.data} ->> 'proUntil')::timestamptz
                else now()
              end
            ) + make_interval(days => ${days})
          ) AT TIME ZONE 'UTC',
          'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'
        ))
      )`,
      updatedAt: new Date(),
    })
    .where(eq(profiles.userId, userId))
    .returning({
      proUntil: sql<string | null>`${profiles.data} ->> 'proUntil'`,
    });

  return rows[0]?.proUntil ?? null;
}

/** Ends the paid period now. Only the demo checkout exposes this. */
export async function clearProForUser(userId: string): Promise<boolean> {
  const rows = await db()
    .update(profiles)
    .set({
      data: sql`jsonb_set(${profiles.data}, '{proUntil}', 'null'::jsonb)`,
      updatedAt: new Date(),
    })
    .where(eq(profiles.userId, userId))
    .returning({ userId: profiles.userId });

  return rows.length > 0;
}

/**
 * One row per day that had at least one reader. The viewer key is a salted
 * hash, so day counts are the only cut the stored rows support — no device,
 * no country, and nothing that points back at a person.
 */
export async function getDailyViewStatsForUser(
  userId: string,
  days: number,
): Promise<{ day: string; count: number }[]> {
  const since = new Date(Date.now() - (days - 1) * 86_400_000)
    .toISOString()
    .slice(0, 10);

  const rows = await db()
    .select({
      day: profileViews.viewedOn,
      count: sql<number>`count(*)::int`,
    })
    .from(profileViews)
    .where(
      and(
        eq(profileViews.profileUserId, userId),
        gte(profileViews.viewedOn, since),
      ),
    )
    .groupBy(profileViews.viewedOn)
    .orderBy(profileViews.viewedOn);

  return rows;
}

/** Base address limit plus the curator perk. */
export async function getHandleLimitForUser(userId: string): Promise<number> {
  const rows = await db()
    .select({ handleBonus: profiles.handleBonus })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);

  return MAX_HANDLES + (rows[0]?.handleBonus ?? 0);
}

/** Cheap header lookup: just the public handle for a signed-in account. */
export async function getHandleForUser(userId: string): Promise<string | null> {
  const rows = await db()
    .select({ handle: profiles.handle })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);

  return rows[0]?.handle ?? null;
}

/** Extra addresses (the primary handle lives on `profiles`). */
export async function getAliasesForUser(userId: string): Promise<string[]> {
  const rows = await db()
    .select({ handle: profileHandles.handle })
    .from(profileHandles)
    .where(
      and(
        eq(profileHandles.userId, userId),
        eq(profileHandles.isPrimary, false),
      ),
    )
    .orderBy(profileHandles.createdAt);

  return rows.map((row) => row.handle);
}

/**
 * Claims one more address for the account. The primary handle is included in
 * the count, so an account owns at most MAX_HANDLES + the curator perk.
 */
export async function addHandleForUser(
  userId: string,
  handle: string,
): Promise<"ok" | "taken" | "limit" | "primary"> {
  return db().transaction(async (tx) => {
    const [profile] = await tx
      .select({
        handle: profiles.handle,
        handleBonus: profiles.handleBonus,
      })
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .limit(1);

    if (!profile) return "primary";
    if (profile.handle === handle) return "primary";

    const owned = await tx
      .select({ handle: profileHandles.handle })
      .from(profileHandles)
      .where(eq(profileHandles.userId, userId));

    if (owned.length >= MAX_HANDLES + profile.handleBonus) return "limit";

    // One table claims every address, so this catches aliases and primaries
    // alike; the primary key is the final referee for concurrent claims.
    const [claimed] = await tx
      .select({ handle: profileHandles.handle })
      .from(profileHandles)
      .where(eq(profileHandles.handle, handle))
      .limit(1);

    if (claimed) return "taken";

    await tx.insert(profileHandles).values({ userId, handle });
    return "ok";
  });
}

export async function removeHandleForUser(
  userId: string,
  handle: string,
): Promise<boolean> {
  const rows = await db()
    .delete(profileHandles)
    .where(
      and(
        eq(profileHandles.userId, userId),
        eq(profileHandles.handle, handle),
        eq(profileHandles.isPrimary, false),
      ),
    )
    .returning({ handle: profileHandles.handle });

  return rows.length > 0;
}

/** Authoritative public counter (the jsonb `views` field is legacy). */
export async function getProfileViewCount(userId: string): Promise<number> {
  const rows = await db()
    .select({ views: profiles.views })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);

  const row = rows[0];
  return row ? row.views : 0;
}

export type PublicStats = {
  /** Live (non-banned) profile pages. */
  pages: number;
  /** Links across those pages. */
  links: number;
  /** Sum of the real server-side view counters. */
  views: number;
};

/** Landing-page numbers. Never fabricated: they come from the same rows. */
export async function getPublicStats(): Promise<PublicStats> {
  const rows = await db()
    .select({
      pages: sql<number>`count(*)::int`,
      links: sql<number>`coalesce(sum(jsonb_array_length(${profiles.data} -> 'links')), 0)::int`,
      views: sql<number>`coalesce(sum(${profiles.views}), 0)::int`,
    })
    .from(profiles)
    .where(isNull(profiles.bannedAt));

  return rows[0] ?? { pages: 0, links: 0, views: 0 };
}

export type PublicProfileTile = {
  userId: string;
  handle: string;
  /** Falls back to the handle when the page has no display name. */
  name: string;
  bio: string;
  /** "" / server URL; only what the avatar needs. */
  avatar: string;
  avatarShape: AvatarShape;
  hueA: number;
  hueB: number;
  /** The real server-side counter, never `data.views`. */
  views: number;
  createdAt: Date;
};

/**
 * The landing feed: real pages, newest edit first. Bans are filtered in SQL; a
 * pause is time-based, so it goes through `pauseActive()` — the same check the
 * public page uses. A few extra rows are fetched because paused rows are only
 * dropped after the query.
 */
export async function getRecentPublicProfiles(
  limit = 12,
): Promise<PublicProfileTile[]> {
  const rows = await db()
    .select({
      userId: profiles.userId,
      handle: profiles.handle,
      views: profiles.views,
      createdAt: profiles.createdAt,
      suspendedAt: profiles.suspendedAt,
      suspendUntil: profiles.suspendUntil,
      // Only the handful of jsonb fields the tile renders; the payload can be
      // tens of KB and the landing must not ship it to the browser.
      name: sql<string>`coalesce(${profiles.data} ->> 'name', '')`,
      bio: sql<string>`coalesce(${profiles.data} ->> 'bio', '')`,
      avatar: sql<string>`coalesce(${profiles.data} ->> 'avatar', '')`,
      avatarShape: sql<AvatarShape>`coalesce(${profiles.data} ->> 'avatarShape', 'circle')`,
      hueA: sql<number>`case when (${profiles.data} ->> 'hueA') ~ '^[0-9]{1,3}$' then least(360, (${profiles.data} ->> 'hueA')::int) else 205 end`,
      hueB: sql<number>`case when (${profiles.data} ->> 'hueB') ~ '^[0-9]{1,3}$' then least(360, (${profiles.data} ->> 'hueB')::int) else 265 end`,
    })
    .from(profiles)
    .where(isNull(profiles.bannedAt))
    .orderBy(desc(profiles.updatedAt))
    .limit(limit * 3);

  return rows
    .filter((row) => !pauseActive(row))
    .slice(0, limit)
    .map((row) => ({
      userId: row.userId,
      handle: row.handle,
      name: row.name.trim() || row.handle,
      bio: row.bio.trim(),
      avatar: row.avatar,
      avatarShape: row.avatarShape,
      hueA: row.hueA,
      hueB: row.hueB,
      views: row.views,
      createdAt: row.createdAt,
    }));
}

/**
 * Counts at most one view per visitor per profile per day. The visitor key is
 * already a salted hash; nothing identifying is stored. Returns the new count.
 */
export async function recordProfileView(input: {
  userId: string;
  visitorKey: string;
  day: string;
}): Promise<number> {
  return db().transaction(async (tx) => {
    const inserted = await tx
      .insert(profileViews)
      .values({
        profileUserId: input.userId,
        visitorKey: input.visitorKey,
        viewedOn: input.day,
      })
      .onConflictDoNothing()
      .returning({ id: profileViews.id });

    if (!inserted.length) {
      const rows = await tx
        .select({ views: profiles.views })
        .from(profiles)
        .where(eq(profiles.userId, input.userId))
        .limit(1);
      const row = rows[0];
      return row ? row.views : 0;
    }

    const rows = await tx
      .update(profiles)
      .set({ views: sql`${profiles.views} + 1` })
      .where(eq(profiles.userId, input.userId))
      .returning({ views: profiles.views });

    const row = rows[0];
    return row ? row.views : 0;
  });
}

export async function isHandleTaken(handle: string): Promise<boolean> {
  const primary = await db()
    .select({ handle: profiles.handle })
    .from(profiles)
    .where(eq(profiles.handle, handle))
    .limit(1);

  if (primary.length > 0) return true;

  const alias = await db()
    .select({ handle: profileHandles.handle })
    .from(profileHandles)
    .where(eq(profileHandles.handle, handle))
    .limit(1);

  return alias.length > 0;
}

/**
 * Upserts the editor payload. A taken handle surfaces as Postgres 23505 and is
 * translated by the caller, because only the UI knows how to phrase it.
 */
export async function saveProfileForUser(
  userId: string,
  handle: string,
  data: BiaProfile,
): Promise<void> {
  const payload = JSON.stringify({ ...data, handle });
  await db().transaction(async (tx) => {
    await tx
      .insert(profiles)
      .values({
        userId,
        handle,
        // Server-owned fields start empty on the very first write too: a
        // crafted editor payload must not arrive with the paid perk or a badge.
        data: {
          ...data,
          handle,
          grantedBadges: [],
          teamTags: [],
          brandingRemoved: false,
          brandingRemovedAt: null,
          proUntil: null,
        },
      })
      .onConflictDoUpdate({
        target: profiles.userId,
        set: {
          handle,
          // Badge, team-tag and shop grants are server-owned: merge the stored
          // values over the editor's draft so a stale draft cannot undo them.
          data: sql`${payload}::jsonb || jsonb_build_object(
            'grantedBadges', coalesce(${profiles.data} -> 'grantedBadges', '[]'::jsonb),
            'teamTags', coalesce(${profiles.data} -> 'teamTags', '[]'::jsonb),
            'brandingRemoved', coalesce(${profiles.data} -> 'brandingRemoved', 'false'::jsonb),
            'brandingRemovedAt', coalesce(${profiles.data} -> 'brandingRemovedAt', 'null'::jsonb),
            'proUntil', coalesce(${profiles.data} -> 'proUntil', 'null'::jsonb)
          )`,
          updatedAt: new Date(),
        },
      });

    // Move the primary claim with the profile, and let a rename land on one of
    // the account's own aliases. A name owned by someone else fails the unique
    // index and rolls the whole rename back.
    await tx
      .delete(profileHandles)
      .where(
        and(
          eq(profileHandles.userId, userId),
          eq(profileHandles.isPrimary, true),
        ),
      );
    await tx
      .delete(profileHandles)
      .where(
        and(
          eq(profileHandles.userId, userId),
          eq(profileHandles.handle, handle),
        ),
      );
    await tx.insert(profileHandles).values({
      userId,
      handle,
      isPrimary: true,
    });
  });
}

export async function getDemoViewCount(slug: string): Promise<number> {
  const rows = await db()
    .select({ views: sql<number>`count(*)::int` })
    .from(demoViews)
    .where(eq(demoViews.slug, slug));
  return rows[0]?.views ?? 0;
}

/** One grouped query for the landing page's five demo cards. */
export async function getDemoViewCounts(): Promise<Record<string, number>> {
  const rows = await db()
    .select({
      slug: demoViews.slug,
      views: sql<number>`count(*)::int`,
    })
    .from(demoViews)
    .groupBy(demoViews.slug);

  return Object.fromEntries(rows.map((row) => [row.slug, row.views]));
}

/** Same daily dedupe as profiles; demo pages have no account row. */
export async function recordDemoView(input: {
  slug: string;
  visitorKey: string;
  day: string;
}): Promise<number> {
  await db()
    .insert(demoViews)
    .values({
      slug: input.slug,
      visitorKey: input.visitorKey,
      viewedOn: input.day,
    })
    .onConflictDoNothing();

  return getDemoViewCount(input.slug);
}

/** True when a unique constraint was violated (email or handle). */
export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "23505"
  );
}

export async function deleteSession(id: string): Promise<void> {
  await db().delete(sessions).where(eq(sessions.id, id));
}

export async function findSessionUser(
  sessionId: string,
  now: Date,
): Promise<{ id: string; email: string } | null> {
  const rows = await db()
    .select({ id: users.id, email: users.email })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sessionId), gt(sessions.expiresAt, now)))
    .limit(1);

  return rows[0] ?? null;
}

/** Housekeeping: expired rows are inert but still occupy the table. */
export async function deleteExpiredSessions(now: Date): Promise<void> {
  await db().delete(sessions).where(lt(sessions.expiresAt, now));
}

/* ── moderation ─────────────────────────────────────────────────────────── */

export type ProfileBan = {
  bannedAt: Date | null;
  banReason: string | null;
  suspendedAt: Date | null;
  suspendReason: string | null;
  suspendUntil: Date | null;
};

export async function getProfileBanForUser(
  userId: string,
): Promise<ProfileBan> {
  const rows = await db()
    .select({
      bannedAt: profiles.bannedAt,
      banReason: profiles.banReason,
      suspendedAt: profiles.suspendedAt,
      suspendReason: profiles.suspendReason,
      suspendUntil: profiles.suspendUntil,
    })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);

  return (
    rows[0] ?? {
      bannedAt: null,
      banReason: null,
      suspendedAt: null,
      suspendReason: null,
      suspendUntil: null,
    }
  );
}

/** Used by the report endpoint: reports only apply to a real, live page. */
export async function getProfileOwner(
  handle: string,
): Promise<{
  userId: string;
  handle: string;
  bannedAt: Date | null;
  suspendedAt: Date | null;
  suspendReason: string | null;
  suspendUntil: Date | null;
} | null> {
  const primary = await db()
    .select({
      userId: profiles.userId,
      handle: profiles.handle,
      bannedAt: profiles.bannedAt,
      suspendedAt: profiles.suspendedAt,
      suspendReason: profiles.suspendReason,
      suspendUntil: profiles.suspendUntil,
    })
    .from(profiles)
    .where(eq(profiles.handle, handle))
    .limit(1);

  if (primary[0]) return primary[0];

  const alias = await db()
    .select({
      userId: profiles.userId,
      handle: profiles.handle,
      bannedAt: profiles.bannedAt,
      suspendedAt: profiles.suspendedAt,
      suspendReason: profiles.suspendReason,
      suspendUntil: profiles.suspendUntil,
    })
    .from(profileHandles)
    .innerJoin(profiles, eq(profiles.userId, profileHandles.userId))
    .where(eq(profileHandles.handle, handle))
    .limit(1);

  return alias[0] ?? null;
}

/** Media route guard: hidden pages must not serve their uploads publicly. */
export async function getProfileModerationByUser(userId: string): Promise<{
  bannedAt: Date | null;
  suspendedAt: Date | null;
  suspendUntil: Date | null;
} | null> {
  const rows = await db()
    .select({
      bannedAt: profiles.bannedAt,
      suspendedAt: profiles.suspendedAt,
      suspendUntil: profiles.suspendUntil,
    })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);

  return rows[0] ?? null;
}

export async function createReport(input: {
  handle: string;
  profileUserId: string | null;
  reporterUserId: string | null;
  reason: string;
  details: string;
}): Promise<void> {
  await db().insert(reports).values(input);
}

export type AdminProfile = {
  userId: string;
  handle: string;
  email: string;
  /** "user" | "curator"; admins are env-based and also show as user here. */
  role: string;
  bannedAt: Date | null;
  banReason: string | null;
  suspendedAt: Date | null;
  suspendReason: string | null;
  suspendUntil: Date | null;
  views: number;
  handleBonus: number;
  /** JSON payload, needed for the admin-granted badges. */
  data: BiaProfile;
  updatedAt: Date;
};

export async function listProfilesForAdmin(): Promise<AdminProfile[]> {
  return db()
    .select({
      userId: profiles.userId,
      handle: profiles.handle,
      email: users.email,
      role: users.role,
      bannedAt: profiles.bannedAt,
      banReason: profiles.banReason,
      suspendedAt: profiles.suspendedAt,
      suspendReason: profiles.suspendReason,
      suspendUntil: profiles.suspendUntil,
      views: profiles.views,
      handleBonus: profiles.handleBonus,
      data: profiles.data,
      updatedAt: profiles.updatedAt,
    })
    .from(profiles)
    .innerJoin(users, eq(users.id, profiles.userId))
    .orderBy(desc(profiles.updatedAt));
}

export type AdminReport = {
  id: string;
  handle: string;
  reason: string;
  details: string;
  status: string;
  createdAt: Date;
  resolvedAt: Date | null;
  resolvedByHandle: string | null;
};

/**
 * The admin panel groups reports by page, so the query returns every row in
 * the requested state and the page does the grouping. Volumes are tiny.
 */
export async function listReports(
  status: "open" | "resolved" | "dismissed" | "all" = "open",
  limit = 300,
): Promise<AdminReport[]> {
  const rows = await db()
    .select({
      id: reports.id,
      handle: reports.handle,
      reason: reports.reason,
      details: reports.details,
      status: reports.status,
      createdAt: reports.createdAt,
      resolvedAt: reports.resolvedAt,
      resolvedByHandle: profiles.handle,
    })
    .from(reports)
    .leftJoin(profiles, eq(profiles.userId, reports.resolvedBy))
    .where(status === "all" ? undefined : eq(reports.status, status))
    .orderBy(desc(reports.createdAt))
    .limit(limit);

  return rows;
}

export type ModerationActor = { id: string; handle: string };

/**
 * Append-only trail. Admin-written events start acknowledged (nobody needs to
 * tell the admin about their own click); curator events land in the inbox.
 */
export async function logModeration(input: {
  actor: ModerationActor;
  action: string;
  targetUserId?: string | null;
  targetHandle?: string;
  reason?: string;
  snapshot?: ModerationSnapshot | null;
  suspendedUntil?: Date | null;
  acknowledged?: boolean;
}): Promise<void> {
  try {
    await db()
      .insert(moderationLog)
      .values({
        actorUserId: input.actor.id,
        actorHandle: input.actor.handle,
        action: input.action,
        targetUserId: input.targetUserId ?? null,
        targetHandle: input.targetHandle ?? "",
        reason: input.reason ?? "",
        snapshot: input.snapshot ?? null,
        suspendedUntil: input.suspendedUntil ?? null,
        acknowledgedAt: input.acknowledged ? new Date() : null,
      });
  } catch (error) {
    // A missing log line must never undo the moderation action itself.
    console.error("[moderation] log write failed", error);
  }
}

/**
 * Bans a page by user id and closes its open reports and block requests in the
 * same transaction. The account keeps working, the public page stops
 * rendering and its uploads stop being served to visitors.
 */
export async function banProfileByUser(
  userId: string,
  reason: string,
  actor: ModerationActor,
): Promise<boolean> {
  return db().transaction(async (tx) => {
    const rows = await tx
      .update(profiles)
      .set({
        bannedAt: new Date(),
        banReason: reason || null,
        // A ban supersedes a pause; keeping both would make the UI ambiguous.
        suspendedAt: null,
        suspendReason: null,
        suspendUntil: null,
        suspendedBy: null,
      })
      .where(eq(profiles.userId, userId))
      .returning({ handle: profiles.handle });

    const target = rows[0];
    if (!target) return false;

    await tx
      .update(reports)
      .set({
        status: "resolved",
        resolvedAt: new Date(),
        resolvedBy: actor.id,
      })
      .where(
        and(
          eq(reports.profileUserId, userId),
          eq(reports.status, "open"),
        ),
      );

    await tx
      .update(banRequests)
      .set({
        status: "approved",
        resolvedAt: new Date(),
        resolvedBy: actor.id,
      })
      .where(
        and(
          eq(banRequests.profileUserId, userId),
          eq(banRequests.status, "open"),
        ),
      );

    await tx.insert(moderationLog).values({
      actorUserId: actor.id,
      actorHandle: actor.handle,
      action: "ban",
      targetUserId: userId,
      targetHandle: target.handle,
      reason,
      acknowledgedAt: new Date(),
    });

    return true;
  });
}

/** Admin entry point; resolves aliases before banning the page itself. */
export async function banProfileByHandle(
  handle: string,
  reason: string,
  actor: ModerationActor,
): Promise<boolean> {
  const owner = await getProfileOwner(handle);
  if (!owner) return false;
  return banProfileByUser(owner.userId, reason, actor);
}

export async function unbanProfileByHandle(
  handle: string,
  actor: ModerationActor,
): Promise<boolean> {
  const rows = await db()
    .update(profiles)
    .set({ bannedAt: null, banReason: null })
    .where(eq(profiles.handle, handle))
    .returning({ userId: profiles.userId, handle: profiles.handle });

  const target = rows[0];
  if (!target) return false;

  // An approved request used to stay "page blocked" in the curator panel even
  // after the admin lifted the ban. Mark it as unbanned so history matches the
  // live page state.
  await db()
    .update(banRequests)
    .set({
      status: "unbanned",
      resolvedAt: new Date(),
      resolvedBy: actor.id,
    })
    .where(
      and(
        eq(banRequests.profileUserId, target.userId),
        eq(banRequests.status, "approved"),
      ),
    );

  await logModeration({
    actor,
    action: "unban",
    targetUserId: target.userId,
    targetHandle: target.handle,
    acknowledged: true,
  });

  return true;
}

/**
 * Applies a pause. `until === null` is an indefinite admin pause; a date is a
 * curator pause that stops applying on its own.
 */
export async function pauseProfile(input: {
  userId: string;
  handle: string;
  reason: string;
  until: Date | null;
  actor: ModerationActor;
  snapshot?: ModerationSnapshot | null;
  acknowledged?: boolean;
}): Promise<boolean> {
  return db().transaction(async (tx) => {
    const rows = await tx
      .update(profiles)
      .set({
        suspendedAt: new Date(),
        suspendReason: input.reason || null,
        suspendUntil: input.until,
        suspendedBy: input.actor.id,
      })
      .where(eq(profiles.userId, input.userId))
      .returning({ handle: profiles.handle });

    const target = rows[0];
    if (!target) return false;

    await tx.insert(moderationLog).values({
      actorUserId: input.actor.id,
      actorHandle: input.actor.handle,
      action: "pause",
      targetUserId: input.userId,
      targetHandle: target.handle,
      reason: input.reason || "",
      snapshot: input.snapshot ?? null,
      suspendedUntil: input.until,
      acknowledgedAt: input.acknowledged ? new Date() : null,
    });

    return true;
  });
}

export async function unpauseProfile(input: {
  userId: string;
  actor: ModerationActor;
  acknowledged?: boolean;
}): Promise<boolean> {
  return db().transaction(async (tx) => {
    const rows = await tx
      .update(profiles)
      .set({
        suspendedAt: null,
        suspendReason: null,
        suspendUntil: null,
        suspendedBy: null,
      })
      .where(eq(profiles.userId, input.userId))
      .returning({ handle: profiles.handle });

    const target = rows[0];
    if (!target) return false;

    await tx.insert(moderationLog).values({
      actorUserId: input.actor.id,
      actorHandle: input.actor.handle,
      action: "unpause",
      targetUserId: input.userId,
      targetHandle: target.handle,
      acknowledgedAt: input.acknowledged ? new Date() : null,
    });

    return true;
  });
}

/** Drops an expired pause once the admin has seen the reminder. */
export async function clearPause(userId: string): Promise<void> {
  await db()
    .update(profiles)
    .set({
      suspendedAt: null,
      suspendReason: null,
      suspendUntil: null,
      suspendedBy: null,
    })
    .where(eq(profiles.userId, userId));
}

/** True when this page was paused by anyone within the repeat window. */
export async function wasPausedRecently(
  userId: string,
  windowMs: number,
): Promise<boolean> {
  const rows = await db()
    .select({ id: moderationLog.id })
    .from(moderationLog)
    .where(
      and(
        eq(moderationLog.targetUserId, userId),
        eq(moderationLog.action, "pause"),
        gt(moderationLog.createdAt, new Date(Date.now() - windowMs)),
      ),
    )
    .limit(1);

  return rows.length > 0;
}

/* ── block requests (curator → admin) ─────────────────────────────────── */

export async function requestBan(input: {
  userId: string;
  handle: string;
  reason: string;
  actor: ModerationActor;
}): Promise<"created" | "exists"> {
  const inserted = await db()
    .insert(banRequests)
    .values({
      profileUserId: input.userId,
      handle: input.handle,
      requestedBy: input.actor.id,
      reason: input.reason,
    })
    .onConflictDoNothing()
    .returning({ id: banRequests.id });

  if (!inserted.length) return "exists";

  await logModeration({
    actor: input.actor,
    action: "ban_request",
    targetUserId: input.userId,
    targetHandle: input.handle,
    reason: input.reason,
  });

  return "created";
}

export type AdminBanRequest = {
  id: string;
  profileUserId: string | null;
  handle: string;
  reason: string;
  status: string;
  createdAt: Date;
  requestedByHandle: string | null;
  resolvedAt: Date | null;
};

export async function listOpenBanRequests(): Promise<AdminBanRequest[]> {
  return db()
    .select({
      id: banRequests.id,
      profileUserId: banRequests.profileUserId,
      handle: banRequests.handle,
      reason: banRequests.reason,
      status: banRequests.status,
      createdAt: banRequests.createdAt,
      requestedByHandle: profiles.handle,
      resolvedAt: banRequests.resolvedAt,
    })
    .from(banRequests)
    .leftJoin(profiles, eq(profiles.userId, banRequests.requestedBy))
    .where(eq(banRequests.status, "open"))
    .orderBy(desc(banRequests.createdAt));
}

export async function listBanRequestsForUser(
  userId: string,
): Promise<AdminBanRequest[]> {
  return db()
    .select({
      id: banRequests.id,
      profileUserId: banRequests.profileUserId,
      handle: banRequests.handle,
      reason: banRequests.reason,
      status: banRequests.status,
      createdAt: banRequests.createdAt,
      requestedByHandle: profiles.handle,
      resolvedAt: banRequests.resolvedAt,
    })
    .from(banRequests)
    .leftJoin(profiles, eq(profiles.userId, banRequests.requestedBy))
    .where(eq(banRequests.requestedBy, userId))
    .orderBy(desc(banRequests.createdAt))
    .limit(20);
}

/** Approves a request by banning its page; the ban closes the request too. */
export async function approveBanRequest(
  id: string,
  actor: ModerationActor,
): Promise<boolean> {
  const rows = await db()
    .select({
      profileUserId: banRequests.profileUserId,
      handle: banRequests.handle,
      reason: banRequests.reason,
    })
    .from(banRequests)
    .where(and(eq(banRequests.id, id), eq(banRequests.status, "open")))
    .limit(1);

  const request = rows[0];
  if (!request?.profileUserId) return false;

  const banned = await banProfileByUser(
    request.profileUserId,
    request.reason,
    actor,
  );
  if (!banned) return false;

  await logModeration({
    actor,
    action: "ban_approved",
    targetUserId: request.profileUserId,
    targetHandle: request.handle,
    reason: request.reason,
    acknowledged: true,
  });

  return true;
}

export async function rejectBanRequest(
  id: string,
  actor: ModerationActor,
): Promise<boolean> {
  const rows = await db()
    .update(banRequests)
    .set({
      status: "rejected",
      resolvedAt: new Date(),
      resolvedBy: actor.id,
    })
    .where(and(eq(banRequests.id, id), eq(banRequests.status, "open")))
    .returning({
      profileUserId: banRequests.profileUserId,
      handle: banRequests.handle,
      reason: banRequests.reason,
    });

  const request = rows[0];
  if (!request) return false;

  await logModeration({
    actor,
    action: "ban_rejected",
    targetUserId: request.profileUserId,
    targetHandle: request.handle,
    reason: request.reason,
    acknowledged: true,
  });

  return true;
}

/* ── the +15 address slots perk ─────────────────────────────────────────── */

/** One-time only: the update matches while the bonus is still zero. */
export async function grantHandleBonus(
  userId: string,
  amount: number,
  actor: ModerationActor,
): Promise<"ok" | "already"> {
  const rows = await db()
    .update(profiles)
    .set({ handleBonus: amount })
    .where(and(eq(profiles.userId, userId), eq(profiles.handleBonus, 0)))
    .returning({ handle: profiles.handle });

  const target = rows[0];
  if (!target) return "already";

  await logModeration({
    actor,
    action: "views_bonus",
    targetUserId: userId,
    targetHandle: target.handle,
    reason: `+${amount}`,
  });

  return "ok";
}

export async function resetHandleBonusByHandle(
  handle: string,
  actor: ModerationActor,
): Promise<boolean> {
  const rows = await db()
    .update(profiles)
    .set({ handleBonus: 0 })
    .where(eq(profiles.handle, handle))
    .returning({ userId: profiles.userId });

  const target = rows[0];
  if (!target) return false;

  await logModeration({
    actor,
    action: "views_bonus_reset",
    targetUserId: target.userId,
    targetHandle: handle,
    acknowledged: true,
  });

  return true;
}

/* ── curator role ─────────────────────────────────────────────────────── */

export async function getUserRole(userId: string): Promise<string> {
  const rows = await db()
    .select({ role: users.role })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return rows[0]?.role ?? "user";
}

export async function setUserRole(
  userId: string,
  role: "user" | "curator",
): Promise<void> {
  await db().update(users).set({ role }).where(eq(users.id, userId));
}

export async function listCurators(): Promise<
  { userId: string; handle: string; email: string }[]
> {
  return db()
    .select({
      userId: users.id,
      handle: profiles.handle,
      email: users.email,
    })
    .from(users)
    .innerJoin(profiles, eq(profiles.userId, users.id))
    .where(eq(users.role, "curator"))
    .orderBy(users.email);
}

/** Admin action helper: a handle resolves to the account that owns it. */
export async function getAccountByHandle(
  handle: string,
): Promise<{ userId: string; handle: string; email: string } | null> {
  const rows = await db()
    .select({
      userId: profiles.userId,
      handle: profiles.handle,
      email: users.email,
    })
    .from(profiles)
    .innerJoin(users, eq(users.id, profiles.userId))
    .where(eq(profiles.handle, handle))
    .limit(1);

  return rows[0] ?? null;
}

/* ── the admin feed ─────────────────────────────────────────────────────── */

export type ModerationLogEntry = {
  id: string;
  actorHandle: string;
  action: string;
  targetUserId: string | null;
  targetHandle: string;
  reason: string;
  snapshot: ModerationSnapshot | null;
  suspendedUntil: Date | null;
  acknowledgedAt: Date | null;
  createdAt: Date;
};

export async function listModerationLog(
  limit = 60,
): Promise<ModerationLogEntry[]> {
  return db()
    .select({
      id: moderationLog.id,
      actorHandle: moderationLog.actorHandle,
      action: moderationLog.action,
      targetUserId: moderationLog.targetUserId,
      targetHandle: moderationLog.targetHandle,
      reason: moderationLog.reason,
      snapshot: moderationLog.snapshot,
      suspendedUntil: moderationLog.suspendedUntil,
      acknowledgedAt: moderationLog.acknowledgedAt,
      createdAt: moderationLog.createdAt,
    })
    .from(moderationLog)
    .orderBy(desc(moderationLog.createdAt))
    .limit(limit);
}

export async function listUnacknowledgedModerationLog(
  limit = 40,
): Promise<ModerationLogEntry[]> {
  return db()
    .select({
      id: moderationLog.id,
      actorHandle: moderationLog.actorHandle,
      action: moderationLog.action,
      targetUserId: moderationLog.targetUserId,
      targetHandle: moderationLog.targetHandle,
      reason: moderationLog.reason,
      snapshot: moderationLog.snapshot,
      suspendedUntil: moderationLog.suspendedUntil,
      acknowledgedAt: moderationLog.acknowledgedAt,
      createdAt: moderationLog.createdAt,
    })
    .from(moderationLog)
    .where(isNull(moderationLog.acknowledgedAt))
    .orderBy(desc(moderationLog.createdAt))
    .limit(limit);
}

export async function acknowledgeModerationLog(id: string): Promise<void> {
  await db()
    .update(moderationLog)
    .set({ acknowledgedAt: new Date() })
    .where(eq(moderationLog.id, id));
}

export async function acknowledgeAllModerationLog(): Promise<void> {
  await db()
    .update(moderationLog)
    .set({ acknowledgedAt: new Date() })
    .where(isNull(moderationLog.acknowledgedAt));
}

/** Pause counts per profile, for the repeat-offender hint. */
export async function getPauseCounts(): Promise<Record<string, number>> {
  const rows = await db()
    .select({
      userId: moderationLog.targetUserId,
      count: sql<number>`count(*)::int`,
    })
    .from(moderationLog)
    .where(eq(moderationLog.action, "pause"))
    .groupBy(moderationLog.targetUserId);

  const out: Record<string, number> = {};
  for (const row of rows) {
    if (row.userId) out[row.userId] = Number(row.count);
  }
  return out;
}

/** Total report count per profile, including closed ones. */
export async function getReportCounts(): Promise<Record<string, number>> {
  const rows = await db()
    .select({
      userId: reports.profileUserId,
      count: sql<number>`count(*)::int`,
    })
    .from(reports)
    .groupBy(reports.profileUserId);

  const out: Record<string, number> = {};
  for (const row of rows) {
    if (row.userId) out[row.userId] = Number(row.count);
  }
  return out;
}

/** Used by both panels: which pages already have an open block request. */
export async function getOpenBanRequestUserIds(): Promise<Set<string>> {
  const rows = await db()
    .select({ userId: banRequests.profileUserId })
    .from(banRequests)
    .where(eq(banRequests.status, "open"));

  return new Set(
    rows.map((row) => row.userId).filter((id): id is string => Boolean(id)),
  );
}

export async function getHandleBonusForUser(userId: string): Promise<number> {
  const rows = await db()
    .select({ handleBonus: profiles.handleBonus })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);

  return rows[0]?.handleBonus ?? 0;
}

/** Pages paused (by anyone) inside the repeat window. */
export async function getRecentlyPausedUserIds(
  windowMs: number,
): Promise<Set<string>> {
  const rows = await db()
    .select({ userId: moderationLog.targetUserId })
    .from(moderationLog)
    .where(
      and(
        eq(moderationLog.action, "pause"),
        gt(moderationLog.createdAt, new Date(Date.now() - windowMs)),
      ),
    )
    .groupBy(moderationLog.targetUserId);

  return new Set(
    rows.map((row) => row.userId).filter((id): id is string => Boolean(id)),
  );
}

/** Closes every open report for one page in a single click. */
export async function setReportsStatusForHandle(
  handle: string,
  status: "resolved" | "dismissed",
  actor: ModerationActor,
  acknowledged = true,
): Promise<number> {
  const rows = await db()
    .update(reports)
    .set({ status, resolvedAt: new Date(), resolvedBy: actor.id })
    .where(and(eq(reports.handle, handle), eq(reports.status, "open")))
    .returning({ id: reports.id, profileUserId: reports.profileUserId });

  if (!rows.length) return 0;

  await logModeration({
    actor,
    action: status === "resolved" ? "report_resolved" : "report_dismissed",
    targetUserId: rows[0].profileUserId,
    targetHandle: handle,
    reason: `${rows.length} report${rows.length === 1 ? "" : "s"}`,
    acknowledged,
  });

  return rows.length;
}

/** Admin badge grants live in the profile payload; they are server-owned. */
export async function grantBadgeByHandle(
  handle: string,
  badgeId: string,
): Promise<boolean> {
  // Do the merge in SQL: a read-modify-write here could overwrite a design
  // change the owner saved at the same moment.
  const rows = await db()
    .update(profiles)
    .set({
      data: sql`jsonb_set(
        ${profiles.data},
        '{grantedBadges}',
        (
          select coalesce(jsonb_agg(distinct v), '[]'::jsonb)
          from jsonb_array_elements_text(
            coalesce(${profiles.data} -> 'grantedBadges', '[]'::jsonb)
              || to_jsonb(${badgeId}::text)
          ) as t(v)
        )
      )`,
      updatedAt: new Date(),
    })
    .where(eq(profiles.handle, handle))
    .returning({ userId: profiles.userId });

  return rows.length > 0;
}

export async function revokeBadgeByHandle(
  handle: string,
  badgeId: string,
): Promise<boolean> {
  const rows = await db()
    .update(profiles)
    .set({
      data: sql`jsonb_set(
        ${profiles.data},
        '{grantedBadges}',
        (
          select coalesce(jsonb_agg(v), '[]'::jsonb)
          from jsonb_array_elements_text(
            coalesce(${profiles.data} -> 'grantedBadges', '[]'::jsonb)
          ) as t(v)
          where v <> ${badgeId}
        )
      )`,
      updatedAt: new Date(),
    })
    .where(eq(profiles.handle, handle))
    .returning({ userId: profiles.userId });

  return rows.length > 0;
}

/** Team tags are admin-issued and unlock the blue check. */
export async function grantTeamTagByHandle(
  handle: string,
  tag: string,
): Promise<boolean> {
  const rows = await db()
    .update(profiles)
    .set({
      data: sql`jsonb_set(
        ${profiles.data},
        '{teamTags}',
        (
          select coalesce(jsonb_agg(distinct v), '[]'::jsonb)
          from jsonb_array_elements_text(
            coalesce(${profiles.data} -> 'teamTags', '[]'::jsonb)
              || to_jsonb(${tag}::text)
          ) as t(v)
        )
      )`,
      updatedAt: new Date(),
    })
    .where(eq(profiles.handle, handle))
    .returning({ userId: profiles.userId });

  return rows.length > 0;
}

export async function revokeTeamTagByHandle(
  handle: string,
  tag: string,
): Promise<boolean> {
  const rows = await db()
    .update(profiles)
    .set({
      data: sql`jsonb_set(
        ${profiles.data},
        '{teamTags}',
        (
          select coalesce(jsonb_agg(v), '[]'::jsonb)
          from jsonb_array_elements_text(
            coalesce(${profiles.data} -> 'teamTags', '[]'::jsonb)
          ) as t(v)
          where v <> ${tag}
        )
      )`,
      updatedAt: new Date(),
    })
    .where(eq(profiles.handle, handle))
    .returning({ userId: profiles.userId });

  return rows.length > 0;
}

export async function setReportStatus(
  id: string,
  status: "resolved" | "dismissed",
  actor: ModerationActor,
  acknowledged = true,
): Promise<boolean> {
  const rows = await db()
    .update(reports)
    .set({ status, resolvedAt: new Date(), resolvedBy: actor.id })
    .where(eq(reports.id, id))
    .returning({
      handle: reports.handle,
      profileUserId: reports.profileUserId,
    });

  const target = rows[0];
  if (!target) return false;

  await logModeration({
    actor,
    action: status === "resolved" ? "report_resolved" : "report_dismissed",
    targetUserId: target.profileUserId,
    targetHandle: target.handle,
    acknowledged,
  });

  return true;
}
