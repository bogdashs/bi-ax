import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { notFound } from "next/navigation";
import { AdminUnlock } from "@/components/admin-unlock";
import { ReportGroup } from "@/components/report-group";
import {
  acknowledgeAllLogAction,
  acknowledgeLogAction,
  approveBanRequestAction,
  banAction,
  dismissExpiredPauseAction,
  grantBadgeAction,
  grantTeamTagAction,
  lockAdminAction,
  rejectBanRequestAction,
  reportStatusAction,
  resetHandleBonusAction,
  revokeBadgeAction,
  revokeTeamTagAction,
  setRoleAction,
  suspendAction,
  unbanAction,
  unsuspendAction,
} from "./actions";
import { BADGES } from "@/lib/badges";
import { getAdminUser, isAdminUnlocked } from "@/lib/auth/admin";
import {
  getOpenBanRequestUserIds,
  getPauseCounts,
  getReportCounts,
  listModerationLog,
  listCurators,
  listOpenBanRequests,
  listProfilesForAdmin,
  listReports,
  listUnacknowledgedModerationLog,
  type AdminBanRequest,
  type AdminProfile,
  type AdminReport,
  type ModerationLogEntry,
} from "@/lib/db/queries";
import { getTr } from "@/lib/i18n-server";
import { moderationLabel, pauseActive, pauseExpired } from "@/lib/moderation";
import { ABUSE_EMAIL, reportReasonLabel } from "@/lib/reports";

export const dynamic = "force-dynamic";

export const metadata = { title: "admin" };

// ISO-like and locale-neutral, so a Russian admin does not read "Nov 29".
const WHEN = new Intl.DateTimeFormat("sv-SE", {
  dateStyle: "short",
  timeStyle: "short",
});

const BTN =
  "rounded-full border border-line bg-white/5 px-3.5 py-2 text-[12px] font-medium text-muted transition-colors hover:bg-white/10 hover:text-ink";

const BTN_DANGER =
  "rounded-full border border-err/40 bg-err/10 px-3.5 py-2 text-[12px] font-medium text-err transition-colors hover:bg-err/20";

const BTN_WARN =
  "rounded-full border border-amber-400/40 bg-amber-400/10 px-3.5 py-2 text-[12px] font-medium text-amber-300 transition-colors hover:bg-amber-400/20";

const FIELD =
  "min-w-0 flex-1 rounded-full border border-line bg-[#0b1220]/70 px-3.5 py-2 text-[12px] text-ink outline-none transition-colors placeholder:text-faint/70 focus:border-accent/50 sm:w-[190px]";

const PILL =
  "rounded-full border border-line bg-ink/5 px-2 py-0.5 font-mono text-[10.5px] text-faint";

type Translate = (text: string, vars?: Record<string, string | number>) => string;

type ReportsTab = "open" | "resolved" | "dismissed" | "all";

const REPORT_TABS: Record<ReportsTab, string> = {
  open: "open tab",
  resolved: "resolved tab",
  dismissed: "dismissed tab",
  all: "all",
};

function isReportsTab(value: string | undefined): value is ReportsTab {
  return (
    value === "open" ||
    value === "resolved" ||
    value === "dismissed" ||
    value === "all"
  );
}

/** Reports arrive newest-first; one entry per page, latest first inside. */
function groupReports(rows: AdminReport[]): AdminReport[][] {
  const map = new Map<string, AdminReport[]>();
  for (const row of rows) {
    const list = map.get(row.handle);
    if (list) list.push(row);
    else map.set(row.handle, [row]);
  }
  return [...map.values()];
}

