"use client";

import Link from "next/link";
import { useTr } from "@/components/locale-provider";
import { ABUSE_EMAIL } from "@/lib/reports";

/**
 * Shown instead of a page an admin has hidden. The owner's data is untouched:
 * diffing the design would leak it, and restoring must bring everything back.
 * A pause is the lighter state; a block is the full stop.
 */
export function SuspendedProfile({
  handle,
  state = "blocked",
}: {
  handle: string;
  state?: "blocked" | "paused";
}) {
  const t = useTr();
  const paused = state === "paused";
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: paused
            ? "radial-gradient(60% 50% at 50% 40%, oklch(0.3 0.07 75 / 0.4), transparent 70%)"
            : "radial-gradient(60% 50% at 50% 40%, oklch(0.3 0.07 25 / 0.45), transparent 70%)",
        }}
      />

      <div className="relative w-full max-w-[440px] rounded-[32px] border border-line bg-white/5 p-8 text-center backdrop-blur-2xl">
        <p className="font-mono text-[11px] text-faint">r1x.lol/{handle}</p>
        <h1 className="mt-4 font-display text-[38px] font-semibold leading-[0.95] tracking-[-0.03em]">
          {paused ? t("paused") : t("unavailable")}
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-muted">
          {paused
            ? t("this page is temporarily paused. check back later.")
            : t("this page was suspended for breaking the rules.")}
        </p>

        {!paused && (
          <a
            href={`mailto:${ABUSE_EMAIL}?subject=${encodeURIComponent(
              `appeal: r1x.lol/${handle}`,
            )}`}
            className="shine grad-brand mt-6 inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-[14px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5"
          >
            {t("appeal by email")}
          </a>
        )}
        {!paused && (
          <p className="mt-2.5 font-mono text-[11px] text-faint">
            {ABUSE_EMAIL}
          </p>
        )}

        <Link
          href="/"
          className="mt-4 inline-block text-[12.5px] text-faint transition-colors hover:text-ink"
        >
          {t("back home")}
        </Link>
      </div>
    </main>
  );
}
