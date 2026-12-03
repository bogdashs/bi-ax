"use client";

import Link from "next/link";
import { useTr } from "@/components/locale-provider";
import { PRO_PLANS, formatRubles, monthlyRub } from "@/lib/shop";

/**
 * The three pro periods, priced. Used on the landing and on `/pricing`; the
 * payment provider's review needs the numbers to be visible without signing in,
 * so this component never hides behind an account.
 */
export function PriceCards({ withAction = false }: { withAction?: boolean }) {
  const t = useTr();

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {PRO_PLANS.map((plan) => {
        // The middle period is the one most people pick; mark it quietly.
        const featured = plan.id === "pro90";
        return (
          <div
            key={plan.id}
            className={`relative flex flex-col rounded-[20px] border p-4 transition-colors duration-200 ${
              featured
                ? "border-accent/50 bg-accent/[0.07]"
                : "border-line bg-ink/[0.03]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] text-muted">
                {t("{days} days", { days: plan.days })}
              </span>
              {featured && (
                <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-medium text-accent">
                  {t("best value")}
                </span>
              )}
            </div>

            <p className="mt-2.5 font-display text-[clamp(1.6rem,3vw,2rem)] font-semibold leading-none tracking-[-0.02em]">
              {formatRubles(plan.priceRub)}
            </p>
            <p className="mt-1.5 font-mono text-[10.5px] text-faint">
              ≈ {formatRubles(monthlyRub(plan))} {t("per month")}
            </p>

            {withAction && (
              <Link
                href="/shop"
                className={`mt-4 inline-flex items-center justify-center rounded-full px-4 py-2.5 text-[12.5px] font-semibold transition-colors duration-200 ${
                  featured
                    ? "shine grad-brand text-white hover:-translate-y-0.5"
                    : "border border-line-strong text-ink/85 hover:bg-white/5"
                }`}
              >
                {t("choose")}
              </Link>
            )}
          </div>
        );
      })}
    </div>
  );
}
