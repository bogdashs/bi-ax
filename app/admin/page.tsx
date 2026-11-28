import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminUnlock } from "@/components/admin-unlock";
import {
  banAction,
  lockAdminAction,
  reportStatusAction,
  unbanAction,
} from "./actions";
import { getAdminUser, isAdminUnlocked } from "@/lib/auth/admin";
import {
  listOpenReports,
  listProfilesForAdmin,
  type AdminProfile,
  type AdminReport,
} from "@/lib/db/queries";
import { ABUSE_EMAIL, reportReasonLabel } from "@/lib/reports";

export const dynamic = "force-dynamic";

export const metadata = { title: "admin" };

const WHEN = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

const BTN =
  "rounded-full border border-line bg-white/5 px-3.5 py-2 text-[12px] font-medium text-muted transition-colors hover:bg-white/10 hover:text-ink";

const BTN_DANGER =
  "rounded-full border border-err/40 bg-err/10 px-3.5 py-2 text-[12px] font-medium text-err transition-colors hover:bg-err/20";

export default async function AdminPage() {
  const admin = await getAdminUser();
  // A stranger sees a plain 404: /admin should not exist for them.
  if (!admin) notFound();

  // Second factor: an allowed account still needs the env password.
  if (!(await isAdminUnlocked(admin))) {
    return <AdminUnlock />;
  }

  let profiles: AdminProfile[] = [];
  let reports: AdminReport[] = [];
  let failed = false;

  try {
    [profiles, reports] = await Promise.all([
      listProfilesForAdmin(),
      listOpenReports(),
    ]);
  } catch (error) {
    console.error("[admin] could not load moderation data", error);
    failed = true;
  }

  const openByHandle = new Map<string, number>();
  for (const report of reports) {
    openByHandle.set(report.handle, (openByHandle.get(report.handle) ?? 0) + 1);
  }

  const banned = profiles.filter((profile) => profile.bannedAt).length;

  return (
    <main className="mx-auto w-full max-w-[980px] px-5 py-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <Link
            href="/"
            className="font-display text-[18px] font-semibold tracking-[-0.02em]"
          >
            bi.ax
          </Link>
          <span className="text-[12.5px] text-faint">admin</span>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/dashboard" className={BTN}>
            editor
          </Link>
          <form action={lockAdminAction}>
            <button type="submit" className={BTN}>
              lock
            </button>
          </form>
          <a href="/api/logout" className={BTN}>
            log out
          </a>
        </div>
      </header>

      <h1 className="mt-10 font-display text-[40px] font-semibold leading-[0.95] tracking-[-0.03em]">
        moderation
      </h1>
      <p className="mt-3 max-w-[560px] text-[13.5px] leading-relaxed text-muted">
        ban a page to replace it with &quot;unavailable&quot;; the account and
        its files stay in the database, so unbanning restores everything.
        reports land here the moment someone hits &quot;report&quot;.
      </p>
      <p className="mt-2 font-mono text-[11px] text-faint">
        {profiles.length} pages · {banned} banned · {reports.length} open
        reports
      </p>

      {failed && (
        <p className="mt-6 rounded-[16px] border border-err/40 bg-err/10 px-4 py-3 text-[12.5px] text-err">
          couldn&apos;t load moderation data — is the database running?
        </p>
      )}

      <section className="mt-10">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em]">
            open reports
          </h2>
          <span className="font-mono text-[11px] text-faint">
            {reports.length}
          </span>
        </div>

        {reports.length === 0 ? (
          <p className="mt-3 rounded-[16px] border border-line bg-white/5 px-4 py-4 text-[13px] text-faint">
            nothing open right now.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {reports.map((report) => (
              <article
                key={report.id}
                className="rounded-[20px] border border-line bg-white/5 p-4"
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <Link
                    href={`/${report.handle}`}
                    target="_blank"
                    className="font-display text-[17px] font-semibold tracking-[-0.02em] hover:text-accent"
                  >
                    @{report.handle}
                  </Link>
                  <span className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10.5px] font-semibold text-accent">
                    {reportReasonLabel(report.reason)}
                  </span>
                  <time
                    dateTime={report.createdAt.toISOString()}
                    className="font-mono text-[10.5px] text-faint"
                  >
                    {WHEN.format(report.createdAt)}
                  </time>
                </div>

                {report.details && (
                  <p className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-muted">
                    {report.details}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <form action={banAction}>
                    <input type="hidden" name="handle" value={report.handle} />
                    <input
                      type="hidden"
                      name="reason"
                      value={reportReasonLabel(report.reason)}
                    />
                    <button type="submit" className={BTN_DANGER}>
                      ban page
                    </button>
                  </form>

                  <form action={reportStatusAction}>
                    <input type="hidden" name="id" value={report.id} />
                    <input type="hidden" name="status" value="resolved" />
                    <button type="submit" className={BTN}>
                      mark handled
                    </button>
                  </form>

                  <form action={reportStatusAction}>
                    <input type="hidden" name="id" value={report.id} />
                    <input type="hidden" name="status" value="dismissed" />
                    <button type="submit" className={BTN}>
                      dismiss
                    </button>
                  </form>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mt-10">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em]">
            pages
          </h2>
          <span className="font-mono text-[11px] text-faint">
            {profiles.length}
          </span>
        </div>

        {profiles.length === 0 && !failed ? (
          <p className="mt-3 rounded-[16px] border border-line bg-white/5 px-4 py-4 text-[13px] text-faint">
            no pages yet.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-line overflow-hidden rounded-[20px] border border-line bg-white/5">
            {profiles.map((profile) => (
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
                        <span className="rounded-full border border-err/40 bg-err/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-err">
                          banned
                        </span>
                      ) : (
                        <span className="rounded-full border border-ok/30 bg-ok/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ok">
                          live
                        </span>
                      )}
                      {openByHandle.has(profile.handle) && (
                        <span className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10px] font-semibold text-accent">
                          {openByHandle.get(profile.handle)} report
                          {(openByHandle.get(profile.handle) ?? 0) === 1
                            ? ""
                            : "s"}
                        </span>
                      )}
                    </div>

                    <p className="mt-1 break-all font-mono text-[11px] text-faint">
                      {profile.email} · updated{" "}
                      {WHEN.format(profile.updatedAt)}
                    </p>

                    {profile.bannedAt && (
                      <p className="mt-1 text-[12px] text-err/90">
                        banned {WHEN.format(profile.bannedAt)}
                        {profile.banReason ? ` — ${profile.banReason}` : ""}
                      </p>
                    )}
                  </div>

                  {profile.bannedAt ? (
                    <form action={unbanAction}>
                      <input
                        type="hidden"
                        name="handle"
                        value={profile.handle}
                      />
                      <button type="submit" className={BTN}>
                        unban
                      </button>
                    </form>
                  ) : (
                    <form
                      action={banAction}
                      className="flex w-full items-center gap-2 sm:w-auto"
                    >
                      <input
                        type="hidden"
                        name="handle"
                        value={profile.handle}
                      />
                      <input
                        name="reason"
                        maxLength={200}
                        placeholder="reason (optional)"
                        className="min-w-0 flex-1 rounded-full border border-line bg-[#0b1220]/70 px-3.5 py-2 text-[12px] text-ink outline-none transition-colors placeholder:text-faint/70 focus:border-accent/50 sm:w-[200px]"
                      />
                      <button type="submit" className={BTN_DANGER}>
                        ban
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <footer className="mt-12 border-t border-line pt-5 text-[12px] text-faint">
        appeals go to{" "}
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
