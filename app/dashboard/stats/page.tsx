import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, Lock } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { StatsView } from "@/components/stats";
import { getSessionUser } from "@/lib/auth/session";
import { getDailyViewStatsForUser, getProfileForUser } from "@/lib/db/queries";
import { getTr } from "@/lib/i18n-server";
import { hasPro } from "@/lib/profile";
import { PRO_PLANS, formatRubles, monthlyRub } from "@/lib/shop";

export const metadata: Metadata = {
  title: "stats",
  // Private numbers, not a landing page.
  robots: { index: false, follow: false },
};

// The numbers change with every visit, so never cache the page.
export const dynamic = "force-dynamic";

export default async function StatsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const t = await getTr();

  let profile = null;
  try {
    profile = await getProfileForUser(user.id);
  } catch (error) {
    console.error("[stats] profile load failed", error);
  }

  if (!profile) redirect("/dashboard");

  const pro = hasPro(profile);
  let daily: { day: string; count: number }[] = [];
  if (pro) {
    try {
      daily = await getDailyViewStatsForUser(user.id, 365);
    } catch (error) {
      console.error("[stats] views load failed", error);
    }
  }

  const fromPerMonth = Math.min(...PRO_PLANS.map((plan) => monthlyRub(plan)));

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[820px] px-5 pb-16 pt-5">
      <header className="flex items-center gap-3">
        <Link
          href="/shop"
          aria-label={t("back to the shop")}
          className="grid size-10 shrink-0 place-items-center rounded-[14px] border border-line bg-ink/[0.04] text-muted transition-colors duration-200 hover:border-line-strong hover:text-ink"
        >
          <ChevronLeft className="size-[18px]" strokeWidth={2} />
        </Link>
        <Link
          href="/"
          className="font-display text-[18px] font-semibold tracking-[-0.02em]"
        >
          <BrandMark />
        </Link>
        <span className="ml-auto truncate font-mono text-[11px] text-faint">
          {profile.handle}
        </span>
      </header>

      <div className="mt-8">
        {pro ? (
          <StatsView daily={daily} totalViews={profile.views} />
        ) : (
          <section className="glass relative overflow-hidden rounded-[26px] p-6 md:p-8">
            <span className="grid size-11 place-items-center rounded-[14px] border border-line-strong bg-ink/[0.05] text-ink/80">
              <Lock className="size-5" strokeWidth={1.9} />
            </span>
            <h1 className="mt-4 max-w-[20ch] font-display text-[clamp(1.7rem,4.6vw,2.5rem)] font-semibold leading-[0.95] tracking-[-0.03em]">
              {t("stats are part of r1x pro")}
            </h1>
            <p className="mt-3 max-w-[42ch] text-[13.5px] leading-relaxed text-muted">
              {t(
                "see which days people actually open your page, and how the last year looks. the numbers are already being counted — pro just shows them.",
              )}
            </p>

            <ul className="mt-5 grid gap-2 text-[13px] text-muted sm:grid-cols-2">
              {[
                t("readers by day for 7, 30, 90 and 365 days"),
                t("best day and days with readers"),
                t("the r1x.lol badge disappears"),
                t("a supporter badge on your card"),
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-accent/70" />
                  {line}
                </li>
              ))}
            </ul>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/shop"
                className="shine grad-brand inline-flex rounded-full px-5 py-3 text-[13.5px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5"
              >
                {t("open the shop")}
              </Link>
              <span className="text-[12px] text-faint">
                {t("from {price} per month", {
                  price: formatRubles(fromPerMonth),
                })}
              </span>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
