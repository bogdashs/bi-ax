import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { DeleteRequestForm } from "@/components/auth/delete-request-form";
import { getSessionUser } from "@/lib/auth/session";
import { tr } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { emailMode, smtpConfigured } from "@/lib/mail/config";

export const metadata = {
  title: "delete account",
  robots: { index: false, follow: false },
};

export default async function DeleteAccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const locale = await getLocale();
  const t = (text: string) => tr(locale, text);
  const enabled = emailMode() === "smtp" && smtpConfigured();

  return (
    <AuthShell
      locale={locale}
      title={t("delete your account")}
      subtitle={t("the email link is the last confirmation. nothing is removed until you open it.")}
    >
      <ul className="mt-6 list-disc space-y-1.5 pl-5 text-[12.5px] leading-relaxed text-muted">
        <li>{t("your public page and its links")}</li>
        <li>{t("every uploaded image, video, track and font")}</li>
        <li>{t("the account itself — signing in stops working")}</li>
      </ul>

      <DeleteRequestForm email={user.email} enabled={enabled} />

      <p className="mt-4 text-[11.5px] leading-relaxed text-faint">
        {t("changed your mind? just close this page.")}
      </p>
    </AuthShell>
  );
}
