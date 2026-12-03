import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type { BiaProfile } from "../profile";
import type { ModerationSnapshot } from "../moderation";

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Always stored lowercased by the app. */
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    emailVerified: boolean("email_verified").notNull().default(false),
    /** Proof of the registration consent; null for accounts made before it. */
    consentAt: timestamp("consent_at", { withTimezone: true }),
    consentVersion: text("consent_version"),
    /**
     * "user" or "curator". Admins are not stored here: they come from
     * ADMIN_EMAILS, so losing a curator row can never lock the operator out.
     */
    role: text("role").notNull().default("user"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
);

export const sessions = pgTable(
  "sessions",
  {
    /** SHA-256 of the cookie token, never the token itself. */
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("sessions_user_idx").on(table.userId)],
);

export const profiles = pgTable(
  "profiles",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Public address: r1x.lol/<handle>, unique across all accounts. */
    handle: text("handle").notNull().unique(),
    /**
     * The whole editor payload as JSON. Keeping it in one column means new
     * editor switches do not need a migration; mergeProfile() backfills.
     */
    data: jsonb("data").$type<BiaProfile>().notNull(),
    /**
     * Real, server-counted views: one per accepted client per rolling 24h.
     * The counter is buffered and flushed in batches; `data.views` is a legacy
     * editor field and is deliberately not trusted for the public counter.
     */
    views: integer("views").notNull().default(0),
    /**
     * Extra address slots a curator can take for their own page. The column
     * keeps its legacy `views_bonus` name so the perk swap needs no migration;
     * it is never added to the real view counter any more.
     */
    handleBonus: integer("views_bonus").notNull().default(0),
    /** Set by an admin; a banned profile renders the suspension page. */
    bannedAt: timestamp("banned_at", { withTimezone: true }),
    banReason: text("ban_reason"),
    /** Temporarily hidden: the public page pauses, but the account stays live. */
    suspendedAt: timestamp("suspended_at", { withTimezone: true }),
    suspendReason: text("suspend_reason"),
    /** Null = an admin paused the page indefinitely; a date = it expires by itself. */
    suspendUntil: timestamp("suspend_until", { withTimezone: true }),
    /** Who applied the pause (a curator, or the admin). */
    suspendedBy: uuid("suspended_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("profiles_handle_idx").on(table.handle)],
);

/**
 * Every handle the account owns. The primary handle is also stored on
 * `profiles.handle` (the public address used in metadata and copy), while extra
 * aliases live here and open the same profile. Keeping the primary in this
 * table too gives one unique index for every claim — an alias can never race
 * with a registration for the same name.
 */
export const profileHandles = pgTable(
  "profile_handles",
  {
    handle: text("handle").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** True for the address shown as the profile's main handle. */
    isPrimary: boolean("is_primary").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("profile_handles_user_idx").on(table.userId),
    uniqueIndex("profile_handles_primary_idx")
      .on(table.userId)
      .where(sql`${table.isPrimary}`),
  ],
);

/**
 * One row per counted visitor per profile per rolling 24 hours. `view_key` is
 * the SHA-256 of the single-use render token; the unique index makes that token
 * spendable exactly once. `viewed_on` is the UTC day the page was rendered.
 *
 * The column keeps its legacy `visitor_key` name so no migration is needed.
 * It stores the token hash, not the network/user-agent dedupe hash: neither
 * address nor UA is written to the database.
 */
export const profileViews = pgTable(
  "profile_views",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    profileUserId: uuid("profile_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    viewKey: text("visitor_key").notNull(),
    viewedOn: date("viewed_on").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("profile_views_unique_idx").on(
      table.profileUserId,
      table.viewKey,
      table.viewedOn,
    ),
    index("profile_views_profile_idx").on(table.profileUserId),
  ],
);

/**
 * Same per-view log as `profileViews`, for seeded demo pages that have no
 * account row. The legacy `visitor_key` column now holds the render-token hash;
 * the unique index makes a token spendable once per demo and day.
 */
export const demoViews = pgTable(
  "demo_views",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    viewKey: text("visitor_key").notNull(),
    viewedOn: date("viewed_on").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("demo_views_unique_idx").on(
      table.slug,
      table.viewKey,
      table.viewedOn,
    ),
    index("demo_views_slug_idx").on(table.slug),
  ],
);

