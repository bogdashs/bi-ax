import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { notFound } from "next/navigation";
import { ReportGroup } from "@/components/report-group";
import {
  modHandleBonusAction,
  modPauseAction,
  modReportStatusAction,
  modRequestBanAction,
  modUnpauseAction,
} from "./actions";
import { getCuratorUser, moderationActor } from "@/lib/auth/admin";
import { getTr } from "@/lib/i18n-server";
import {
  getOpenBanRequestUserIds,
  getHandleBonusForUser,
  getProfileOwner,
  getRecentlyPausedUserIds,
  listBanRequestsForUser,
  listReports,
  type AdminReport,
} from "@/lib/db/queries";
import {
  MOD_HANDLE_BONUS,
  MOD_REPEAT_WINDOW_MS,
  pauseActive,
  pauseExpired,
} from "@/lib/moderation";
import { reportReasonLabel } from "@/lib/reports";

export const dynamic = "force-dynamic";

export const metadata = { title: "moderation" };

// ISO-like and locale-neutral, so a Russian admin does not read "Nov 29".
const WHEN = new Intl.DateTimeFormat("sv-SE", {
  dateStyle: "short",
  timeStyle: "short",
});

const BTN =
  "rounded-full border border-line bg-white/5 px-3.5 py-2 text-[12px] font-medium text-muted transition-colors hover:bg-white/10 hover:text-ink";

const BTN_WARN =
  "rounded-full border border-amber-400/40 bg-amber-400/10 px-3.5 py-2 text-[12px] font-medium text-amber-300 transition-colors hover:bg-amber-400/20";

const BTN_DANGER =
  "rounded-full border border-err/40 bg-err/10 px-3.5 py-2 text-[12px] font-medium text-err transition-colors hover:bg-err/20";

const FIELD =
  "min-w-0 flex-1 rounded-full border border-line bg-[#0b1220]/70 px-3.5 py-2 text-[12px] text-ink outline-none transition-colors placeholder:text-faint/70 focus:border-accent/50";

const NOTICES: Record<string, string> = {
  paused: "paused for 24 hours — the admin has it in the inbox.",
  requested: "block request sent to the admin.",
  "request-exists": "there is already an open block request for this page.",
  "already-paused": "the page is already paused.",
  "admin-pause":
    "the admin paused this page indefinitely — only the admin can restore it.",
  limit: "you hit the action limit for this hour. slow down.",
  restored: "page restored.",
  "report-handled": "reports marked handled.",
  "report-dismissed": "reports dismissed.",
  bonus: "+15 address slots added to your page.",
  "bonus-taken": "you already took the address-slot bonus.",
  reason: "add a reason first.",
  unavailable: "that page is not available.",
  "not-paused": "the page is not paused.",
  missing: "something was missing — try again.",
};

function groupReports(rows: AdminReport[]): AdminReport[][] {
  const map = new Map<string, AdminReport[]>();
  for (const row of rows) {
    const list = map.get(row.handle);
    if (list) list.push(row);
    else map.set(row.handle, [row]);
  }
  return [...map.values()];
}

