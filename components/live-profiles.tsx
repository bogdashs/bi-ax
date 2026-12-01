import Link from "next/link";
import { ArrowUpRight, Eye } from "lucide-react";
import { Avatar } from "@/components/avatar";
import type { PublicProfileTile } from "@/lib/db/queries";
import { tr, type Locale } from "@/lib/i18n";

/** "new" only marks pages that really were created in the last three days. */
const FRESH_MS = 72 * 60 * 60 * 1000;

function isFresh(profile: PublicProfileTile) {
  return Date.now() - profile.createdAt.getTime() < FRESH_MS;
}

/** Same compact scale as `CountUp`, but static — a wall should not animate. */
function formatViews(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return Math.round(value).toString();
}

function LiveDot() {
  return (
    <span aria-hidden="true" className="relative flex size-1.5 shrink-0">
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-ok/60" />
      <span className="relative inline-flex size-1.5 rounded-full bg-ok" />
    </span>
  );
}

/**
 * Compact ticker for the hero. It reads like a terminal feed rather than a
 * mock phone, so nothing here can be mistaken for a staged showcase page.
 */
export function LiveFeedPanel({
  profiles,
  locale,
}: {
  profiles: PublicProfileTile[];
  locale: Locale;
}) {
  const t = (text: string, vars?: Record<string, string | number>) =>
    tr(locale, text, vars);
  const rows = profiles.slice(0, 5);

  return (
    <div className="glass relative w-full max-w-[430px] overflow-hidden rounded-[28px]">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
          <LiveDot />
          {t("live feed")}
        </span>
        <span className="font-mono text-[10px] tabular-nums text-faint">
          {t("{count} pages", { count: profiles.length })}
        </span>
      </div>

      {rows.length > 0 ? (
        <ul>
          {rows.map((profile) => (
            <li
              key={profile.userId}
              className="border-b border-line last:border-b-0"
            >
              <Link
                href={`/${profile.handle}`}
                className="group flex items-center gap-3 px-4 py-2.5 transition-colors duration-200 hover:bg-white/4"
              >
                <Avatar
                  name={profile.name}
                  hueA={profile.hueA}
                  hueB={profile.hueB}
                  size={26}
                  src={profile.avatar}
                  shape={profile.avatarShape}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-[13px] font-semibold leading-tight">
                      {profile.name}
                    </span>
                    {isFresh(profile) && (
                      <span
                        aria-hidden="true"
                        className="size-1 shrink-0 rounded-full bg-accent"
                      />
                    )}
                  </span>
                  <span className="block truncate font-mono text-[10px] text-faint">
                    @{profile.handle}
                  </span>
                </span>
                <span
                  className="font-mono text-[10px] tabular-nums text-muted"
                  aria-label={`${formatViews(profile.views)} ${t("views")}`}
                >
                  {formatViews(profile.views)}
                </span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-3 shrink-0 text-faint opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                  strokeWidth={2}
                />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="px-6 py-9 text-center">
          <p className="font-display text-[17px] font-semibold tracking-[-0.01em]">
            {t("no pages on the wall yet")}
          </p>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
            {t("the first name is still free.")}
          </p>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 font-mono text-[10px] text-faint">
        <span>{t("real pages, refreshed on save")}</span>
        {rows.length > 0 && (
          <Link
            href="#live"
            className="inline-flex items-center gap-1 transition-colors hover:text-white"
          >
            {t("see the wall")}
            <ArrowUpRight className="size-3" strokeWidth={2} />
          </Link>
        )}
      </div>
    </div>
  );
}

function ProfileTile({
  profile,
  locale,
}: {
  profile: PublicProfileTile;
  locale: Locale;
}) {
  const t = (text: string) => tr(locale, text);
  const { hueA, hueB } = profile;

  return (
    <Link
      href={`/${profile.handle}`}
      className="group relative isolate flex min-h-[188px] flex-col justify-end overflow-hidden rounded-[24px] border border-line p-4 shadow-[0_14px_30px_-20px_rgba(0,0,0,0.8)] transition-[transform,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-line-strong hover:shadow-[0_24px_44px_-24px_rgba(0,0,0,0.9)]"
    >
      {/* The palette is real profile data, so every tile is visibly its own. */}
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-20 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
        style={{
          background: `linear-gradient(155deg, oklch(0.6 0.13 ${hueA} / 0.45), oklch(0.3 0.06 ${hueB} / 0.6) 58%, oklch(0.17 0.03 258) 100%)`,
        }}
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-20 opacity-80"
        style={{
          backgroundImage: `radial-gradient(90% 70% at 18% 8%, oklch(0.88 0.12 ${hueA} / 0.32), transparent 70%)`,
        }}
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/45 to-transparent"
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 opacity-[0.13]"
        style={{
          backgroundImage:
            "linear-gradient(oklch(1 0 0 / 0.5) 1px, transparent 1px), linear-gradient(90deg, oklch(1 0 0 / 0.5) 1px, transparent 1px)",
          backgroundSize: "26px 26px",
          maskImage: "radial-gradient(85% 85% at 65% 0%, black, transparent 78%)",
          WebkitMaskImage:
            "radial-gradient(85% 85% at 65% 0%, black, transparent 78%)",
        }}
      />

      {isFresh(profile) && (
        <span className="absolute right-3 top-3 rounded-full border border-accent/40 bg-accent/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-accent backdrop-blur-md">
          {t("new")}
        </span>
      )}

      {profile.bio && (
        <p className="mb-2.5 line-clamp-2 max-w-[34ch] text-[12px] leading-snug text-ink/75">
          {profile.bio}
        </p>
      )}

      <div className="flex items-end justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar
            name={profile.name}
            hueA={hueA}
            hueB={hueB}
            size={34}
            src={profile.avatar}
            shape={profile.avatarShape}
            className="grayscale-[45%] transition-[filter] duration-500 group-hover:grayscale-0"
          />
          <span className="min-w-0">
            <span className="block truncate font-display text-[15px] font-semibold leading-tight tracking-[-0.01em]">
              {profile.name}
            </span>
            <span className="block truncate font-mono text-[10.5px] text-ink/60">
              @{profile.handle}
            </span>
          </span>
        </div>

        <span
          className="inline-flex shrink-0 items-center gap-1 font-mono text-[10.5px] tabular-nums text-ink/75"
          aria-label={`${formatViews(profile.views)} ${t("views")}`}
        >
          <Eye aria-hidden="true" className="size-3" strokeWidth={2} />
          {formatViews(profile.views)}
        </span>
      </div>
    </Link>
  );
}

/**
 * The landing's live wall. It renders only real rows from `profiles` (the
 * query already drops banned and paused pages); with no rows it explains the
 * empty wall instead of pretending to have users.
 */
export function LiveProfileWall({
  profiles,
  locale,
}: {
  profiles: PublicProfileTile[];
  locale: Locale;
}) {
  const t = (text: string, vars?: Record<string, string | number>) =>
    tr(locale, text, vars);

  return (
    <section
      id="live"
      className="mx-auto w-[min(1180px,calc(100%-2rem))] scroll-mt-28 pt-20 md:pt-24"
    >
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-ink/4 px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.18em] text-faint">
          <LiveDot />
          {t("live pages")}
          <span aria-hidden="true" className="text-line-strong">
            /
          </span>
          <span className="tabular-nums">
            {t("{count} pages", { count: profiles.length })}
          </span>
        </span>
        <h2 className="mt-4 font-display text-[clamp(2.1rem,5.4vw,3.9rem)] font-semibold leading-[0.92] tracking-[-0.035em]">
          {t("fresh pages, real people")}
        </h2>
        <p className="mx-auto mt-3 max-w-[52ch] text-[14px] leading-relaxed text-ink/70">
          {t(
            "no mockups, no placeholders — every card below is a page someone saved, with its real view count.",
          )}
        </p>
      </div>

      {profiles.length > 0 ? (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {profiles.map((profile) => (
            <ProfileTile
              key={profile.userId}
              profile={profile}
              locale={locale}
            />
          ))}
        </div>
      ) : (
        <div className="glass-soft mt-8 rounded-[24px] border-dashed px-6 py-14 text-center">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-faint">
            {t("0 pages live")}
          </p>
          <p className="mx-auto mt-3 max-w-[34ch] font-display text-[22px] font-semibold leading-tight tracking-[-0.02em]">
            {t("the wall fills the moment someone claims a name.")}
          </p>
          <p className="mx-auto mt-2 max-w-[42ch] text-[13.5px] leading-relaxed text-muted">
            {t(
              "real pages only. no demo cards, no invented view counts — the first tile is yours if you take the name.",
            )}
          </p>
        </div>
      )}
    </section>
  );
}
