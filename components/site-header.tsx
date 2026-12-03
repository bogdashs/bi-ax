import Link from "next/link";
import { PenLine, ShoppingBag } from "lucide-react";
import { AccountMenu } from "@/components/account-menu";
import { BrandMark } from "@/components/brand-mark";
import { Preferences } from "@/components/preferences";
import { isAdminEmail, isCuratorUser } from "@/lib/auth/admin";
import { getSessionUser } from "@/lib/auth/session";
import { getHandleForUser } from "@/lib/db/queries";
import { getLocale } from "@/lib/i18n-server";
import { tr } from "@/lib/i18n";

const NAV = [
  { href: "/#playground", label: "playground" },
  { href: "/#layouts", label: "layouts" },
  { href: "/pricing", label: "pricing" },
  { href: "/#faq", label: "faq" },
];

export async function SiteHeader() {
  const locale = await getLocale();
  const t = (text: string) => tr(locale, text);

  const user = await getSessionUser();
  let handle: string | null = null;
  let admin = false;
  let curator = false;
  if (user) {
    admin = isAdminEmail(user.email);
    try {
      handle = await getHandleForUser(user.id);
      // Admins already have their panel link; only ask for the stored role of
      // everyone else.
      curator = !admin && (await isCuratorUser(user.id));
    } catch {
      /* a header must not break because of a database hiccup */
    }
  }

  return (
    <header className="sticky top-4 z-50 mx-auto w-[min(1180px,calc(100%-2rem))]">
      <div className="glass flex items-center gap-3 rounded-full py-1.5 pl-5 pr-1.5">
        <Link
          href="/"
          className="font-display text-[19px] font-semibold leading-none tracking-[-0.02em]"
        >
          <BrandMark />
        </Link>

        <nav className="ml-3 hidden items-center gap-0.5 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3 py-1.5 text-[13px] text-muted transition-colors duration-200 hover:bg-ink/4 hover:text-white"
            >
              {t(item.label)}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <Preferences className="mr-1" />
          {user ? (
            <>
              {/* The sheet hides the editor behind three dots, and people do
                  not look there: the way in stays visible on a phone. */}
              <Link
                href="/dashboard"
                className="shine grad-brand inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 md:hidden"
              >
                <PenLine className="size-3.5" strokeWidth={2} />
                {t("editor")}
              </Link>
              <AccountMenu
                handle={handle}
                handleOk={Boolean(handle)}
                admin={admin}
                curator={curator}
                className="md:hidden"
              />
              <div className="hidden items-center gap-1.5 md:flex">
                <Link
                  href="/shop"
                  className="hidden items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3 py-2 text-[13px] font-medium text-accent transition-colors duration-200 hover:bg-accent/15 sm:inline-flex"
                >
                  <ShoppingBag className="size-3.5" strokeWidth={2} />
                  {t("shop")}
                </Link>
                <Link
                  href="/dashboard"
                  className="hidden rounded-full px-3 py-2 text-[13px] text-muted transition-colors duration-200 hover:text-white sm:inline"
                >
                  {handle ? `@${handle}` : t("my page")}
                </Link>
                <form action="/api/logout" method="post" className="contents">
                  <button
                    type="submit"
                    className="cursor-pointer rounded-full px-3 py-2 text-[13px] text-muted transition-colors duration-200 hover:text-white"
                  >
                    {t("log out")}
                  </button>
                </form>
                <Link
                  href="/dashboard"
                  className="shine grad-brand rounded-full px-4 py-2 text-[13px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5"
                >
                  {t("my page")}
                </Link>
              </div>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden rounded-full px-3 py-2 text-[13px] text-muted transition-colors duration-200 hover:text-white sm:inline"
              >
                {t("log in")}
              </Link>
              <Link
                href="/login"
                className="shine grad-brand rounded-full px-4 py-2 text-[13px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5"
              >
                {t("claim yours")}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
