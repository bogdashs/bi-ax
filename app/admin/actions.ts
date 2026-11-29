"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { rateLimit } from "@/lib/auth/rate-limit";
import {
  adminPasswordConfigured,
  getAdminUser,
  isAdminEmail,
  isAdminUnlocked,
  lockAdmin,
  moderationActor,
  unlockAdmin,
  verifyAdminPassword,
} from "@/lib/auth/admin";
import {
  acknowledgeAllModerationLog,
  acknowledgeModerationLog,
  approveBanRequest,
  banProfileByHandle,
  clearPause,
  getAccountByHandle,
  getProfileOwner,
  grantBadgeByHandle,
  grantTeamTagByHandle,
  logModeration,
  pauseProfile,
  rejectBanRequest,
  resetHandleBonusByHandle,
  revokeBadgeByHandle,
  revokeTeamTagByHandle,
  setReportsStatusForHandle,
  setUserRole,
  unbanProfileByHandle,
  unpauseProfile,
} from "@/lib/db/queries";
import { BADGES } from "@/lib/badges";
import { TEAM_TAG_RE } from "@/lib/profile";
import { getTr } from "@/lib/i18n-server";

const HANDLE_RE = /^[a-z0-9-]{3,20}$/;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Every action re-checks the session AND the extra password: a server action
 * is a public endpoint, so hiding the buttons in the UI is not access control.
 */
async function requireAdmin(): Promise<{
  id: string;
  email: string;
}> {
  const admin = await getAdminUser();
  if (!admin) throw new Error("not an admin");
  if (!(await isAdminUnlocked(admin))) throw new Error("admin is locked");
  return admin;
}

export type UnlockState = { error: string };

export async function unlockAdminAction(
  _prev: UnlockState,
  formData: FormData,
): Promise<UnlockState> {
  const t = await getTr();
  const admin = await getAdminUser();
  if (!admin) return { error: t("not allowed.") };
  if (!adminPasswordConfigured()) {
    return { error: t("ADMIN_PASSWORD_HASH is not set in .env.local.") };
  }

  const limit = rateLimit(`admin-unlock:${admin.id}`, 5, 15 * 60 * 1000);
  if (!limit.ok) {
    return { error: t("too many attempts — try again in {seconds}s.", { seconds: limit.retryIn }) };
  }

  const password = String(formData.get("password") ?? "");
  if (!password) return { error: t("enter the admin password.") };
  if (!verifyAdminPassword(password)) return { error: t("wrong password.") };

  await unlockAdmin(admin);
  revalidatePath("/admin");
  redirect("/admin");
}

export async function lockAdminAction(): Promise<void> {
  await lockAdmin();
  revalidatePath("/admin");
  redirect("/admin");
}

function handleFrom(formData: FormData): string {
  return String(formData.get("handle") ?? "")
    .trim()
    .toLowerCase();
}

function refresh(handle: string) {
  revalidatePath("/admin");
  revalidatePath("/mod");
  revalidatePath(`/${handle}`);
  // The owner's dashboard shows the suspension notice.
  revalidatePath("/dashboard");
}

export async function banAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();

  const handle = handleFrom(formData);
  if (!HANDLE_RE.test(handle)) return;

  const reason = String(formData.get("reason") ?? "")
    .trim()
    .slice(0, 200);

  await banProfileByHandle(handle, reason, await moderationActor(admin));
  refresh(handle);
}

export async function unbanAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();

  const handle = handleFrom(formData);
  if (!HANDLE_RE.test(handle)) return;

  await unbanProfileByHandle(handle, await moderationActor(admin));
  refresh(handle);
}

/** An admin pause is indefinite: no `suspendUntil`, unlike a curator pause. */
export async function suspendAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();

  const handle = handleFrom(formData);
  if (!HANDLE_RE.test(handle)) return;

  const owner = await getProfileOwner(handle);
  if (!owner) return;

  const reason = String(formData.get("reason") ?? "")
    .trim()
    .slice(0, 200);

  await pauseProfile({
    userId: owner.userId,
    handle: owner.handle,
    reason,
    until: null,
    actor: await moderationActor(admin),
    acknowledged: true,
  });
  refresh(handle);
}

export async function unsuspendAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();

  const handle = handleFrom(formData);
  if (!HANDLE_RE.test(handle)) return;

  const owner = await getProfileOwner(handle);
  if (!owner) return;

  await unpauseProfile({
    userId: owner.userId,
    actor: await moderationActor(admin),
    acknowledged: true,
  });
  refresh(handle);
}

