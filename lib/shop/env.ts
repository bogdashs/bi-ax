/**
 * Whether the shop may hand out perks without money.
 *
 * There is no payment provider yet, so the checkout is a demo: it flips the
 * flag and the UI says so. This switch is what stops that demo from becoming
 * "pro is free for everyone" the day a payment provider is wired — set
 * `SHOP_DEMO_CHECKOUT=0` in production and the buttons stop working while the
 * server actions keep refusing the call. Default is on, so development and the
 * current deployment behave exactly as before.
 *
 * Kept out of `lib/shop.ts` because that module is imported by the client
 * component; this file is only read on the server.
 */
export function demoCheckoutEnabled(): boolean {
  const flag = process.env.SHOP_DEMO_CHECKOUT;
  if (flag === undefined) return true;
  return flag === "1" || flag.toLowerCase() === "true";
}
