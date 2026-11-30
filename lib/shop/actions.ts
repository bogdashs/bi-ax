"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth/session";
import { getProfileForUser, setBrandingRemovalForUser } from "@/lib/db/queries";

export type ShopResult =
  | { ok: true; enabled: boolean }
  | { ok: false; error: string };

/**
 * Demo checkout: flips the perk without taking money.
 *
 * The session is the boundary, not the UI — hiding the button is cosmetic, and
 * a server action can be called directly. The profile must exist too, because
 * the perk is a field of the page payload.
 */
export async function setBrandingRemovalAction(
  enabled: boolean,
): Promise<ShopResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const profile = await getProfileForUser(user.id);
  if (!profile) return { ok: false, error: "no page yet" };

  const saved = await setBrandingRemovalForUser(user.id, enabled);
  if (!saved) return { ok: false, error: "no page yet" };

  revalidatePath("/shop");
  revalidatePath("/dashboard");
  revalidatePath("/me");
  revalidatePath(`/${profile.handle}`);

  return { ok: true, enabled };
}
