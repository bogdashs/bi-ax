import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/register-form";
import { Preferences } from "@/components/preferences";
import { getSessionUser } from "@/lib/auth/session";
import { tr } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { emailMode } from "@/lib/mail/config";
import { inspectUsername, normalizeUsername } from "@/lib/username";

export const metadata = { title: "claim your name" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ u?: string }>;
}) {
  const { u } = await searchParams;
  // Registering again while signed in would only create a second account.
  if (await getSessionUser()) redirect("/dashboard");

  const preset = typeof u === "string" ? normalizeUsername(u) : "";
  // Prefill only values that pass the local rules; the field re-checks anyway.
  const defaultHandle =
    inspectUsername(preset).status === "checking" ? preset : "";
  const locale = await getLocale();
  const t = (text: string) => tr(locale, text);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col justify-center px-6 py-16">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="font-display text-[18px] font-semibold tracking-[-0.02em] text-ink"
        >
          <BrandMark />
        </Link>
        <Preferences />
      </div>

      <h1 className="mt-10 font-display text-[clamp(2.4rem,7vw,3.4rem)] font-semibold leading-[0.9] tracking-[-0.03em]">
        {t("claim your name")}
      </h1>

      <p className="mt-4 text-[15px] leading-relaxed text-muted">
        {t("one page, one link. email and password, then the editor.")}
      </p>

      <div className="glass mt-8 rounded-[24px] p-6">
        <RegisterForm defaultHandle={defaultHandle} emailMode={emailMode()} />
      </div>

      <p className="mt-6 text-center text-[11.5px] leading-relaxed text-faint">
        {t("by registering you accept the")}{" "}
        <Link href="/terms" className="text-ink/70 hover:text-ink">
          {t("terms")}
        </Link>{" "}
        {t("and the")}{" "}
        <Link href="/privacy" className="text-ink/70 hover:text-ink">
          {t("privacy")}
        </Link>
        .
      </p>
    </main>
  );
}
