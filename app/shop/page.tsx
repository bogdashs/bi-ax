import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Shop } from "@/components/shop";
import { getSessionUser } from "@/lib/auth/session";
import { getProfileForUser } from "@/lib/db/queries";
import { BRANDING_REMOVAL } from "@/lib/shop";
import { demoCheckoutEnabled } from "@/lib/shop/env";

export const metadata: Metadata = {
  title: "shop",
  // A private checkout, not a landing page: keep it out of search results.
  robots: { index: false, follow: false },
};

// The purchase state is per account, so the route is never cached.
export const dynamic = "force-dynamic";

export default async function ShopPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  let profile = null;
  try {
    profile = await getProfileForUser(user.id);
  } catch (error) {
    console.error("[shop] profile load failed", error);
  }

  // Nothing to sell before the page exists; the editor creates it.
  if (!profile) redirect("/dashboard");

  return (
    <Shop
      handle={profile.handle}
      name={profile.name}
      avatar={profile.avatar}
      hueA={profile.hueA}
      hueB={profile.hueB}
      brandingRemoved={profile.brandingRemoved === true}
      priceRub={BRANDING_REMOVAL.priceRub}
      proUntil={profile.proUntil ?? null}
      demoCheckout={demoCheckoutEnabled()}
    />
  );
}