function Snapshot({
  entry,
  t,
}: {
  entry: ModerationLogEntry;
  t: Translate;
}) {
  const snapshot = entry.snapshot;
  if (!snapshot) return null;

  return (
    <details className="mt-2 rounded-[12px] border border-line bg-[#0b1220]/40 px-3 py-2">
      <summary className="cursor-pointer text-[11.5px] text-faint">
        {t("page snapshot at pause time")}
      </summary>
      <div className="mt-2 space-y-1 text-[12px] leading-relaxed text-muted">
        <p>
          <span className="text-ink/80">{snapshot.name || t("no name")}</span>
          {snapshot.role ? ` · ${snapshot.role}` : ""}
        </p>
        {snapshot.bio && (
          <p className="whitespace-pre-wrap break-words">{snapshot.bio}</p>
        )}
        <p className="font-mono text-[10.5px] text-faint">
          {snapshot.links.length === 1
            ? t("1 link")
            : t("{count} links", { count: snapshot.links.length })}
        </p>
        {snapshot.links.length > 0 && (
          <ul className="space-y-0.5">
            {snapshot.links.map((link, index) => (
              <li key={`${link.url}-${index}`} className="truncate">
                <span className="text-ink/70">{link.label || t("link")}</span>{" "}
                <span className="font-mono text-[10.5px] text-faint">
                  {link.url}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}

function InboxRow({
  entry,
  t,
}: {
  entry: ModerationLogEntry;
  t: Translate;
}) {
  return (
    <article className="rounded-[18px] border border-amber-400/30 bg-amber-400/5 p-4">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="font-display text-[15.5px] font-semibold tracking-[-0.02em]">
          @{entry.actorHandle || t("unknown")}
        </span>
        <span className="text-[12.5px] text-amber-200/90">
          {t(moderationLabel(entry.action))}
        </span>
        {entry.targetHandle && (
          <Link
            href={`/${entry.targetHandle}`}
            target="_blank"
            className="font-mono text-[11.5px] text-ink/75 hover:text-accent"
          >
            r1x.lol/{entry.targetHandle}
          </Link>
        )}
        <time
          dateTime={entry.createdAt.toISOString()}
          className="font-mono text-[10.5px] text-faint"
        >
          {WHEN.format(entry.createdAt)}
        </time>
      </div>

      {entry.reason && (
        <p className="mt-1.5 whitespace-pre-wrap break-words text-[12.5px] leading-relaxed text-muted">
          {entry.reason}
        </p>
      )}

      {entry.suspendedUntil && (
        <p className="mt-1 font-mono text-[10.5px] text-amber-200/70">
          {t("until")} {WHEN.format(entry.suspendedUntil)}
        </p>
      )}

      <Snapshot entry={entry} t={t} />

      <form action={acknowledgeLogAction} className="mt-2.5">
        <input type="hidden" name="id" value={entry.id} />
        <button type="submit" className={BTN}>
          {t("seen")}
        </button>
      </form>
    </article>
  );
}

function BanRequestCard({
  request,
  t,
}: {
  request: AdminBanRequest;
  t: Translate;
}) {
  return (
    <article className="rounded-[18px] border border-err/30 bg-err/5 p-4">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <Link
          href={`/${request.handle}`}
          target="_blank"
          className="font-display text-[16px] font-semibold tracking-[-0.02em] hover:text-accent"
        >
          @{request.handle}
        </Link>
        <span className="rounded-full border border-err/40 bg-err/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.01em] text-err">
          {t("block request")}
        </span>
        <span className="text-[12px] text-faint">
          {t("from @{handle}", {
            handle: request.requestedByHandle ?? t("a curator"),
          })}
        </span>
        <time
          dateTime={request.createdAt.toISOString()}
          className="font-mono text-[10.5px] text-faint"
        >
          {WHEN.format(request.createdAt)}
        </time>
      </div>

      {request.reason ? (
        <p className="mt-1.5 whitespace-pre-wrap break-words text-[12.5px] leading-relaxed text-muted">
          {request.reason}
        </p>
      ) : (
        <p className="mt-1.5 text-[12.5px] text-faint">
          {t("no reason given.")}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <form action={approveBanRequestAction}>
          <input type="hidden" name="id" value={request.id} />
          <button type="submit" className={BTN_DANGER}>
            {t("approve block")}
          </button>
        </form>
        <form action={rejectBanRequestAction}>
          <input type="hidden" name="id" value={request.id} />
          <button type="submit" className={BTN}>
            {t("reject")}
          </button>
        </form>
      </div>
    </article>
  );
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ reports?: string }>;
}) {
  const admin = await getAdminUser();
  // A stranger sees a plain 404: /admin should not exist for them.
  if (!admin) notFound();

  // Second factor: an allowed account still needs the env password.
  if (!(await isAdminUnlocked(admin))) {
    return <AdminUnlock />;
  }

  const t = await getTr();
  const params = await searchParams;
  const tab: ReportsTab = isReportsTab(params.reports)
    ? params.reports
    : "open";

  let profiles: AdminProfile[] = [];
  let openReports: AdminReport[] = [];
  let tabReports: AdminReport[] = [];
  let requests: AdminBanRequest[] = [];
  let mods: { userId: string; handle: string; email: string }[] = [];
  let log: ModerationLogEntry[] = [];
  let inbox: ModerationLogEntry[] = [];
  let pauseCounts: Record<string, number> = {};
  let reportCounts: Record<string, number> = {};
  let requestUsers = new Set<string>();
  let failed = false;

  try {
    [
      profiles,
      openReports,
      tabReports,
      requests,
      mods,
      log,
      inbox,
      pauseCounts,
      reportCounts,
      requestUsers,
    ] = await Promise.all([
      listProfilesForAdmin(),
      listReports("open"),
      tab === "open" ? listReports("open") : listReports(tab),
      listOpenBanRequests(),
      listCurators(),
      listModerationLog(40),
      listUnacknowledgedModerationLog(30),
      getPauseCounts(),
      getReportCounts(),
      getOpenBanRequestUserIds(),
    ]);
  } catch (error) {
    console.error("[admin] could not load moderation data", error);
    failed = true;
  }

  const openByHandle = new Map<string, number>();
  for (const report of openReports) {
    openByHandle.set(report.handle, (openByHandle.get(report.handle) ?? 0) + 1);
  }

  const banned = profiles.filter((profile) => profile.bannedAt).length;
  const paused = profiles.filter(
    (profile) => !profile.bannedAt && pauseActive(profile),
  ).length;
  const live = profiles.length - banned - paused;
  const expired = profiles.filter(
    (profile) => !profile.bannedAt && pauseExpired(profile),
  );
  const openGroups = groupReports(openReports);
  const tabGroups = groupReports(tabReports);
  const needsCall =
    requests.length > 0 || inbox.length > 0 || expired.length > 0;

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
          <span className="text-[12.5px] text-faint">{t("admin")}</span>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/dashboard" className={BTN}>
            {t("editor")}
          </Link>
          <Link href="/mod" className={BTN}>
            {t("curator view")}
          </Link>
          <form action={lockAdminAction}>
            <button type="submit" className={BTN}>
              {t("lock")}
            </button>
          </form>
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
          "curators can pause a page for 24 hours, ask you to block it, close reports, and take one +15 address slots perk. only you can block, unblock, grant badges or change roles. every action below is logged.",
        )}
      </p>
      <p className="mt-2 font-mono text-[11px] text-faint">
        {t("{count} pages", { count: profiles.length })} ·{" "}
        {t("{count} live", { count: live })} ·{" "}
        {t("{count} paused", { count: paused })} ·{" "}
        {t("{count} blocked", { count: banned })} ·{" "}
        {t("{count} reports", { count: openReports.length })} ·{" "}
        {t("{count} curators", { count: mods.length })}
      </p>

      {failed && (
        <p className="mt-6 rounded-[16px] border border-err/40 bg-err/10 px-4 py-3 text-[12.5px] text-err">
          {t("couldn't load moderation data — is the database running?")}
        </p>
      )}

      <section className="mt-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-[20px] font-semibold tracking-[-0.02em]">
            {t("curators")}
          </h2>
          <span className="font-mono text-[11px] text-faint">
            {mods.length}
          </span>
        </div>

        {mods.length === 0 ? (
          <p className="mt-2 text-[12.5px] text-faint">
            {t("nobody yet — grant the role from a page below.")}
          </p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-2">
            {mods.map((mod) => (
              <form
                key={mod.userId}
                action={setRoleAction}
                className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/5 py-1 pl-3 pr-1"
              >
                <span className="font-mono text-[11.5px] text-ink/80">
                  @{mod.handle}
                </span>
                <input type="hidden" name="handle" value={mod.handle} />
                <input type="hidden" name="role" value="user" />
                <button
                  type="submit"
                  className="rounded-full px-2 py-0.5 text-[11px] text-faint transition-colors hover:bg-white/10 hover:text-err"
                >
                  {t("revoke")}
                </button>
              </form>
            ))}
          </div>
        )}
      </section>

      {needsCall && (
        <section className="mt-10">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em]">
              {t("needs your call")}
            </h2>
            {inbox.length > 0 && (
              <form action={acknowledgeAllLogAction}>
                <button type="submit" className={BTN}>
                  {t("mark all seen")}
                </button>
              </form>
            )}
          </div>

          <div className="mt-3 space-y-3">
            {requests.map((request) => (
              <BanRequestCard key={request.id} request={request} t={t} />
            ))}

            {expired.map((profile) => (
              <article
                key={`expired-${profile.userId}`}
                className="rounded-[18px] border border-line bg-white/5 p-4"
              >
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <Link
                    href={`/${profile.handle}`}
                    target="_blank"
                    className="font-display text-[15.5px] font-semibold tracking-[-0.02em] hover:text-accent"
                  >
                    @{profile.handle}
                  </Link>
                  <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.01em] text-amber-300">
                    {t("pause expired")}
                  </span>
                  <span className="text-[12px] text-faint">
                    {t("the page is live again — block it or dismiss.")}
                  </span>
                </div>

                {profile.suspendReason && (
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
                    {t("reason:")} {profile.suspendReason}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <form action={banAction} className="flex items-center gap-2">
                    <input
                      type="hidden"
                      name="handle"
                      value={profile.handle}
                    />
                    <input
                      name="reason"
                      maxLength={200}
                      placeholder={t("block reason")}
                      className={FIELD}
                    />
                    <button type="submit" className={BTN_DANGER}>
                      {t("block")}
                    </button>
                  </form>
                  <form action={dismissExpiredPauseAction}>
                    <input
                      type="hidden"
                      name="handle"
                      value={profile.handle}
                    />
                    <button type="submit" className={BTN}>
                      {t("dismiss")}
                    </button>
                  </form>
                </div>
              </article>
            ))}

            {inbox
              .filter((entry) => entry.action !== "ban_request")
              .map((entry) => (
                <InboxRow key={entry.id} entry={entry} t={t} />
              ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em]">
            {t("reports")}
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            {(["open", "resolved", "dismissed"] as ReportsTab[]).map((value) => (
              <Link
                key={value}
                href={`/admin?reports=${value}`}
                className={`rounded-full px-3 py-1 text-[11.5px] transition-colors ${
                  tab === value
                    ? "bg-accent/15 text-accent"
                    : "text-faint hover:bg-white/5 hover:text-ink/80"
                }`}
              >
                {t(REPORT_TABS[value])}
              </Link>
            ))}
            <span className="ml-1 font-mono text-[11px] text-faint">
              {tabReports.length}
            </span>
          </div>
        </div>

        {tabGroups.length === 0 ? (
          <p className="mt-3 rounded-[16px] border border-line bg-white/5 px-4 py-4 text-[13px] text-faint">
            {t("nothing here right now.")}
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {tabGroups.map((group) => (
              <ReportGroup
                key={group[0].handle}
                handle={group[0].handle}
                reports={group}
                t={t}
              >
                {tab === "open" ? (
                  <>
                    <form
                      action={suspendAction}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="hidden"
                        name="handle"
                        value={group[0].handle}
                      />
                      <input
                        type="hidden"
                        name="reason"
                        value={t(reportReasonLabel(group[0].reason))}
                      />
                      <button type="submit" className={BTN_WARN}>
                        {t("pause")}
                      </button>
                    </form>

                    <form action={banAction}>
                      <input
                        type="hidden"
                        name="handle"
                        value={group[0].handle}
                      />
                      <input
                        type="hidden"
                        name="reason"
                        value={t(reportReasonLabel(group[0].reason))}
                      />
                      <button type="submit" className={BTN_DANGER}>
                        {t("block page")}
                      </button>
                    </form>

                    <form action={reportStatusAction}>
                      <input
                        type="hidden"
                        name="handle"
                        value={group[0].handle}
                      />
                      <input type="hidden" name="status" value="resolved" />
                      <button type="submit" className={BTN}>
                        {t("mark handled")}
                      </button>
                    </form>

                    <form action={reportStatusAction}>
                      <input
                        type="hidden"
                        name="handle"
                        value={group[0].handle}
                      />
                      <input type="hidden" name="status" value="dismissed" />
                      <button type="submit" className={BTN}>
                        {t("dismiss report")}
                      </button>
                    </form>
                  </>
                ) : (
                  <p className="text-[11.5px] text-faint">
                    {t(group[0].status)} {t("by")}{" "}
                    {group[0].resolvedByHandle
                      ? `@${group[0].resolvedByHandle}`
                      : t("someone")}{" "}
                    {group[0].resolvedAt
                      ? `· ${WHEN.format(group[0].resolvedAt)}`
                      : ""}
                  </p>
                )}
              </ReportGroup>
            ))}
          </div>
        )}
      </section>

      <section className="mt-10">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em]">
            {t("pages")}
          </h2>
          <span className="font-mono text-[11px] text-faint">
            {profiles.length}
          </span>
        </div>

        {profiles.length === 0 && !failed ? (
          <p className="mt-3 rounded-[16px] border border-line bg-white/5 px-4 py-4 text-[13px] text-faint">
            {t("no pages yet.")}
          </p>
        ) : (
          <div className="mt-3 divide-y divide-line overflow-hidden rounded-[20px] border border-line bg-white/5">
            {profiles.map((profile) => {
              const grantedIds = (profile.data.grantedBadges ?? []).filter(
                (id) => BADGES.some((badge) => badge.id === id),
              );
              const availableBadges = BADGES.filter(
                (badge) => !grantedIds.includes(badge.id),
              );
              const teamTags = Array.isArray(profile.data.teamTags)
                ? profile.data.teamTags
                : [];
              const open = openByHandle.get(profile.handle) ?? 0;
              const pauses = pauseCounts[profile.userId] ?? 0;
              const reports = reportCounts[profile.userId] ?? 0;
              const active = pauseActive(profile);
              const expiredPause = pauseExpired(profile);
              const requested = requestUsers.has(profile.userId);

              return (
                <div key={profile.userId} className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <Link
                          href={`/${profile.handle}`}
                          target="_blank"
                          className="font-display text-[17px] font-semibold tracking-[-0.02em] hover:text-accent"
                        >
                          @{profile.handle}
                        </Link>

                        {profile.bannedAt ? (
                          <span className="rounded-full border border-err/40 bg-err/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.01em] text-err">
                            {t("blocked")}
                          </span>
                        ) : active ? (
                          <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.01em] text-amber-300">
                            {t("paused")}
                          </span>
                        ) : expiredPause ? (
                          <span className="rounded-full border border-amber-400/30 bg-amber-400/5 px-2 py-0.5 text-[10px] font-semibold tracking-[0.01em] text-amber-300/80">
                            {t("pause expired")}
                          </span>
                        ) : (
                          <span className="rounded-full border border-ok/30 bg-ok/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.01em] text-ok">
                            {t("live")}
                          </span>
                        )}

                        {profile.role === "curator" && (
                          <span className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.01em] text-accent">
                            {t("mod")}
                          </span>
                        )}

                        {open > 0 && (
                          <span className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10px] font-semibold text-accent">
                            {open === 1
                              ? t("1 report")
                              : t("{count} reports", { count: open })}
                          </span>
                        )}

                        {requested && (
                          <span className="rounded-full border border-err/40 bg-err/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.01em] text-err">
                            {t("block requested")}
                          </span>
                        )}

                        {(pauses > 0 || reports > 0) && (
                          <span className={PILL}>
                            {t("paused {count}× · {reports} reports", {
                              count: pauses,
                              reports,
                            })}
                          </span>
                        )}
                      </div>

                      <p className="mt-1 break-all font-mono text-[11px] text-faint">
                        {profile.email} · {profile.views} {t("views")}
                        {profile.handleBonus > 0
                          ? ` (+${profile.handleBonus} ${t("address slots")})`
                          : ""}{" "}
                        · {t("updated")} {WHEN.format(profile.updatedAt)}
                      </p>

                      {profile.bannedAt && (
                        <p className="mt-1 text-[12px] text-err/90">
                          {t("blocked")} {WHEN.format(profile.bannedAt)}
                          {profile.banReason ? ` — ${profile.banReason}` : ""}
                        </p>
                      )}
                      {!profile.bannedAt && active && (
                        <p className="mt-1 text-[12px] text-amber-300/90">
                          {t("paused")} {WHEN.format(profile.suspendedAt as Date)}
                          {profile.suspendReason
                            ? ` — ${profile.suspendReason}`
                            : ""}
                          {profile.suspendUntil
                            ? ` · ${t("until")} ${WHEN.format(profile.suspendUntil)}`
                            : ` · ${t("indefinite")}`}
                        </p>
                      )}
                    </div>

                    <div className="w-full space-y-2 sm:w-auto sm:min-w-[260px]">
                      {profile.bannedAt ? (
                        <form action={unbanAction}>
                          <input
                            type="hidden"
                            name="handle"
                            value={profile.handle}
                          />
                          <button type="submit" className={BTN}>
                            {t("unblock")}
                          </button>
                        </form>
                      ) : (
                        <>
                          {active && (
                            <form action={unsuspendAction}>
                              <input
                                type="hidden"
                                name="handle"
                                value={profile.handle}
                              />
                              <button type="submit" className={BTN_WARN}>
                                {t("restore page")}
                              </button>
                            </form>
                          )}

                          {!active && (
                            <form
                              action={suspendAction}
                              className="flex items-center gap-2"
                            >
                              <input
                                type="hidden"
                                name="handle"
                                value={profile.handle}
                              />
                              <input
                                name="reason"
                                maxLength={200}
                                placeholder={t("pause reason (optional)")}
                                className={FIELD}
                              />
                              <button type="submit" className={BTN_WARN}>
                                {t("pause")}
                              </button>
                            </form>
                          )}

                          <form
                            action={banAction}
                            className="flex items-center gap-2"
                          >
                            <input
                              type="hidden"
                              name="handle"
                              value={profile.handle}
                            />
                            <input
                              name="reason"
                              maxLength={200}
                              placeholder={t("block reason (optional)")}
                              className={FIELD}
                            />
                            <button type="submit" className={BTN_DANGER}>
                              {t("block")}
                            </button>
                          </form>

                          <div className="flex flex-wrap items-center gap-2">
                            <form action={setRoleAction}>
                              <input
                                type="hidden"
                                name="handle"
                                value={profile.handle}
                              />
                              <input
                                type="hidden"
                                name="role"
                                value={
                                  profile.role === "curator"
                                    ? "user"
                                    : "curator"
                                }
                              />
                              <button type="submit" className={BTN}>
                                {profile.role === "curator"
                                  ? t("remove curator")
                                  : t("make curator")}
                              </button>
                            </form>

                            {profile.handleBonus > 0 && (
                              <form action={resetHandleBonusAction}>
                                <input
                                  type="hidden"
                                  name="handle"
                                  value={profile.handle}
                                />
                                <button type="submit" className={BTN}>
                                  {t("reset +{count} address slots", {
                                    count: profile.handleBonus,
                                  })}
                                </button>
                              </form>
                            )}
                          </div>
                        </>
                      )}

                      <details className="rounded-[14px] border border-line bg-[#0b1220]/40 px-3 py-2">
                        <summary className="cursor-pointer text-[12px] text-muted">
                          {t("badges · {count} granted by admin", {
                            count: grantedIds.length,
                          })}
                        </summary>

                        {grantedIds.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {grantedIds.map((id) => {
                              const badge = BADGES.find(
                                (item) => item.id === id,
                              );
                              if (!badge) return null;
                              return (
                                <form key={id} action={revokeBadgeAction}>
                                  <input
                                    type="hidden"
                                    name="handle"
                                    value={profile.handle}
                                  />
                                  <input
                                    type="hidden"
                                    name="badge"
                                    value={id}
                                  />
                                  <button
                                    type="submit"
                                    title={t("revoke")}
                                    className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-2 py-1 text-[11px] text-accent transition-colors hover:bg-accent/20"
                                  >
                                    {badge.label}
                                    <span aria-hidden="true">×</span>
                                  </button>
                                </form>
                              );
                            })}
                          </div>
                        )}

                        {availableBadges.length > 0 ? (
                          <form
                            action={grantBadgeAction}
                            className="mt-2 flex items-center gap-2"
                          >
                            <input
                              type="hidden"
                              name="handle"
                              value={profile.handle}
                            />
                            <select name="badge" className={FIELD}>
                              {availableBadges.map((badge) => (
                                <option key={badge.id} value={badge.id}>
                                  {badge.label} · {badge.tier}
                                </option>
                              ))}
                            </select>
                            <button type="submit" className={BTN}>
                              {t("grant")}
                            </button>
                          </form>
                        ) : (
                          <p className="mt-2 text-[11.5px] text-faint">
                            {t("every badge is already granted.")}
                          </p>
                        )}
                      </details>

                      <details className="rounded-[14px] border border-line bg-[#0b1220]/40 px-3 py-2">
                        <summary className="cursor-pointer text-[12px] text-muted">
                          {t("team tags · {count} granted by admin", {
                            count: teamTags.length,
                          })}
                        </summary>
                        <p className="mt-2 text-[11.5px] leading-relaxed text-faint">
                          {t(
                            "a team tag or a special badge unlocks the blue check. the owner can hide it, but only you can grant or revoke the mark.",
                          )}
                        </p>

                        {teamTags.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {teamTags.map((tag) => (
                              <form key={tag} action={revokeTeamTagAction}>
                                <input
                                  type="hidden"
                                  name="handle"
                                  value={profile.handle}
                                />
                                <input type="hidden" name="tag" value={tag} />
                                <button
                                  type="submit"
                                  title={t("revoke")}
                                  className="inline-flex items-center gap-1 rounded-full border border-[#1d9bf0]/50 bg-[#1d9bf0]/10 px-2 py-1 font-mono text-[11px] text-[#1d9bf0] transition-colors hover:bg-[#1d9bf0]/20"
                                >
                                  {tag}
                                  <span aria-hidden="true">×</span>
                                </button>
                              </form>
                            ))}
                          </div>
                        )}

                        <form
                          action={grantTeamTagAction}
                          className="mt-2 flex items-center gap-2"
                        >
                          <input
                            type="hidden"
                            name="handle"
                            value={profile.handle}
                          />
                          <input
                            name="tag"
                            className={FIELD}
                            placeholder={t("tag")}
                            maxLength={20}
                            pattern="[a-z0-9-]{1,20}"
                            required
                          />
                          <button type="submit" className={BTN}>
                            {t("grant")}
                          </button>
                        </form>
                      </details>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-10">
        <details>
          <summary className="cursor-pointer font-display text-[18px] font-semibold tracking-[-0.02em]">
            {t("recent moderation log")}
          </summary>
          {log.length === 0 ? (
            <p className="mt-3 text-[12.5px] text-faint">{t("nothing yet.")}</p>
          ) : (
            <ul className="mt-3 space-y-1.5">
              {log.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 rounded-[10px] px-2 py-1 text-[12px] text-muted odd:bg-white/[0.02]"
                >
                  <time
                    dateTime={entry.createdAt.toISOString()}
                    className="font-mono text-[10.5px] text-faint"
                  >
                    {WHEN.format(entry.createdAt)}
                  </time>
                  <span className="text-ink/80">
                    @{entry.actorHandle || t("unknown")}
                  </span>
                  <span>{t(moderationLabel(entry.action))}</span>
                  {entry.targetHandle && (
                    <Link
                      href={`/${entry.targetHandle}`}
                      target="_blank"
                      className="font-mono text-[11px] text-faint hover:text-accent"
                    >
                      @{entry.targetHandle}
                    </Link>
                  )}
                  {entry.reason && (
                    <span className="text-faint">— {entry.reason}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </details>
      </section>

      <footer className="mt-12 border-t border-line pt-5 text-[12px] text-faint">
        {t("appeals go to")}{" "}
        <a
          href={`mailto:${ABUSE_EMAIL}`}
          className="text-muted transition-colors hover:text-ink"
        >
          {ABUSE_EMAIL}
        </a>
        .
      </footer>
    </main>
  );
}
