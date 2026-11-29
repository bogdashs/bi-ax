/**
 * Shared moderation rules. Kept outside the DB layer because both the public
 * pages (is this pause still running?) and the panels (what may a curator
 * do?) need the same answers.
 */

/** A curator's pause always ends by itself after 24 hours. */
export const MOD_PAUSE_MS = 24 * 60 * 60 * 1000;

/** Guardian cap: one compromised curator session cannot clear the site. */
export const MOD_ACTIONS_PER_HOUR = 15;

/** Once per account, a curator may add this many address slots to their page. */
export const MOD_HANDLE_BONUS = 15;

/** How far back a second pause on the same page counts as a repeat. */
export const MOD_REPEAT_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * `suspendUntil === null` means an admin paused the page indefinitely. A pause
 * with a deadline is live until that moment and then simply stops applying —
 * no cron job and no cleanup write are needed.
 */
export function pauseActive(
  row: { suspendedAt: Date | null; suspendUntil?: Date | null },
  now = Date.now(),
): boolean {
  if (!row.suspendedAt) return false;
  if (!row.suspendUntil) return true;
  return row.suspendUntil.getTime() > now;
}

/** The page was paused and the deadline has passed; it renders normally. */
export function pauseExpired(
  row: { suspendedAt: Date | null; suspendUntil?: Date | null },
  now = Date.now(),
): boolean {
  return (
    Boolean(row.suspendedAt) &&
    Boolean(row.suspendUntil) &&
    (row.suspendUntil as Date).getTime() <= now
  );
}

/**
 * Evidence captured when a curator hides a page. The owner can rewrite the
 * whole card a minute later, so the log keeps the version that was reported.
 */
export type ModerationSnapshot = {
  handle: string;
  name: string;
  role: string;
  bio: string;
  avatar: string;
  photo: string;
  links: { label: string; url: string }[];
  takenAt: string;
};

export type ModerationAction =
  | "pause"
  | "unpause"
  | "ban"
  | "unban"
  | "ban_request"
  | "ban_approved"
  | "ban_rejected"
  | "ban_cancelled"
  | "report_resolved"
  | "report_dismissed"
  | "views_bonus"
  | "views_bonus_reset"
  | "role_granted"
  | "role_revoked"
  | "pause_expired_seen"
  | "rate_limited";

/** Human labels for the admin feed; unknown ids fall back to the raw value. */
export const MODERATION_LABELS: Record<string, string> = {
  pause: "paused a page",
  unpause: "restored a page",
  ban: "blocked a page",
  unban: "unblocked a page",
  ban_request: "asked for a block",
  ban_approved: "approved a block",
  ban_rejected: "rejected a block",
  ban_cancelled: "withdrew a block request",
  report_resolved: "marked a report handled",
  report_dismissed: "dismissed a report",
  views_bonus: "took the +15 address slots",
  views_bonus_reset: "reset an address-slot bonus",
  role_granted: "made someone a curator",
  role_revoked: "removed curator rights",
  pause_expired_seen: "saw an expired pause",
  rate_limited: "hit the action limit",
};

export function moderationLabel(action: string): string {
  return MODERATION_LABELS[action] ?? action;
}