export default async function ModPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const mod = await getCuratorUser();
  // Everyone else gets the same plain 404 as /admin gives strangers.
  if (!mod) notFound();

  const t = await getTr();
  const params = await searchParams;
  const noticeKey = params.notice ? NOTICES[params.notice] : undefined;
  const notice = noticeKey ? t(noticeKey) : undefined;

  const actor = await moderationActor(mod);

  let reports: AdminReport[] = [];
  let myRequests: Awaited<ReturnType<typeof listBanRequestsForUser>> = [];
  let bonus = 0;
  let requestUsers = new Set<string>();
  let recentPauses = new Set<string>();
  let failed = false;

  try {
    [reports, myRequests, bonus, requestUsers, recentPauses] =
      await Promise.all([
        listReports("open"),
        listBanRequestsForUser(mod.id),
        getHandleBonusForUser(mod.id),
        getOpenBanRequestUserIds(),
        getRecentlyPausedUserIds(MOD_REPEAT_WINDOW_MS),
      ]);
  } catch (error) {
    console.error("[mod] could not load the queue", error);
    failed = true;
  }

  const groups = groupReports(reports);
  const handles = groups.map((group) => group[0].handle);

  const owners = new Map<
    string,
    Awaited<ReturnType<typeof getProfileOwner>>
  >();
  try {
    const rows = await Promise.all(
      handles.map((handle) => getProfileOwner(handle).catch(() => null)),
    );
    handles.forEach((handle, index) => owners.set(handle, rows[index]));
  } catch (error) {
    console.error("[mod] could not load page states", error);
  }

  const openRequests = myRequests.filter(
    (request) => request.status === "open",
  ).length;

  return (
    <main className="mx-auto w-full max-w-[980px] px-5 py-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <Link
            href="/"
            className="font-display text-[18px] font-semibold tracking-[-0.02em]"
          >
            <BrandMark />
          </Link>
          <span className="text-[12.5px] text-faint">{t("curator")}</span>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/dashboard" className={BTN}>
            {t("editor")}
          </Link>
          <form action="/api/logout" method="post" className="contents">
            <button type="submit" className={`${BTN} cursor-pointer`}>
              {t("log out")}
            </button>
          </form>
        </div>
      </header>

      <h1 className="mt-10 font-display text-[40px] font-semibold leading-[0.95] tracking-[-0.03em]">
        {t("moderation")}
      </h1>
      <p className="mt-3 max-w-[640px] text-[13.5px] leading-relaxed text-muted">
        {t(
          "you can pause a page for 24 hours and close reports. blocking is the admin's call: send a request instead. every pause you make shows up in their inbox, and pausing the same page twice raises a block request.",
        )}
      </p>
      <p className="mt-2 font-mono text-[11px] text-faint">
        {t("signed in as @{handle}", { handle: actor.handle })} ·{" "}
        {t("{count} reports", { count: reports.length })} ·{" "}
        {t("{count} open requests", { count: openRequests })}
      </p>

      {notice && (
        <p className="mt-4 rounded-[14px] border border-amber-400/40 bg-amber-400/10 px-4 py-2.5 text-[12.5px] text-amber-200">
          {notice}
        </p>
      )}

      {failed && (
        <p className="mt-4 rounded-[14px] border border-err/40 bg-err/10 px-4 py-2.5 text-[12.5px] text-err">
          {t("couldn't load the queue — try again in a minute.")}
        </p>
      )}

      <section className="mt-8 rounded-[18px] border border-line bg-white/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-medium">
              {t("the +15 address slots perk")}
            </p>
            <p className="mt-0.5 text-[12px] text-faint">
              {t(
                "one time, on your own page — 15 more usernames you can claim.",
              )}
            </p>
          </div>
          {bonus > 0 ? (
            <span className="rounded-full border border-ok/30 bg-ok/10 px-3 py-1.5 text-[12px] text-ok">
              {t("taken · +{count} addresses", { count: bonus })}
            </span>
          ) : (
            <form action={modHandleBonusAction}>
              <button type="submit" className={BTN}>
                {t("add +{count} addresses", { count: MOD_HANDLE_BONUS })}
              </button>
            </form>
          )}
        </div>
      </section>

      {myRequests.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em]">
            {t("your requests")}
          </h2>
          <ul className="mt-3 space-y-1.5">
            {myRequests.map((request) => (
              <li
                key={request.id}
                className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 rounded-[12px] border border-line bg-white/5 px-3 py-2 text-[12.5px]"
              >
                <Link
                  href={`/${request.handle}`}
                  target="_blank"
                  className="font-mono text-[12px] text-ink/85 hover:text-accent"
                >
                  @{request.handle}
                </Link>
                <span
                  className={
                    request.status === "open"
                      ? "text-amber-300"
                      : request.status === "approved"
                        ? "text-err"
                        : "text-faint"
                  }
                >
                  {request.status === "open"
                    ? t("waiting for the admin")
                    : request.status === "approved"
                      ? t("approved — block was applied")
                      : request.status === "unbanned"
                        ? t("approved — page later unblocked")
                        : t("rejected")}
                </span>
                <time
                  dateTime={request.createdAt.toISOString()}
                  className="font-mono text-[10.5px] text-faint"
                >
                  {WHEN.format(request.createdAt)}
                </time>
                {request.reason && (
                  <span className="w-full text-[11.5px] text-faint">
                    {request.reason}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em]">
            {t("open reports")}
          </h2>
          <span className="font-mono text-[11px] text-faint">
            {groups.length === 1
              ? t("1 page")
              : t("{count} pages", { count: groups.length })}
          </span>
        </div>

        {groups.length === 0 ? (
          <p className="mt-3 rounded-[16px] border border-line bg-white/5 px-4 py-4 text-[13px] text-faint">
            {t("the queue is empty. nice.")}
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {groups.map((group) => {
              const handle = group[0].handle;
              const owner = owners.get(handle) ?? null;
              const banned = Boolean(owner?.bannedAt);
              const active = owner ? pauseActive(owner) : false;
              const expired = owner ? pauseExpired(owner) : false;
              const adminPause = active && owner?.suspendUntil === null;
              const modPause = active && Boolean(owner?.suspendUntil);
              const requested = owner
                ? requestUsers.has(owner.userId)
                : false;
              const repeat = owner
                ? recentPauses.has(owner.userId)
                : false;
              const reason = t(reportReasonLabel(group[0].reason));

              return (
                <ReportGroup
                  key={handle}
                  handle={handle}
                  reports={group}
                  t={t}
                >
                  {banned ? (
                    <p className="text-[12px] text-err/90">
                      {t("this page is already blocked.")}
                    </p>
                  ) : adminPause ? (
                    <p className="text-[12px] text-amber-300/90">
                      {t(
                        "paused by the admin indefinitely — they decide when it comes back.",
                      )}
                    </p>
                  ) : modPause ? (
                    <>
                      <p className="text-[12px] text-amber-300/90">
                        {t("paused until {when}", {
                          when: WHEN.format(owner?.suspendUntil as Date),
                        })}
                      </p>
                      <form action={modUnpauseAction}>
                        <input type="hidden" name="handle" value={handle} />
                        <button type="submit" className={BTN}>
                          {t("restore page")}
                        </button>
                      </form>
                      <form action={modRequestBanAction}>
                        <input type="hidden" name="handle" value={handle} />
                        <input type="hidden" name="reason" value={reason} />
                        <button type="submit" className={BTN_DANGER}>
                          {t("ask admin to block")}
                        </button>
                      </form>
                    </>
                  ) : (
                    <>
                      {expired && (
                        <p className="text-[12px] text-faint">
                          {t("the last pause expired — the page is live again.")}
                        </p>
                      )}
                      <form
                        action={modPauseAction}
                        className="flex min-w-[220px] flex-1 items-center gap-2"
                      >
                        <input type="hidden" name="handle" value={handle} />
                        <input
                          type="hidden"
                          name="reason"
                          value={reason}
                        />
                        <button
                          type="submit"
                          className={BTN_WARN}
                          title={
                            repeat
                              ? t(
                                  "a second pause within 24 hours becomes a block request",
                                )
                              : t("hide the page for 24 hours")
                          }
                        >
                          {repeat ? t("pause → block request") : t("pause 24h")}
                        </button>
                      </form>

                      <form action={modRequestBanAction}>
                        <input type="hidden" name="handle" value={handle} />
                        <input type="hidden" name="reason" value={reason} />
                        <button
                          type="submit"
                          className={BTN_DANGER}
                          disabled={requested}
                        >
                          {requested
                            ? t("block already requested")
                            : t("ask admin to block")}
                        </button>
                      </form>
                    </>
                  )}

                  <form action={modReportStatusAction}>
                    <input type="hidden" name="handle" value={handle} />
                    <input type="hidden" name="status" value="resolved" />
                    <button type="submit" className={BTN}>
                      {t("mark handled")}
                    </button>
                  </form>

                  <form action={modReportStatusAction}>
                    <input type="hidden" name="handle" value={handle} />
                    <input type="hidden" name="status" value="dismissed" />
                    <button type="submit" className={BTN}>
                      {t("dismiss report")}
                    </button>
                  </form>

                  {owner && (
                    <p className="basis-full font-mono text-[10.5px] text-faint">
                      {owner.suspendReason
                        ? t("last reason: {reason}", {
                            reason: owner.suspendReason,
                          })
                        : t("no pause on record")}
                    </p>
                  )}
                </ReportGroup>
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-10">
        <details>
          <summary className="cursor-pointer text-[13px] text-muted">
            {t("how your actions look to the admin")}
          </summary>
          <p className="mt-2 max-w-[640px] text-[12.5px] leading-relaxed text-faint">
            {t(
              "every pause, restore, block request and report you close lands in the admin inbox with your handle and a snapshot of the page. a pause always expires after 24 hours on its own, so the page cannot stay hidden because you forgot about it.",
            )}
          </p>
        </details>
      </section>

      <footer className="mt-12 border-t border-line pt-5 text-[12px] text-faint">
        <Link
          href="/dashboard"
          className="text-muted transition-colors hover:text-ink"
        >
          {t("back to the editor")}
        </Link>
      </footer>
    </main>
  );
}
