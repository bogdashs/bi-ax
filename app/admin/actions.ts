"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { rateLimit } from "@/lib/auth/rate-limit";
import {
  adminPasswordConfigured,
  getAdminUser,
  isAdminUnlocked,
  lockAdmin,
  unlockAdmin,
  verifyAdminPassword,
} from "@/lib/auth/admin";
import {
  banProfileByHandle,
  grantBadgeByHandle,
  revokeBadgeByHandle,
  setReportStatus,
  suspendProfileByHandle,
  unbanProfileByHandle,
  unsuspendProfileByHandle,
} from "@/lib/db/queries";
import { BADGES } from "@/lib/badges";

const HANDLE_RE = /^[a-z0-9-]{3,20}$/;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Every action re-checks the session AND the extra password: a server action
 * is a public endpoint, so hiding the buttons in the UI is not access control.
 */
async function requireAdmin(): Promise<void> {
  const admin = await getAdminUser();
  if (!admin) throw new Error("not an admin");
  if (!(await isAdminUnlocked(admin))) throw new Error("admin is locked");
}

export type UnlockState = { error: string };

export async function unlockAdminAction(
  _prev: UnlockState,
  formData: FormData,
): Promise<UnlockState> {
  const admin = await getAdminUser();
  if (!admin) return { error: "not allowed." };
  if (!adminPasswordConfigured()) {
    return { error: "ADMIN_PASSWORD_HASH is not set in .env.local." };
  }

  const limit = rateLimit(`admin-unlock:${admin.id}`, 5, 15 * 60 * 1000);
  if (!limit.ok) {
    return { error: `too many attempts — try again in ${limit.retryIn}s.` };
  }

  const password = String(formData.get("password") ?? "");
  if (!password) return { error: "enter the admin password." };
  if (!verifyAdminPassword(password)) return { error: "wrong password." };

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
  revalidatePath(`/${handle}`);
  // The owner's dashboard shows the suspension notice.
  revalidatePath("/dashboard");
}

export async function banAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const handle = handleFrom(formData);
  if (!HANDLE_RE.test(handle)) return;

  const reason = String(formData.get("reason") ?? "")
    .trim()
    .slice(0, 200);

  await banProfileByHandle(handle, reason);
  refresh(handle);
}

export async function unbanAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const handle = handleFrom(formData);
  if (!HANDLE_RE.test(handle)) return;

  await unbanProfileByHandle(handle);
  refresh(handle);
}

export async function suspendAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const handle = handleFrom(formData);
  if (!HANDLE_RE.test(handle)) return;

  const reason = String(formData.get("reason") ?? "")
    .trim()
    .slice(0, 200);

  await suspendProfileByHandle(handle, reason);
  refresh(handle);
}

export async function unsuspendAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const handle = handleFrom(formData);
  if (!HANDLE_RE.test(handle)) return;

  await unsuspendProfileByHandle(handle);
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
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!UUID_RE.test(id)) return;
  if (status !== "resolved" && status !== "dismissed") return;

  await setReportStatus(id, status);
  revalidatePath("/admin");
}
