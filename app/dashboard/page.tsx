import { redirect } from "next/navigation";
import { Editor } from "@/components/editor";
import { getCuratorUser, isAdminEmail } from "@/lib/auth/admin";
import { getSessionUser } from "@/lib/auth/session";
import {
  getAliasesForUser,
  getHandleLimitForUser,
  getProfileBanForUser,
  getProfileForUser,
} from "@/lib/db/queries";
import { getTr } from "@/lib/i18n-server";
import { pauseActive } from "@/lib/moderation";
import { ABUSE_EMAIL } from "@/lib/reports";
import { MAX_HANDLES } from "@/lib/username";

export const metadata = { title: "editor" };

export default async function DashboardPage() {
  const user = await getSessionUser();

  // The anonymous demo account is gone: the editor, uploads and the profile
  // page all require a real account now.
  if (!user) {
    redirect("/login");
  }

  const t = await getTr();
  let profile = null;
  let aliases: string[] = [];
  let handleLimit = MAX_HANDLES;
  let ban = {
    bannedAt: null as Date | null,
    banReason: null as string | null,
    suspendedAt: null as Date | null,
    suspendReason: null as string | null,
    suspendUntil: null as Date | null,
  };

  try {
    profile = await getProfileForUser(user.id);
    ban = await getProfileBanForUser(user.id);
  } catch (error) {
    console.error("[dashboard] profile load failed", error);
  }

  try {
    aliases = await getAliasesForUser(user.id);
    handleLimit = await getHandleLimitForUser(user.id);
  } catch (error) {
    console.error("[dashboard] alias load failed", error);
  }

  const admin = isAdminEmail(user.email);
  const curator = Boolean(await getCuratorUser());
  const paused = !ban.bannedAt && pauseActive(ban);

  return (
    <>
      {ban.bannedAt && (
        <div className="mx-auto w-full max-w-[1280px] px-5 pt-4">
          <div className="rounded-[16px] border border-err/40 bg-err/10 px-4 py-3 text-[12.5px] leading-relaxed text-ink/85">
            <p className="font-semibold">
              {t("your public page is suspended.")}
            </p>
            <p className="mt-0.5 text-muted">
              {ban.banReason
                ? `${
                    t("reason:")
                  } ${ban.banReason}`
                : t("it broke the rules.")}{" "}
              {t("your data is safe. to appeal, write to")}{" "}
              <a
                href={`mailto:${ABUSE_EMAIL}`}
                className="text-accent hover:underline"
              >
                {ABUSE_EMAIL}
              </a>
              .
            </p>
          </div>
        </div>
      )}

      {paused && (
        <div className="mx-auto w-full max-w-[1280px] px-5 pt-4">
          <div className="rounded-[16px] border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-[12.5px] leading-relaxed text-ink/85">
            <p className="font-semibold">{t("your public page is paused.")}</p>
            <p className="mt-0.5 text-muted">
              {ban.suspendReason
                ? `${t("reason:")} ${ban.suspendReason}`
                : t("it is hidden from visitors for now.")}{" "}
              {ban.suspendUntil
                ? t("a curator paused it for a day — it comes back on its own.")
                : t("everything you saved is still here.")}
            </p>
          </div>
        </div>
      )}
      <Editor
        mode="account"
        initialProfile={profile}
        initialAliases={aliases}
        handleLimit={handleLimit}
        admin={admin}
        curator={curator}
      />
    </>
  );
}