/**
 * Short-lived email codes. The code itself is never stored: `code_hash` is an
 * argon2id hash of the six digits, and `attempts` caps guessing.
 */
export const emailCodes = pgTable(
  "email_codes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Always lowercased by the app. */
    email: text("email").notNull(),
    /** "register" now; leaves room for password reset later. */
    purpose: text("purpose").notNull().default("register"),
    codeHash: text("code_hash").notNull(),
    attempts: integer("attempts").notNull().default(0),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("email_codes_email_purpose_idx").on(
      table.email,
      table.purpose,
    ),
    index("email_codes_expires_idx").on(table.expiresAt),
  ],
);

/**
 * Abuse reports submitted from a public profile. `handle` is a snapshot: the
 * owner may rename the page before an admin gets to it.
 */
export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    handle: text("handle").notNull(),
    profileUserId: uuid("profile_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    reporterUserId: uuid("reporter_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    /** One of REPORT_REASONS in lib/reports.ts. */
    reason: text("reason").notNull(),
    details: text("details").notNull().default(""),
    /** "open" | "resolved" | "dismissed" */
    status: text("status").notNull().default("open"),
    /** Who closed it and when; both null while it is open. */
    resolvedBy: uuid("resolved_by").references(() => users.id, {
      onDelete: "set null",
    }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("reports_status_idx").on(table.status),
    index("reports_handle_idx").on(table.handle),
  ],
);

/**
 * A curator cannot block a page; they file a request and the admin decides.
 * The partial unique index guarantees at most one open request per page.
 */
export const banRequests = pgTable(
  "ban_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    profileUserId: uuid("profile_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    /** Snapshot: the owner may rename before the admin gets to it. */
    handle: text("handle").notNull(),
    requestedBy: uuid("requested_by").references(() => users.id, {
      onDelete: "set null",
    }),
    reason: text("reason").notNull().default(""),
    /** "open" | "approved" | "rejected" | "unbanned" */
    status: text("status").notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    resolvedBy: uuid("resolved_by").references(() => users.id, {
      onDelete: "set null",
    }),
  },
  (table) => [
    index("ban_requests_status_idx").on(table.status),
    index("ban_requests_profile_idx").on(table.profileUserId),
    uniqueIndex("ban_requests_open_idx")
      .on(table.profileUserId)
      .where(sql`${table.status} = 'open'`),
  ],
);

/**
 * One row per moderation action, for two jobs: the admin feed ("a curator
 * paused @x") and the repeat-offender hint on a profile ("paused 3 times").
 * `snapshot` is the page as it looked when the pause happened.
 */
export const moderationLog = pgTable(
  "moderation_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorUserId: uuid("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    /** Kept after the account is gone, so the trail stays readable. */
    actorHandle: text("actor_handle").notNull().default(""),
    action: text("action").notNull(),
    targetUserId: uuid("target_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    targetHandle: text("target_handle").notNull().default(""),
    reason: text("reason").notNull().default(""),
    snapshot: jsonb("snapshot").$type<ModerationSnapshot | null>(),
    /** Set for pauses; null for admin pauses and every other action. */
    suspendedUntil: timestamp("suspended_until", { withTimezone: true }),
    /** Null until the admin has seen this event in the inbox. */
    acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("moderation_log_created_idx").on(table.createdAt),
    index("moderation_log_target_idx").on(table.targetUserId),
  ],
);

export type UserRow = typeof users.$inferSelect;
export type ProfileRow = typeof profiles.$inferSelect;
export type ProfileHandleRow = typeof profileHandles.$inferSelect;
export type ReportRow = typeof reports.$inferSelect;
export type BanRequestRow = typeof banRequests.$inferSelect;
export type ModerationLogRow = typeof moderationLog.$inferSelect;
export type EmailCodeRow = typeof emailCodes.$inferSelect;
export type ProfileViewRow = typeof profileViews.$inferSelect;
export type DemoViewRow = typeof demoViews.$inferSelect;