export async function grantTeamTagAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const handle = handleFrom(formData);
  const tag = String(formData.get("tag") ?? "")
    .trim()
    .toLowerCase();
  if (!HANDLE_RE.test(handle)) return;
  if (!TEAM_TAG_RE.test(tag)) return;

  await grantTeamTagByHandle(handle, tag);
  refresh(handle);
}

export async function revokeTeamTagAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const handle = handleFrom(formData);
  const tag = String(formData.get("tag") ?? "")
    .trim()
    .toLowerCase();
  if (!HANDLE_RE.test(handle)) return;
  if (!TEAM_TAG_RE.test(tag)) return;

  await revokeTeamTagByHandle(handle, tag);
  refresh(handle);
}

export async function grantBadgeAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const handle = handleFrom(formData);
  const badgeId = String(formData.get("badge") ?? "");
  if (!HANDLE_RE.test(handle)) return;
  if (!BADGES.some((badge) => badge.id === badgeId)) return;

  await grantBadgeByHandle(handle, badgeId);
  refresh(handle);
}

export async function revokeBadgeAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const handle = handleFrom(formData);
  const badgeId = String(formData.get("badge") ?? "");
  if (!HANDLE_RE.test(handle)) return;
  if (!BADGES.some((badge) => badge.id === badgeId)) return;

  await revokeBadgeByHandle(handle, badgeId);
  refresh(handle);
}

export async function reportStatusAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();

  const handle = handleFrom(formData);
  const status = String(formData.get("status") ?? "");
  if (!HANDLE_RE.test(handle)) return;
  if (status !== "resolved" && status !== "dismissed") return;

  await setReportsStatusForHandle(
    handle,
    status,
    await moderationActor(admin),
    true,
  );
  revalidatePath("/admin");
  revalidatePath("/mod");
}

/* ── roles ──────────────────────────────────────────────────────────────── */

export async function setRoleAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();

  const handle = handleFrom(formData);
  const role = String(formData.get("role") ?? "");
  if (!HANDLE_RE.test(handle)) return;
  if (role !== "user" && role !== "curator") return;

  const account = await getAccountByHandle(handle);
  if (!account) return;

  // Admins get their rights from the environment; a stored role must never
  // suggest that one can demote the operator from the panel.
  if (isAdminEmail(account.email)) return;

  await setUserRole(account.userId, role);
  await logModeration({
    actor: await moderationActor(admin),
    action: role === "curator" ? "role_granted" : "role_revoked",
    targetUserId: account.userId,
    targetHandle: account.handle,
    acknowledged: true,
  });

  revalidatePath("/admin");
  revalidatePath("/mod");
  revalidatePath("/dashboard");
}

/* ── curator inbox ────────────────────────────────────────────────────── */

export async function acknowledgeLogAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!UUID_RE.test(id)) return;

  await acknowledgeModerationLog(id);
  revalidatePath("/admin");
}

export async function acknowledgeAllLogAction(): Promise<void> {
  await requireAdmin();
  await acknowledgeAllModerationLog();
  revalidatePath("/admin");
}

export async function approveBanRequestAction(
  formData: FormData,
): Promise<void> {
  const admin = await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!UUID_RE.test(id)) return;

  await approveBanRequest(id, await moderationActor(admin));
  revalidatePath("/admin");
  revalidatePath("/mod");
}

export async function rejectBanRequestAction(
  formData: FormData,
): Promise<void> {
  const admin = await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!UUID_RE.test(id)) return;

  await rejectBanRequest(id, await moderationActor(admin));
  revalidatePath("/admin");
  revalidatePath("/mod");
}

export async function resetHandleBonusAction(
  formData: FormData,
): Promise<void> {
  const admin = await requireAdmin();

  const handle = handleFrom(formData);
  if (!HANDLE_RE.test(handle)) return;

  await resetHandleBonusByHandle(handle, await moderationActor(admin));
  refresh(handle);
}

/** Clears a pause whose 24 hours are over once the admin has seen it. */
export async function dismissExpiredPauseAction(
  formData: FormData,
): Promise<void> {
  const admin = await requireAdmin();

  const handle = handleFrom(formData);
  if (!HANDLE_RE.test(handle)) return;

  const owner = await getProfileOwner(handle);
  if (!owner?.suspendedAt || !owner.suspendUntil) return;
  if (owner.suspendUntil.getTime() > Date.now()) return;

  await clearPause(owner.userId);
  await logModeration({
    actor: await moderationActor(admin),
    action: "pause_expired_seen",
    targetUserId: owner.userId,
    targetHandle: owner.handle,
    acknowledged: true,
  });
  refresh(owner.handle);
}
