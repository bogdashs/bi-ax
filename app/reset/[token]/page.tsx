import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetForm } from "@/components/auth/reset-form";
import { getAccountById } from "@/lib/db/queries";
import { tr } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { tokenFingerprint, verifyAuthToken } from "@/lib/auth/tokens";

export const metadata = {
  title: "new password",
  robots: { index: false, follow: false },
};

/**
 * The link is checked here as well as in the action. A used link changes the
 * password, which changes the fingerprint, so reopening it lands on the
 * "expired" card instead of a form that would fail on submit.
 */
export default async function ResetPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const locale = await getLocale();
  const t = (text: string) => tr(locale, text);

  const payload = verifyAuthToken(token, "reset");
  let valid = false;

  if (payload) {
    try {
      const account = await getAccountById(payload.userId);
      valid = Boolean(
        account &&
          payload.fingerprint &&
          tokenFingerprint(account.passwordHash) === payload.fingerprint,
      );
    } catch (error) {
      console.error("[auth] reset page lookup failed", error);
    }
  }

  if (!valid) {
    return (
      <AuthShell
        locale={locale}
        title={t("this link is invalid or has expired.")}
        subtitle={t("request a new one — it only takes a minute.")}
      >
        <Link
          href="/forgot"
          className="shine grad-brand mt-7 flex w-full items-center justify-center rounded-full px-5 py-3.5 text-[14px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5"
        >
          {t("request a new link")}
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      locale={locale}
      title={t("new password")}
      subtitle={t("pick something you haven't used before.")}
    >
      <ResetForm token={token} />
    </AuthShell>
  );
}
