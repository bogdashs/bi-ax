import Link from "next/link";
import type { ReactNode } from "react";
import type { AdminReport } from "@/lib/db/queries";
import { reportReasonLabel } from "@/lib/reports";

const WHEN = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

/**
 * One page, all its reports. Both panels use this so a moderator never has to
 * click four identical cards to pause one page; actions arrive as children.
 */
export function ReportGroup({
  handle,
  reports,
  children,
}: {
  handle: string;
  reports: AdminReport[];
  children?: ReactNode;
}) {
  const latest = reports[0];
  const older = reports.slice(1);

  return (
    <article className="rounded-[20px] border border-line bg-white/5 p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <Link
          href={`/${handle}`}
          target="_blank"
          className="font-display text-[17px] font-semibold tracking-[-0.02em] hover:text-accent"
        >
          @{handle}
        </Link>
        <span className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10.5px] font-semibold text-accent">
          {reportReasonLabel(latest.reason)}
        </span>
        <span className="rounded-full border border-line bg-ink/5 px-2 py-0.5 font-mono text-[10.5px] text-faint">
          {reports.length} report{reports.length === 1 ? "" : "s"}
        </span>
        <time
          dateTime={latest.createdAt.toISOString()}
          className="font-mono text-[10.5px] text-faint"
        >
          {WHEN.format(latest.createdAt)}
        </time>
      </div>

      {latest.details && (
        <p className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-muted">
          {latest.details}
        </p>
      )}

      {children && (
        <div className="mt-3 flex flex-wrap items-center gap-2">{children}</div>
      )}

      {older.length > 0 && (
        <details className="mt-3 border-t border-line pt-2">
          <summary className="cursor-pointer text-[11.5px] text-faint">
            {older.length} earlier report{older.length === 1 ? "" : "s"}
          </summary>
          <ul className="mt-2 space-y-1.5">
            {older.map((report) => (
              <li key={report.id} className="text-[12px] leading-relaxed text-muted">
                <span className="font-mono text-[10.5px] text-faint">
                  {WHEN.format(report.createdAt)}
                </span>{" "}
                <span className="text-ink/80">
                  {reportReasonLabel(report.reason)}
                </span>
                {report.details ? ` — ${report.details}` : ""}
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}
