"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Flame, Users } from "lucide-react";
import { useTr } from "@/components/locale-provider";
import { formatViews } from "@/lib/profile";

type Day = { day: string; count: number };

const WINDOWS = [7, 30, 90, 365] as const;
type WindowDays = (typeof WINDOWS)[number];

/**
 * The stats view. Every number here comes from `profile_views`, which stores
 * one row per network prefix + browser class per day — so "readers" means
 * distinct networks, not page loads. The note under the chart says that out
 * loud instead of pretending the counter is a headcount.
 */
export function StatsView({
  daily,
  totalViews,
}: {
  daily: Day[];
  totalViews: number;
}) {
  const t = useTr();
  const [days, setDays] = useState<WindowDays>(30);

  const series = useMemo(() => {
    const counts = new Map(daily.map((row) => [row.day, row.count]));
    const now = new Date();
    const today = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
    );
    const out: Day[] = [];
    for (let i = days - 1; i >= 0; i -= 1) {
      const key = new Date(today - i * 86_400_000).toISOString().slice(0, 10);
      out.push({ day: key, count: counts.get(key) ?? 0 });
    }
    return out;
  }, [daily, days]);

  const sum = series.reduce((total, row) => total + row.count, 0);
  const best = series.reduce(
    (top, row) => (row.count > top.count ? row : top),
    { day: "", count: 0 },
  );
  const max = Math.max(1, ...series.map((row) => row.count));
  const activeDays = series.filter((row) => row.count > 0).length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[clamp(1.9rem,5vw,2.8rem)] font-semibold leading-none tracking-[-0.03em]">
            {t("page stats")}
          </h1>
          <p className="mt-2 text-[12.5px] text-faint">
            {t("total views")}: {formatViews(totalViews)}
          </p>
        </div>

        <div
          role="group"
          aria-label={t("period")}
          className="flex items-center gap-0.5 rounded-full border border-line bg-ink/[0.03] p-1"
        >
          {WINDOWS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setDays(value)}
              aria-pressed={days === value}
              className={`rounded-full px-3 py-1.5 text-[12px] transition-colors duration-200 ${
                days === value
                  ? "bg-accent font-semibold text-bg"
                  : "text-muted hover:text-ink"
              }`}
            >
              {t("{days} days", { days: value })}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-2 sm:grid-cols-3">
        <Metric
          icon={<Users className="size-4" strokeWidth={2} />}
          label={t("readers in this window")}
          value={formatViews(sum)}
        />
        <Metric
          icon={<Flame className="size-4" strokeWidth={2} />}
          label={t("best day")}
          value={best.count > 0 ? formatViews(best.count) : "—"}
          note={best.day || undefined}
        />
        <Metric
          icon={<CalendarDays className="size-4" strokeWidth={2} />}
          label={t("days with readers")}
          value={`${activeDays} / ${days}`}
        />
      </div>

      <div className="mt-4 rounded-[22px] border border-line bg-ink/[0.02] p-4">
        {sum === 0 ? (
          <p className="py-10 text-center text-[13px] text-muted">
            {t("no readers in this window yet.")}
          </p>
        ) : (
          <div
            role="img"
            aria-label={t("{count} readers over {days} days", {
              count: sum,
              days,
            })}
            className="flex h-[180px] items-end gap-[1px]"
          >
            {series.map((row) => (
              <div
                key={row.day}
                title={`${row.day} · ${row.count}`}
                className="group flex h-full min-w-0 flex-1 items-end"
              >
                <div
                  className={`w-full rounded-t-[2px] transition-colors duration-150 ${
                    row.count > 0
                      ? "bg-accent/65 group-hover:bg-accent"
                      : "bg-ink/10"
                  }`}
                  style={{
                    height: row.count
                      ? `${Math.max(3, (row.count / max) * 100)}%`
                      : "2%",
                  }}
                />
              </div>
            ))}
          </div>
        )}

        <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3 font-mono text-[10.5px] text-faint">
          <span>{series[0]?.day}</span>
          <span>{series[series.length - 1]?.day}</span>
        </div>
      </div>

      <p className="mt-3 text-[11.5px] leading-relaxed text-faint">
        {t(
          "each reader counts once per network and browser per day — this is not a page-load counter.",
        )}
      </p>
    </div>
  );
}

function Metric({
  icon,
  label,
  value,
  note,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className="rounded-[18px] border border-line bg-ink/[0.03] px-4 py-3.5">
      <div className="flex items-center gap-1.5 text-faint">
        {icon}
        <span className="text-[11px]">{label}</span>
      </div>
      <p className="mt-1.5 font-display text-[26px] font-semibold leading-none tracking-[-0.02em]">
        {value}
      </p>
      {note && <p className="mt-1 font-mono text-[10.5px] text-faint">{note}</p>}
    </div>
  );
}
