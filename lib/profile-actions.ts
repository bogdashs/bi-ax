"use server";

import { revalidatePath } from "next/cache";
import { getDemo } from "@/lib/demos";
import { mergeProfile, type BiaProfile } from "@/lib/profile";
import { inspectUsername, normalizeUsername } from "@/lib/username";
import {
  isUniqueViolation,
  addHandleForUser,
  getAliasesForUser,
  getHandleBonusForUser,
  getHandleForUser,
  removeHandleForUser,
  saveProfileForUser,
} from "@/lib/db/queries";
import { getSessionUser } from "@/lib/auth/session";
import { MAX_HANDLES } from "@/lib/username";

export type SaveResult = { error: string };

/**
 * Persists the editor payload for the signed-in user. The handle is re-checked
 * here: the client-side field is a hint, not a security boundary.
 */
export async function saveProfileAction(
  input: BiaProfile,
): Promise<SaveResult> {
  const user = await getSessionUser();
  if (!user) return { error: "session expired — log in again." };

  // Never trust the shape of the payload: backfill anything missing.
  const profile = mergeProfile(input);
  const handle = normalizeUsername(profile.handle);

  const verdict = inspectUsername(handle);
  if (verdict.status !== "checking") return { error: verdict.message };
  if (getDemo(handle)) {
    return { error: "this name belongs to a demo page — pick another one." };
  }

  // Only addresses the account owns may appear in the card, and a renamed
  // primary follows its new name instead of silently vanishing.
  try {
    const previous = await getHandleForUser(user.id);
    if (previous && previous !== handle) {
      profile.cardHandles = profile.cardHandles.map((item) =>
        item === previous ? handle : item,
      );
    }
    const owned = new Set([handle, ...(await getAliasesForUser(user.id))]);
    profile.cardHandles = profile.cardHandles.filter((item) =>
      owned.has(item),
    );
  } catch (error) {
    console.error("[profile] card handle cleanup failed", error);
  }

  try {
    await saveProfileForUser(user.id, handle, { ...profile, handle });
    // The editor is a client component rendered from the dashboard RSC. Without
    // this, going back from /<handle> restores a cached dashboard payload from
    // before the edit and the whole design looks reset (and the next autosave
    // would overwrite the server copy with that stale payload).
    revalidatePath("/dashboard");
    revalidatePath(`/${handle}`);
    return { error: "" };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: `r1x.lol/${handle} is already taken.` };
    }
    console.error("[profile] save failed", error);
    return { error: "couldn't save — try again." };
  }
}

/** Claims one more address for the signed-in account (max MAX_HANDLES total). */
export async function addHandleAction(raw: string): Promise<SaveResult> {
  const user = await getSessionUser();
  if (!user) return { error: "session expired — log in again." };

  const handle = normalizeUsername(raw);
  const verdict = inspectUsername(handle);
  if (verdict.status !== "checking") return { error: verdict.message };
  if (getDemo(handle)) {
    return { error: "this name belongs to a demo page — pick another one." };
  }

  try {
    const result = await addHandleForUser(user.id, handle);
    if (result === "limit") {
      const limit = MAX_HANDLES + (await getHandleBonusForUser(user.id));
      return { error: `you can claim up to ${limit} usernames.` };
    }
    if (result === "primary") {
      return { error: "this is already your address." };
    }
    if (result === "taken") {
      return { error: `r1x.lol/${handle} is already taken.` };
    }

    revalidatePath(`/${handle}`);
    revalidatePath("/dashboard");
    return { error: "" };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: `r1x.lol/${handle} is already taken.` };
    }
    console.error("[profile] alias add failed", error);
    return { error: "couldn't save — try again." };
  }
}

/** Releases an alias. The primary address cannot be removed from here. */
export async function removeHandleAction(raw: string): Promise<SaveResult> {
  const user = await getSessionUser();
  if (!user) return { error: "session expired — log in again." };

  const handle = normalizeUsername(raw);
  if (!handle) return { error: "couldn't remove that address." };

  try {
    const removed = await removeHandleForUser(user.id, handle);
    if (!removed) return { error: "couldn't remove that address." };

    revalidatePath(`/${handle}`);
    revalidatePath("/dashboard");
    return { error: "" };
  } catch (error) {
    console.error("[profile] alias remove failed", error);
    return { error: "couldn't remove that address." };
  }
}
