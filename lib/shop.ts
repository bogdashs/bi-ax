/**
 * The shop catalogue.
 *
 * One item for now: pay once to hide the "made with r1x.lol" line under the
 * public card. Payment is not wired yet — the checkout action flips the flag
 * without charging anything, and the UI says so out loud. When a real provider
 * lands, the price and the product id should still come from here.
 */
export const BRANDING_REMOVAL = {
  id: "branding",
  /** Whole rubles. The UI formats it; nothing else does math on it. */
  priceRub: 159,
} as const;

export function formatRubles(value: number): string {
  return `${value} ₽`;
}
