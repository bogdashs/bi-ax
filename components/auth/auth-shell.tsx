import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { Preferences } from "@/components/preferences";
import { tr, type Locale } from "@/lib/i18n";

/**
 * Shared card for the small auth flows (forgot / reset / delete). The login
 * and register pages predate it and keep their own markup; new pages use this
 * so the three flows cannot drift apart.
 */
export function AuthShell({
  locale,
  title,
  subtitle,
  children,
}: {
  locale: Locale;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const t = (text: string) => tr(locale, text);

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-5 py-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(55% 45% at 50% 35%, oklch(0.34 0.1 255 / 0.55), transparent 70%)",
        }}
      />

      <div className="relative w-full max-w-[400px] rounded-[32px] border border-line bg-white/5 p-7 backdrop-blur-2xl">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="font-display text-[18px] font-semibold tracking-[-0.02em] text-ink"
          >
            <BrandMark />
          </Link>
          <Preferences />
        </div>

        <h1 className="mt-8 font-display text-[36px] font-semibold leading-[0.92] tracking-[-0.03em]">
          {title}
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-muted">{subtitle}</p>

        {children}

        <div className="mt-6 border-t border-line pt-4 text-center">
          <p className="text-[11.5px] leading-relaxed text-faint">
            <a href="/privacy" className="transition-colors hover:text-ink/80">
              {t("privacy")}
            </a>
            {" · "}
            <a href="/terms" className="transition-colors hover:text-ink/80">
              {t("terms")}
            </a>
          </p>
        </div>

        <Link
          href="/"
          className="mt-4 block text-center text-[12.5px] text-faint transition-colors hover:text-ink/80"
        >
          {t("back home")}
        </Link>
      </div>
    </main>
  );
}
