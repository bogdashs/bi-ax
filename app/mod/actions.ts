"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getModeratorUser, moderationActor } from "@/lib/auth/admin";
import { rateLimit } from "@/lib/auth/rate-limit";
import {
  getProfileByHandle,
  getProfileOwner,
  grantViewsBonus,
  logModeration,
  pauseProfile,
  requestBan,
  setReportsStatusForHandle,
  unpauseProfile,
  wasPausedRecently,
} from "@/lib/db/queries";
import {
  MOD_ACTIONS_PER_HOUR,
  MOD_PAUSE_MS,
  MOD_REPEAT_WINDOW_MS,
  MOD_VIEWS_BONUS,
  pauseActive,
  type ModerationSnapshot,
} from "@/lib/moderation";
import { mergeProfile } from "@/lib/profile";

const HANDLE_RE = /^[a-z0-9-]{3,20}$/;

/** Every action re-reads the role: a demoted moderator cannot reuse a tab. */
async function requireModerator() {
  const user = await getModeratorUser();
  if (!user) throw new Error("not a moderator");
  return user;
}

function text(formData: FormData, key: string, max: number): string {
  return String(formData.get(key) ?? "")
    .trim()
    .slice(0, max);
}

function handleFrom(formData: FormData): string {
  return text(formData, "handle", 20).toLowerCase();
}

function back(notice: string): never {
  redirect(`/mod?notice=${encodeURIComponent(notice)}`);
}

function refresh(handle?: string) {
  revalidatePath("/mod");
  revalidatePath("/admin");
  revalidatePath("/dashboard");
  if (handle) revalidatePath(`/${handle}`);
}

/** One shared bucket: pauses, restores and block requests all count. */
async function chargeAction(
  actorId: string,
  handle: string,
): Promise<boolean> {
  const limit = rateLimit(`mod-action:${actorId}`, MOD_ACTIONS_PER_HOUR, 3_600_000);
  if (limit.ok) return true;

  await logModeration({
    actor: { id: actorId, handle },
    action: "rate_limited",
    reason: `more than ${MOD_ACTIONS_PER_HOUR} actions in an hour`,
  });
  return false;
}

function snapshotFrom(
  handle: string,
  data: Awaited<ReturnType<typeof getProfileByHandle>>,
): ModerationSnapshot | null {
  if (!data) return null;
  const profile = mergeProfile(data.profile);
  return {
    handle,
    name: profile.name,
    role: profile.role,
    bio: profile.bio,
    avatar: profile.avatar,
    photo: profile.photo,
    links: profile.links.map((link) => ({
      label: link.label,
      url: link.url,
    })),
    takenAt: new Date().toISOString(),
  };
}

/**
 * A moderator's pause lasts 24 hours and always lands in the admin inbox.
 * Pausing the same page twice within the window turns into a block request:
 * otherwise a moderator could keep a page down forever, 24 hours at a time.
 */
export async function modPauseAction(formData: FormData): Promise<void> {
  const mod = await requireModerator();
  const actor = await moderationActor(mod);

  const handle = handleFrom(formData);
  if (!HANDLE_RE.test(handle)) back("missing");

  const owner = await getProfileOwner(handle);
  if (!owner || owner.bannedAt) back("unavailable");

  if (pauseActive(owner)) back("already-paused");

  const reason = text(formData, "reason", 300);
  if (!reason) back("reason");

  if (await wasPausedRecently(owner.userId, MOD_REPEAT_WINDOW_MS)) {
    if (!(await chargeAction(mod.id, actor.handle))) back("limit");
    const result = await requestBan({
      userId: owner.userId,
      handle: owner.handle,
      reason,
      actor,
    });
    refresh(owner.handle);
    back(result === "created" ? "requested" : "request-exists");
  }

  if (!(await chargeAction(mod.id, actor.handle))) back("limit");

  const stored = await getProfileByHandle(owner.handle);

  const done = await pauseProfile({
    userId: owner.userId,
    handle: owner.handle,
    reason,
    until: new Date(Date.now() + MOD_PAUSE_MS),
    actor,
    snapshot: snapshotFrom(owner.handle, stored),
  });

  if (!done) back("unavailable");

  refresh(owner.handle);
  back("paused");
}

/** A moderator may lift a moderator pause, never an indefinite admin one. */
export async function modUnpauseAction(formData: FormData): Promise<void> {
  const mod = await requireModerator();
  const actor = await moderationActor(mod);

  const handle = handleFrom(formData);
  if (!HANDLE_RE.test(handle)) back("missing");

  const owner = await getProfileOwner(handle);
  if (!owner) back("unavailable");
  if (!owner.suspendedAt) back("not-paused");
  if (owner.suspendUntil === null) back("admin-pause");

  if (!(await chargeAction(mod.id, actor.handle))) back("limit");

  const done = await unpauseProfile({ userId: owner.userId, actor });
  if (!done) back("unavailable");

  refresh(owner.handle);
  back("restored");
}

export async function modRequestBanAction(formData: FormData): Promise<void> {
  const mod = await requireModerator();
  const actor = await moderationActor(mod);

  const handle = handleFrom(formData);
  if (!HANDLE_RE.test(handle)) back("missing");

  const owner = await getProfileOwner(handle);
  if (!owner || owner.bannedAt) back("unavailable");

  const reason = text(formData, "reason", 300);
  if (!reason) back("reason");

  if (!(await chargeAction(mod.id, actor.handle))) back("limit");

  const result = await requestBan({
    userId: owner.userId,
    handle: owner.handle,
    reason,
    actor,
  });

  refresh(owner.handle);
  back(result === "created" ? "requested" : "request-exists");
}

export async function modReportStatusAction(formData: FormData): Promise<void> {
  const mod = await requireModerator();
  const actor = await moderationActor(mod);

  const handle = handleFrom(formData);
  const status = text(formData, "status", 12);
  if (!HANDLE_RE.test(handle)) back("missing");
  if (status !== "resolved" && status !== "dismissed") back("missing");

  await setReportsStatusForHandle(handle, status, actor, false);
  refresh(handle);
  back(status === "resolved" ? "report-handled" : "report-dismissed");
}

/** One-time perk. The real counter is untouched. */
export async function modViewsBonusAction(): Promise<void> {
  const mod = await requireModerator();
  const actor = await moderationActor(mod);

  const result = await grantViewsBonus(mod.id, MOD_VIEWS_BONUS, actor);
  refresh(actor.handle);
  back(result === "ok" ? "bonus" : "bonus-taken");
}
