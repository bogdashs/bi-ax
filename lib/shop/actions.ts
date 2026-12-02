"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth/session";
import {
  clearProForUser,
  extendProForUser,
  getProfileForUser,
  setBrandingRemovalForUser,
} from "@/lib/db/queries";
import { forgetPro } from "@/lib/entitlements";
import { proPlan } from "@/lib/shop";
import { demoCheckoutEnabled } from "@/lib/shop/env";

export type ShopResult =
  | { ok: true; enabled: boolean }
  | { ok: false; error: string };

export type ProResult =
  | { ok: true; proUntil: string }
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
  if (!demoCheckoutEnabled()) {
    return { ok: false, error: "checkout is not live yet" };
  }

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

/**
 * Buys (demo) or extends one pro period. Days come from the server catalogue,
 * so a crafted call cannot grant itself a decade, and the database adds them to
 * `max(now, proUntil)` in one statement.
 */
export async function activateProAction(planId: string): Promise<ProResult> {
  if (!demoCheckoutEnabled()) {
    return { ok: false, error: "checkout is not live yet" };
  }

  const plan = proPlan(planId);
  if (!plan) return { ok: false, error: "unknown plan" };

  const user = await getSessionUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const profile = await getProfileForUser(user.id);
  if (!profile) return { ok: false, error: "no page yet" };

  const proUntil = await extendProForUser(user.id, plan.days);
  if (!proUntil) return { ok: false, error: "no page yet" };

  // Uploads read pro through a short cache; make the new limits visible now.
  forgetPro(user.id);

  revalidatePath("/shop");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/stats");
  revalidatePath("/me");
  revalidatePath(`/${profile.handle}`);

  return { ok: true, proUntil };
}

/** Demo-only undo: end the paid period now, no refund flow exists yet. */
export async function endProAction(): Promise<ShopResult> {
  if (!demoCheckoutEnabled()) {
    return { ok: false, error: "checkout is not live yet" };
  }

  const user = await getSessionUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const profile = await getProfileForUser(user.id);
  if (!profile) return { ok: false, error: "no page yet" };

  const saved = await clearProForUser(user.id);
  if (!saved) return { ok: false, error: "no page yet" };

  forgetPro(user.id);

  revalidatePath("/shop");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/stats");
  revalidatePath("/me");
  revalidatePath(`/${profile.handle}`);

  return { ok: true, enabled: false };
}
