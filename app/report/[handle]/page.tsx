import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { BrandMark } from "@/components/brand-mark";
import { notFound } from "next/navigation";
import { getTr } from "@/lib/i18n-server";
import { getProfileOwner } from "@/lib/db/queries";
import { getDemo } from "@/lib/demos";
import { pauseActive } from "@/lib/moderation";
import {
  ABUSE_EMAIL,
  REPORT_DETAILS_MAX,
  REPORT_REASONS,
} from "@/lib/reports";
import { normalizeUsername, RESERVED_USERNAMES } from "@/lib/username";

export const metadata: Metadata = { title: "report" };

// The target can be banned or renamed between page loads.
export const dynamic = "force-dynamic";

type Params = Promise<{ handle: string }>;
type Search = Promise<{ sent?: string; error?: string }>;

const ERRORS: Record<string, string> = {
  limit: "too many reports from this address — try again later.",
  reason: "pick a reason.",
  missing: "this page doesn't exist (anymore).",
  banned: "this page is already unavailable.",
  demo: "this is an official demo page — email us instead.",
  save: "couldn't save the report — try again.",
  captcha: "captcha check failed — try again.",
};

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col justify-center px-6 py-16">
      <Link
        href="/"
        className="font-display text-[18px] font-semibold tracking-[-0.02em] text-ink"
      >
        <BrandMark />
      </Link>
      {children}
    </main>
  );
}

export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const t = await getTr();
  const { handle } = await params;
  const { sent, error } = await searchParams;
  let clean = handle;
  try {
    clean = decodeURIComponent(handle);
  } catch {
    /* malformed encoding falls through to the validation below */
  }
  clean = normalizeUsername(clean);

  if (!/^[a-z0-9-]{3,20}$/.test(clean) || RESERVED_USERNAMES.has(clean)) {
    notFound();
  }

  if (getDemo(clean)) {
    return (
      <Shell>
        <h1 className="mt-10 font-display text-[34px] font-semibold leading-[0.95] tracking-[-0.03em]">
          {t("official page")}
        </h1>
        <p className="mt-4 text-[14px] leading-relaxed text-muted">
          r1x.lol/{clean} — {t("this is one of our demo pages.")}{" "}
          <a
            href={`mailto:${ABUSE_EMAIL}`}
            className="text-accent hover:underline"
          >
            {ABUSE_EMAIL}
          </a>
          .
        </p>
        <Link
          href={`/${clean}`}
          className="mt-6 text-[12.5px] text-faint transition-colors hover:text-ink/80"
        >
          {t("back to the page")}
        </Link>
      </Shell>
    );
  }

  const owner = await getProfileOwner(clean).catch(() => null);
  const ownerPaused = owner ? pauseActive(owner) : false;

  if (!owner || owner.bannedAt || ownerPaused) {
    return (
      <Shell>
        <h1 className="mt-10 font-display text-[34px] font-semibold leading-[0.95] tracking-[-0.03em]">
          {t("can't report this")}
        </h1>
        <p className="mt-4 text-[14px] leading-relaxed text-muted">
          {owner?.bannedAt || ownerPaused
            ? t("this page is already unavailable.")
            : t("this page doesn't exist (anymore).")}
        </p>
        <Link
          href="/"
          className="mt-6 text-[12.5px] text-faint transition-colors hover:text-ink/80"
        >
          {t("back home")}
        </Link>
      </Shell>
    );
  }

  if (sent === "1") {
    return (
      <Shell>
        <h1 className="mt-10 font-display text-[34px] font-semibold leading-[0.95] tracking-[-0.03em]">
          {t("report sent")}
        </h1>
        <p className="mt-4 text-[14px] leading-relaxed text-muted">
          {t("thanks — we'll look at r1x.lol/{handle}. if it's urgent, write to", {
            handle: clean,
          })}{" "}
          <a
            href={`mailto:${ABUSE_EMAIL}`}
            className="text-accent hover:underline"
          >
            {ABUSE_EMAIL}
          </a>
          .
        </p>
        <Link
          href={`/${clean}`}
          className="mt-6 text-[12.5px] text-faint transition-colors hover:text-ink/80"
        >
          {t("back to the page")}
        </Link>
      </Shell>
    );
  }

  const errorText = error ? t(ERRORS[error] ?? ERRORS.save) : "";
  // The widget is a plain script tag: this page stays a normal HTML form and
  // never needs the app bundle. Without a site key (development) it is skipped
  // and the route skips the check for the same reason.
  const captchaSitekey = process.env.NEXT_PUBLIC_SMARTCAPTCHA_SITEKEY;

  return (
    <Shell>
      <h1 className="mt-10 font-display text-[34px] font-semibold leading-[0.95] tracking-[-0.03em]">
        {t("report @{handle}", { handle: clean })}
      </h1>
      <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
        {t(
          "tell us what's wrong. reports are anonymous unless you're signed in.",
        )}
      </p>

      <form
        action="/api/report"
        method="post"
        className="glass mt-6 rounded-[24px] p-6"
      >
        <input type="hidden" name="handle" value={clean} />

        <label className="block">
          <span className="mb-1.5 block text-[11px] font-medium tracking-[0.01em] text-faint">
            {t("reason")}
          </span>
          <select
            name="reason"
            defaultValue="spam"
            required
            className="w-full rounded-[12px] border border-line bg-[#0b1220] px-3 py-2.5 text-[13px] text-ink outline-none transition-colors focus:border-accent/50"
          >
            {REPORT_REASONS.map((item) => (
              <option key={item.id} value={item.id}>
                {t(item.label)}
              </option>
            ))}
          </select>
        </label>

        <label className="mt-3 block">
          <span className="mb-1.5 block text-[11px] font-medium tracking-[0.01em] text-faint">
            {t("details (optional)")}
          </span>
          <textarea
            name="details"
            rows={5}
            maxLength={REPORT_DETAILS_MAX}
            placeholder={t("links, screenshots, what happened…")}
            className="w-full resize-none rounded-[12px] border border-line bg-white/5 px-3 py-2.5 text-[13px] leading-relaxed text-ink outline-none transition-colors placeholder:text-faint focus:border-accent/50"
          />
        </label>

        {captchaSitekey && (
          <>
            <Script
              src="https://smartcaptcha.yandexcloud.net/captcha.js"
              strategy="afterInteractive"
            />
            <div className="smart-captcha mt-4" data-sitekey={captchaSitekey} />
          </>
        )}

        {errorText && (
          <p role="alert" className="mt-3 text-[12.5px] text-err">
            {errorText}
          </p>
        )}

        <button
          type="submit"
          className="shine grad-brand mt-5 flex w-full items-center justify-center rounded-full px-5 py-3.5 text-[14px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5"
        >
          {t("send report")}
        </button>

        <p className="mt-3 text-center text-[11px] leading-relaxed text-faint">
          {t("false reports are ignored. urgent?")}{" "}
          <a
            href={`mailto:${ABUSE_EMAIL}`}
            className="text-muted hover:text-ink"
          >
            {ABUSE_EMAIL}
          </a>
        </p>
      </form>

      <Link
        href="/abuse"
        className="mt-4 text-center text-[12px] text-faint transition-colors hover:text-ink/80"
      >
        {t("abuse and copyright")}
      </Link>

      <Link
        href={`/${clean}`}
        className="mt-5 text-center text-[12.5px] text-faint transition-colors hover:text-ink/80"
      >
        {t("back to the page")}
      </Link>
    </Shell>
  );
}
