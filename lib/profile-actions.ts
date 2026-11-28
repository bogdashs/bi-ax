"use server";

import { revalidatePath } from "next/cache";
import { getDemo } from "@/lib/demos";
import { mergeProfile, type BiaProfile } from "@/lib/profile";
import { inspectUsername, normalizeUsername } from "@/lib/username";
import {
  isUniqueViolation,
  saveProfileForUser,
} from "@/lib/db/queries";
import { getSessionUser } from "@/lib/auth/session";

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
      return { error: `bi.ax/${handle} is already taken.` };
    }
    console.error("[profile] save failed", error);
    return { error: "couldn't save — try again." };
  }
}
