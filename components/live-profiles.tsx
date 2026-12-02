import Link from "next/link";
import { ArrowUpRight, Eye } from "lucide-react";
import { Avatar } from "@/components/avatar";
import type { PublicProfileTile } from "@/lib/db/queries";
import { tr, type Locale } from "@/lib/i18n";

/** "new" only marks pages that really were created in the last three days. */
const FRESH_MS = 72 * 60 * 60 * 1000;

/** One row's height, shared by the markup and the marquee keyframe. */
const ROW_HEIGHT = 64;

function isFresh(profile: PublicProfileTile) {
  return Date.now() - profile.createdAt.getTime() < FRESH_MS;
}

/** Same compact scale as `CountUp`, but static — a wall should not animate. */
function formatViews(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return Math.round(value).toString();
}

/**
 * Repeats the whole list of real rows until one copy is tall enough to cover
 * the panel, the way any marquee repeats its content. Repeating whole cycles
 * (never a partial one) keeps the seam free of two identical neighbours.
 */
function fillRows(profiles: PublicProfileTile[], min: number) {
  if (profiles.length === 0) return [];
  const repeats = Math.ceil(min / profiles.length);
  const rows: PublicProfileTile[] = [];
  for (let round = 0; round < repeats; round += 1) {
    rows.push(...profiles);
  }
  return rows;
}

function FeedRow({
  profile,
  locale,
  clone,
}: {
  profile: PublicProfileTile;
  locale: Locale;
  /** The second copy exists only to close the loop, so it holds no links. */
  clone: boolean;
}) {
  const t = (text: string) => tr(locale, text);

  const body = (
    <>
      <Avatar
        name={profile.name}
        hueA={profile.hueA}
        hueB={profile.hueB}
        size={34}
        src={profile.avatar}
        shape={profile.avatarShape}
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-display text-[15px] font-semibold leading-tight tracking-[-0.01em]">
            {profile.name}
          </span>
          {isFresh(profile) && (
            <span
              aria-hidden="true"
              className="size-1 shrink-0 rounded-full bg-accent"
            />
          )}
        </span>
        <span className="mt-0.5 block truncate text-[12px] leading-tight tabular-nums text-muted">
          {profile.views === 1
            ? t("1 view")
            : `${formatViews(profile.views)} ${t("views")}`}
        </span>
      </span>
      <ArrowUpRight
        aria-hidden="true"
        className={`size-3.5 shrink-0 text-faint opacity-0 transition-opacity duration-200 ${
          clone ? "" : "group-hover:opacity-100"
        }`}
        strokeWidth={2}
      />
    </>
  );

  if (clone) {
    return (
      <div
        className="flex items-center gap-3 border-b border-line px-5"
        style={{ height: ROW_HEIGHT }}
      >
        {body}
      </div>
    );
  }

  return (
    <Link
      href={`/${profile.handle}`}
      className="group flex items-center gap-3 border-b border-line px-5 transition-colors duration-200 hover:bg-white/4"
      style={{ height: ROW_HEIGHT }}
    >
      {body}
    </Link>
  );
}

/**
 * The hero feed. It is a pure, endlessly scrolling list of real pages: avatar,
 * name and the actual view counter, repeating without a seam. The duplicate
 * copy is `aria-hidden` and holds no links, so keyboard and screen-reader users
 * meet every page exactly once. CSS owns the motion (`.feed-marquee`), which
 * makes this stay a server component; reduced motion gets the static list.
 */
