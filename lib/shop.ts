/**
 * The shop catalogue.
 *
 * Two kinds of product:
 *  - a one-time unlock (the r1x.lol badge under the public card), kept forever;
 *  - r1x pro, sold in fixed periods with no auto-renewal. A purchase only adds
 *    days to `profiles.data.proUntil`, so "expired" is just `proUntil < now` —
 *    no scheduler, no stored boolean to drift.
 *
 * Payment is not wired yet: the checkout actions flip the perk without charging
 * anything, and the UI says so out loud. When a real provider lands, the price
 * and the product ids should still come from here.
 */
export const BRANDING_REMOVAL = {
  id: "branding",
  /** Whole rubles. The UI formats it; nothing else does math on it. */
  priceRub: 159,
} as const;

export const PRO_PLANS = [
  { id: "pro30", days: 30, priceRub: 200 },
  { id: "pro90", days: 90, priceRub: 400 },
  { id: "pro365", days: 365, priceRub: 1200 },
] as const;

export type ProPlan = (typeof PRO_PLANS)[number];
export type ProPlanId = ProPlan["id"];

/** Server-side lookup: a client sends an id, never a number of days. */
export function proPlan(id: string): ProPlan | undefined {
  return PRO_PLANS.find((plan) => plan.id === id);
}

/** Rounded monthly equivalent, for the "~133 ₽/mo" label only. */
export function monthlyRub(plan: {
  days: number;
  priceRub: number;
}): number {
  return Math.round((plan.priceRub * 30) / plan.days);
}

export function formatRubles(value: number): string {
  return `${value} ₽`;
}
