import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { DeleteConfirmForm } from "@/components/auth/delete-confirm-form";
import { tr } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { verifyAuthToken } from "@/lib/auth/tokens";

export const metadata = {
  title: "confirm deletion",
  robots: { index: false, follow: false },
};

export default async function DeleteConfirmPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const locale = await getLocale();
  const t = (text: string) => tr(locale, text);

  if (!verifyAuthToken(token, "delete")) {
    return (
      <AuthShell
        locale={locale}
        title={t("this link is invalid or has expired.")}
        subtitle={t("request a new one from your account page.")}
      >
        <Link
          href="/delete-account"
          className="mt-7 flex w-full items-center justify-center rounded-full border border-line bg-white/5 px-5 py-3.5 text-[14px] font-semibold text-ink transition-colors duration-200 hover:bg-white/10"
        >
          {t("request a new link")}
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      locale={locale}
      title={t("confirm deletion")}
      subtitle={t("one click and the account is gone for good.")}
    >
      <DeleteConfirmForm token={token} />
    </AuthShell>
  );
}