export function LiveFeedPanel({
  profiles,
  locale,
}: {
  profiles: PublicProfileTile[];
  locale: Locale;
}) {
  const t = (text: string) => tr(locale, text);
  // One copy has to outrun the tallest viewport (lg) or the loop would
  // expose a gap at the seam. Every fetched page rides the marquee, so the
  // feed keeps rotating through the whole window instead of a handful.
  const rows = fillRows(profiles, 8);

  if (rows.length === 0) {
    return (
      <div className="glass w-full max-w-[430px] rounded-[28px] px-7 py-12 text-center">
        <p className="font-display text-[19px] font-semibold tracking-[-0.01em]">
          {t("the wall is still quiet")}
        </p>
        <p className="mx-auto mt-2 max-w-[30ch] text-[13px] leading-relaxed text-muted">
          {t("the first name is free — the feed starts with it.")}
        </p>
      </div>
    );
  }

  return (
    <div className="glass relative w-full max-w-[430px] overflow-hidden rounded-[28px] lg:max-w-[560px]">
      <div
        className="feed-marquee-viewport relative h-[352px] overflow-hidden sm:h-[416px] lg:h-[480px]"
        style={{
          maskImage:
            "linear-gradient(to bottom, transparent, black 12%, black 88%, transparent)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent, black 12%, black 88%, transparent)",
        }}
      >
        <div
          className="feed-marquee"
          style={{
            ["--feed-duration" as string]: `${rows.length * 4.2}s`,
          }}
        >
          {[false, true].map((clone) => (
            <div
              key={clone ? "duplicate" : "live"}
              aria-hidden={clone ? "true" : undefined}
              data-feed-clone={clone ? "true" : undefined}
            >
              {rows.map((profile, index) => (
                <FeedRow
                  key={`${profile.userId}-${index}`}
                  profile={profile}
                  locale={locale}
                  clone={clone}
                />
              ))}
            </div>
          ))}
        </div>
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
        <span className="absolute right-3 top-3 rounded-full border border-accent/40 bg-accent/15 px-2 py-0.5 text-[10.5px] font-semibold text-accent backdrop-blur-md">
          {t("new")}
        </span>
      )}

      {/* The counter sits in the corner so the bottom row belongs to the name:
          a two-column wall on a phone is too narrow for both. */}
      <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-line bg-black/45 px-2 py-0.5 text-[11px] tabular-nums text-ink/80 backdrop-blur-md">
        <Eye aria-hidden="true" className="size-3" strokeWidth={2} />
        {formatViews(profile.views)}
        <span className="sr-only"> {t("views")}</span>
      </span>

      {profile.bio && (
        <p className="mb-2.5 line-clamp-2 max-w-[34ch] text-[12px] leading-snug text-ink/75">
          {profile.bio}
        </p>
      )}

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
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-[15px] font-semibold leading-tight tracking-[-0.01em]">
            {profile.name}
          </span>
          <span className="block truncate font-mono text-[10.5px] text-ink/60">
            @{profile.handle}
          </span>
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
  // The wall is a showcase, not an archive: four newest pages keep the grid
  // readable however many people join. The scrolling feed above still rotates
  // through its own set, so nobody disappears from the landing entirely.
  const wall = profiles.slice(0, 4);

  return (
    <section
      id="live"
      className="mx-auto w-[min(1180px,calc(100%-2rem))] scroll-mt-28 pt-20 md:pt-24"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h2 className="font-display text-[clamp(2rem,4.6vw,3.4rem)] font-semibold leading-[0.92] tracking-[-0.03em]">
            {t("the wall")}
          </h2>
          {profiles.length > 0 && (
            <p className="mt-3 max-w-[46ch] text-[14px] leading-relaxed text-ink/70">
              {t("the last {count} — saved pages, with their real view counts.", {
                count: wall.length,
              })}
            </p>
          )}
        </div>

        <Link
          href="/register"
          className="group inline-flex items-center gap-1.5 pb-1 text-[13.5px] text-muted transition-colors hover:text-ink"
        >
          {t("claim the next name")}
          <ArrowUpRight
            className="size-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            strokeWidth={2}
          />
        </Link>
      </div>

      {wall.length > 0 ? (
        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {wall.map((profile) => (
            <ProfileTile
              key={profile.userId}
              profile={profile}
              locale={locale}
            />
          ))}
        </div>
      ) : (
        <div className="glass-soft mt-8 rounded-[24px] border-dashed px-6 py-14 text-center">
          <p className="mx-auto max-w-[30ch] font-display text-[23px] font-semibold leading-tight tracking-[-0.02em]">
            {t("no pages on the wall yet")}
          </p>
          <p className="mx-auto mt-2.5 max-w-[42ch] text-[13.5px] leading-relaxed text-muted">
            {t("the wall fills the moment someone claims a name.")}
          </p>
        </div>
      )}
    </section>
  );
}
