import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { PriceCards } from "@/components/price-cards";
import { SiteHeader } from "@/components/site-header";
import { getTr } from "@/lib/i18n-server";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "pricing",
  description:
    "r1x pro: what it includes, what each period costs, and how payment works.",
};

/**
 * Public prices. The shop itself needs an account, but a payment provider's
 * review (and anyone comparing plans) must be able to read the tariffs without
 * signing in, so this page is plain and indexable.
 */
export default async function PricingPage() {
  const t = await getTr();

  const perks = [
    t("the r1x.lol badge disappears"),
    t("stats for 7, 30, 90 and 365 days"),
    t("a supporter badge on your card"),
    t("six pinned badges instead of four"),
    t("3 GiB of media and files up to 100 MB"),
    t("no auto-renewal — top it up when you want"),
  ];

  const terms = [
    t("pay by card — the plan starts right after the payment is confirmed"),
    t("no auto-renewal: the period ends by itself and nothing is charged"),
    t("refunds: the full amount before activation, unused days after"),
    t("the receipt goes to your email or phone"),
  ];

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-[min(1040px,calc(100%-2rem))] pb-20 pt-8 md:pt-14">
        <h1 className="font-display text-[clamp(2.4rem,6vw,4rem)] font-semibold leading-[0.9] tracking-[-0.035em]">
          {t("tariffs and prices")}
        </h1>
        <p className="mt-4 max-w-[54ch] text-[14.5px] leading-relaxed text-ink/70">
          {t(
            "the page and the editor stay free. r1x pro is the paid part: stats, a supporter badge and more room for media.",
          )}
        </p>

        <div className="mt-8">
          <PriceCards withAction />
        </div>
        <p className="mt-3 text-[12px] text-faint">
          {t("prices are in rubles and include taxes.")}
        </p>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_1fr]">
          <section className="glass rounded-[26px] p-6 md:p-8">
            <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em]">
              {t("what you get")}
            </h2>
            <ul className="mt-4 space-y-2.5 text-[13px] text-ink/75">
              {perks.map((perk) => (
                <li key={perk} className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-accent/80"
                    strokeWidth={2.4}
                  />
                  {perk}
                </li>
              ))}
            </ul>
          </section>

          <section className="glass rounded-[26px] p-6 md:p-8">
            <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em]">
              {t("how payment works")}
            </h2>
            <ul className="mt-4 space-y-2.5 text-[13px] text-ink/75">
              {terms.map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-accent/70" />
                  {line}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[11.5px] leading-relaxed text-faint">
              {t(
                "the payment provider is being connected — until it is live, the shop can switch pro on without charging.",
              )}
            </p>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-faint">
          <Link href="/shop" className="text-muted transition-colors hover:text-ink">
            {t("open the shop")}
          </Link>
          <Link href="/offer" className="transition-colors hover:text-ink">
            {t("offer")}
          </Link>
          <Link href="/terms" className="transition-colors hover:text-ink">
            {t("terms")}
          </Link>
          <Link href="/privacy" className="transition-colors hover:text-ink">
            {t("privacy")}
          </Link>
        </div>

        <p className="mt-6 text-[11.5px] leading-relaxed text-faint">
          {LEGAL.operatorName} · {LEGAL.operatorStatus} · ИНН{" "}
          {LEGAL.operatorInn}
        </p>
      </main>
    </>
  );
}
