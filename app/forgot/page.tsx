import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotForm } from "@/components/auth/forgot-form";
import { tr } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { emailMode, smtpConfigured } from "@/lib/mail/config";

export const metadata = {
  title: "reset password",
  robots: { index: false, follow: false },
};

export default async function ForgotPage() {
  const locale = await getLocale();
  const t = (text: string) => tr(locale, text);
  const enabled = emailMode() === "smtp" && smtpConfigured();

  return (
    <AuthShell
      locale={locale}
      title={t("forgot password?")}
      subtitle={t("we'll email you a link to choose a new password.")}
    >
      <ForgotForm enabled={enabled} />
    </AuthShell>
  );
}
