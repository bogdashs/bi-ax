import { and, desc, eq, gt, isNull, lt, sql } from "drizzle-orm";
import type { BiaProfile } from "@/lib/profile";
import { MAX_HANDLES } from "@/lib/username";
import { db } from "./client";
import {
  demoViews,
  emailCodes,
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
  /** Owner and the authoritative server-side view counter. */
  userId: string;
  views: number;
};

export async function getProfileByHandle(
  handle: string,
): Promise<ProfileLookup | null> {
  const primary = await db()
    .select({
      userId: profiles.userId,
      data: profiles.data,
      views: profiles.views,
      bannedAt: profiles.bannedAt,
      banReason: profiles.banReason,
      suspendedAt: profiles.suspendedAt,
      suspendReason: profiles.suspendReason,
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
          data: profiles.data,
          views: profiles.views,
          bannedAt: profiles.bannedAt,
          banReason: profiles.banReason,
          suspendedAt: profiles.suspendedAt,
          suspendReason: profiles.suspendReason,
        })
        .from(profileHandles)
        .innerJoin(profiles, eq(profiles.userId, profileHandles.userId))
        .where(eq(profileHandles.handle, handle))
        .limit(1)
    )[0];

  if (!row) return null;

  return {
    profile: row.data,
    bannedAt: row.bannedAt,
    banReason: row.banReason,
    suspendedAt: row.suspendedAt,
    suspendReason: row.suspendReason,
    userId: row.userId,
    views: row.views,
  };
}

export async function getProfileForUser(
  userId: string,
): Promise<BiaProfile | null> {
  const rows = await db()
    .select({ data: profiles.data, views: profiles.views })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);

  const row = rows[0];
  return row ? { ...row.data, views: row.views } : null;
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
 * the count, so an account owns at most MAX_HANDLES names.
 */
export async function addHandleForUser(
  userId: string,
  handle: string,
): Promise<"ok" | "taken" | "limit" | "primary"> {
  return db().transaction(async (tx) => {
    const [profile] = await tx
      .select({ handle: profiles.handle })
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .limit(1);

    if (!profile) return "primary";
    if (profile.handle === handle) return "primary";

    const owned = await tx
      .select({ handle: profileHandles.handle })
      .from(profileHandles)
      .where(eq(profileHandles.userId, userId));

    if (owned.length >= MAX_HANDLES) return "limit";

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

  return rows[0]?.views ?? 0;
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
      return rows[0]?.views ?? 0;
    }

    const rows = await tx
      .update(profiles)
      .set({ views: sql`${profiles.views} + 1` })
      .where(eq(profiles.userId, input.userId))
      .returning({ views: profiles.views });

    return rows[0]?.views ?? 0;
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
        data: { ...data, handle, grantedBadges: [] },
      })
      .onConflictDoUpdate({
        target: profiles.userId,
        set: {
          handle,
          // Badge grants are admin-owned. Keep the stored array instead of the
          // editor's copy (which may be stale) without clobbering the design.
          data: sql`jsonb_set(${payload}::jsonb, '{grantedBadges}', coalesce(${profiles.data} -> 'grantedBadges', '[]'::jsonb))`,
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
} | null> {
  const primary = await db()
    .select({
      userId: profiles.userId,
      handle: profiles.handle,
      bannedAt: profiles.bannedAt,
      suspendedAt: profiles.suspendedAt,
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
    })
    .from(profileHandles)
    .innerJoin(profiles, eq(profiles.userId, profileHandles.userId))
    .where(eq(profileHandles.handle, handle))
    .limit(1);

  return alias[0] ?? null;
}

/** Media route guard: hidden pages must not serve their uploads publicly. */
export async function getProfileModerationByUser(
  userId: string,
): Promise<{ bannedAt: Date | null; suspendedAt: Date | null } | null> {
  const rows = await db()
    .select({
      bannedAt: profiles.bannedAt,
      suspendedAt: profiles.suspendedAt,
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
  bannedAt: Date | null;
  banReason: string | null;
  suspendedAt: Date | null;
  suspendReason: string | null;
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
      bannedAt: profiles.bannedAt,
      banReason: profiles.banReason,
      suspendedAt: profiles.suspendedAt,
      suspendReason: profiles.suspendReason,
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
};

export async function listOpenReports(): Promise<AdminReport[]> {
  return db()
    .select({
      id: reports.id,
      handle: reports.handle,
      reason: reports.reason,
      details: reports.details,
      status: reports.status,
      createdAt: reports.createdAt,
    })
    .from(reports)
    .where(eq(reports.status, "open"))
    .orderBy(desc(reports.createdAt));
}

/**
 * Bans a page by handle and closes its open reports in the same transaction.
 * The account keeps working, the public page stops rendering and its uploads
 * stop being served to visitors.
 */
export async function banProfileByHandle(
  handle: string,
  reason: string,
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
      })
      .where(eq(profiles.handle, handle))
      .returning({ userId: profiles.userId });

    if (!rows.length) return false;

    await tx
      .update(reports)
      .set({ status: "resolved" })
      .where(and(eq(reports.handle, handle), eq(reports.status, "open")));

    return true;
  });
}

export async function unbanProfileByHandle(handle: string): Promise<boolean> {
  const rows = await db()
    .update(profiles)
    .set({ bannedAt: null, banReason: null })
    .where(eq(profiles.handle, handle))
    .returning({ userId: profiles.userId });

  return rows.length > 0;
}

export async function suspendProfileByHandle(
  handle: string,
  reason: string,
): Promise<boolean> {
  const rows = await db()
    .update(profiles)
    .set({ suspendedAt: new Date(), suspendReason: reason || null })
    .where(eq(profiles.handle, handle))
    .returning({ userId: profiles.userId });

  return rows.length > 0;
}

export async function unsuspendProfileByHandle(
  handle: string,
): Promise<boolean> {
  const rows = await db()
    .update(profiles)
    .set({ suspendedAt: null, suspendReason: null })
    .where(eq(profiles.handle, handle))
    .returning({ userId: profiles.userId });

  return rows.length > 0;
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

export async function setReportStatus(
  id: string,
  status: "resolved" | "dismissed",
): Promise<void> {
  await db().update(reports).set({ status }).where(eq(reports.id, id));
}
