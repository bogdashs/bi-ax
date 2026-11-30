import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { tr } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";

export const metadata = {
  title: "account deleted",
  robots: { index: false, follow: false },
};

export default async function AccountDeletedPage() {
  const locale = await getLocale();
  const t = (text: string) => tr(locale, text);

  return (
    <AuthShell
      locale={locale}
      title={t("account deleted.")}
      subtitle={t("the page, the links and every uploaded file are gone. thanks for trying r1x.lol.")}
    >
      <Link
        href="/"
        className="shine grad-brand mt-7 flex w-full items-center justify-center rounded-full px-5 py-3.5 text-[14px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5"
      >
        {t("back to the start")}
      </Link>
    </AuthShell>
  );
}
