import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { Preferences } from "@/components/preferences";
import { getSessionUser } from "@/lib/auth/session";
import { getLocale } from "@/lib/i18n-server";
import { tr } from "@/lib/i18n";

export const metadata = { title: "log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  // Already signed in? No reason to show the form again.
  if (await getSessionUser()) redirect("/dashboard");

  const { reset } = await searchParams;
  const locale = await getLocale();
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
          {t("log in")}
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-muted">
          {t("your page is where you left it.")}
        </p>

        <LoginForm
          notice={
            reset
              ? t("password updated — log in with the new one.")
              : undefined
          }
        />

        <div className="mt-6 border-t border-line pt-4 text-center">
          <p className="text-[11.5px] leading-relaxed text-faint">
            <a
              href="/privacy"
              className="transition-colors hover:text-ink/80"
            >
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
