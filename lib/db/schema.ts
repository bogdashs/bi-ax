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
    /** Public address: bi.ax/<handle>, unique across all accounts. */
    handle: text("handle").notNull().unique(),
    /**
     * The whole editor payload as JSON. Keeping it in one column means new
     * editor switches do not need a migration; mergeProfile() backfills.
     */
    data: jsonb("data").$type<BiaProfile>().notNull(),
    /**
     * Real, server-counted views. `data.views` is a legacy editor field and is
     * deliberately not trusted for the public counter.
     */
    views: integer("views").notNull().default(0),
    /** Set by an admin; a banned profile renders the suspension page. */
    bannedAt: timestamp("banned_at", { withTimezone: true }),
    banReason: text("ban_reason"),
    /** Temporarily hidden: the public page pauses, but the account stays live. */
    suspendedAt: timestamp("suspended_at", { withTimezone: true }),
    suspendReason: text("suspend_reason"),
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
 * One row per visitor per profile per day. `visitor_key` is a salted hash of
 * IP + user agent + date — enough to dedupe refreshes without storing either.
 */
export const profileViews = pgTable(
  "profile_views",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    profileUserId: uuid("profile_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    visitorKey: text("visitor_key").notNull(),
    viewedOn: date("viewed_on").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("profile_views_unique_idx").on(
      table.profileUserId,
      table.visitorKey,
      table.viewedOn,
    ),
    index("profile_views_profile_idx").on(table.profileUserId),
  ],
);

/**
 * Same daily-dedupe idea as `profileViews`, but for the seeded demo pages,
 * which have no account row. One row per visitor per demo per day.
 */
export const demoViews = pgTable(
  "demo_views",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    visitorKey: text("visitor_key").notNull(),
    viewedOn: date("viewed_on").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("demo_views_unique_idx").on(
      table.slug,
      table.visitorKey,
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
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("reports_status_idx").on(table.status),
    index("reports_handle_idx").on(table.handle),
  ],
);

export type UserRow = typeof users.$inferSelect;
export type ProfileRow = typeof profiles.$inferSelect;
export type ProfileHandleRow = typeof profileHandles.$inferSelect;
export type ReportRow = typeof reports.$inferSelect;
export type EmailCodeRow = typeof emailCodes.$inferSelect;
export type ProfileViewRow = typeof profileViews.$inferSelect;
export type DemoViewRow = typeof demoViews.$inferSelect;
