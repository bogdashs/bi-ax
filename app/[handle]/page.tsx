import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PublicProfile } from "@/components/public-profile";
import { SuspendedProfile } from "@/components/suspended-profile";
import {
  getDemoViewCount,
  getProfileByHandleCached,
} from "@/lib/db/queries";
import { getDemo } from "@/lib/demos";
import { pauseActive } from "@/lib/moderation";
import {
  mergeProfile,
  toBiaProfile,
  type BiaProfile,
} from "@/lib/profile";
import { SITE } from "@/lib/site";
import { RESERVED_USERNAMES } from "@/lib/username";
import { createViewToken } from "@/lib/visitors";

type Params = Promise<{ handle: string }>;

// Profiles change from the editor, so never serve a cached route.
export const dynamic = "force-dynamic";

/** Same sentence the root layout uses when there is nothing personal to say. */
const SITE_DESCRIPTION =
  "Music, videos and socials on one page. Grab your name at r1x.lol.";

/** Unfurlers cut at their own length, and not always on a word boundary. */
const MAX_DESCRIPTION = 155;
const MAX_NAME = 50;

/** Static 1200×630 brand tile for pages that have no avatar to show. */
const OG_FALLBACK = `${SITE.url}/og.png`;

/** Malformed percent-encoding must 404, not throw. */
function decodeHandle(handle: string) {
  try {
    return decodeURIComponent(handle);
  } catch {
    return handle;
  }
}

/** Metadata must never escape its own length budget. */
function clamp(value: string, max: number): string {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;

  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  const head = (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut)
    .replace(/[\s,.;:!?—–-]+$/, "");

  return `${head || cut.trimEnd()}…`;
}

/**
 * Stored avatar (`/api/media/…`, `/media/…` or a remote URL) to an absolute
 * URL. The empty string and the old `idb:` device refs cannot be unfurled.
 */
function absoluteImage(value: string | undefined): string | null {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw || raw.startsWith("idb:")) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("//")) return `https:${raw}`;
  if (raw.startsWith("/")) return `${SITE.url}${raw}`;
  return null;
}

/** "MILA (@mila)" — the name the card shows, plus the address it lives at. */
function profileTitle(profile: BiaProfile, handle: string): string {
  const name = clamp(profile.name ?? "", MAX_NAME);
  // A name that is literally the address adds nothing to the address.
  if (!name || name === handle) return `@${handle}`;
  return `${name} (@${handle})`;
}

/**
 * Bio first; without one, a sentence built from the role/name; and only as a
 * last resort the site line. A profile with nothing filled in still unfurls.
 */
function profileDescription(profile: BiaProfile): string {
  const name = clamp(profile.name ?? "", MAX_NAME);
  const role = clamp(profile.role ?? "", MAX_NAME);
  const bio = clamp(profile.bio ?? "", MAX_DESCRIPTION);

  if (bio) return bio;
  if (role) {
    return clamp(
      name
        ? `${name} — ${role}. Links, music and socials on r1x.lol.`
        : `${role} on r1x.lol — links, music and socials on one page.`,
      MAX_DESCRIPTION,
    );
  }
  if (name) {
    return clamp(
      `${name} on r1x.lol — links, music and socials on one page.`,
      MAX_DESCRIPTION,
    );
  }
  return SITE_DESCRIPTION;
}

/**
 * One shape for the share tags. `avatar` is already absolute and null when the
 * page has none, in which case the static brand tile is used.
 */
function shareMetadata(input: {
  path: string;
  title: string;
  description: string;
  avatar: string | null;
}): Metadata {
  const url = `${SITE.url}${input.path}`;
  const image = input.avatar ?? OG_FALLBACK;
  const imageTags = input.avatar
    ? { url: image, alt: input.title }
    : { url: image, width: 1200, height: 630, alt: input.title };

  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: url },
    openGraph: {
      type: "profile",
      url,
      siteName: SITE.brand,
      title: input.title,
      description: input.description,
      images: [imageTags],
    },
    // A square avatar is cropped badly by summary_large_image.
    twitter: {
      card: "summary",
      title: input.title,
      description: input.description,
      images: [image],
    },
  };
}

/**
 * Neutral tags for a hidden page or a handle that does not exist. No name, bio,
 * avatar or self-canonical goes in: the page body already refuses the payload,
 * and the tags must not put it back.
 */
function unavailableMetadata(): Metadata {
  const title = "page unavailable";
  const description = "This page is not available right now.";

  return {
    title,
    description,
    openGraph: {
      type: "website",
      siteName: SITE.brand,
      title,
      description,
      images: [{ url: OG_FALLBACK, width: 1200, height: 630, alt: SITE.brand }],
    },
    twitter: {
      card: "summary",
      title,
      description,
      images: [OG_FALLBACK],
    },
  };
}

type ResolvedAccount = {
  profile: BiaProfile | null;
  banned: boolean;
  suspended: boolean;
};

/**
 * The stored row, merged and checked for moderation — the page body and the
 * share tags both read this. The query itself is request-cached, so resolving
 * twice costs one database round-trip.
 */
async function resolveAccount(clean: string): Promise<ResolvedAccount> {
  let profile: BiaProfile | null = null;
  let banned = false;
  let suspended = false;

  try {
    // jsonb from an older editor (or a hand-seeded row) may miss newer fields;
    // mergeProfile() backfills them before anything reads `links` or `views`.
    const stored = await getProfileByHandleCached(clean);
    if (stored) {
      const merged = mergeProfile({
        ...stored.profile,
        views: stored.views,
      });
      // The owner may have removed an address after selecting it for the card.
      const owned = new Set(stored.handles);
      merged.cardHandles = merged.cardHandles.filter((handle) =>
        owned.has(handle),
      );
      // Very old payloads defaulted to the handle stored inside the JSON,
      // which can be stale after a rename; fall back to the live primary.
      if (
        !Array.isArray(stored.profile.cardHandles) &&
        merged.cardHandles.length === 0 &&
        stored.handles[0]
      ) {
        merged.cardHandles = [stored.handles[0]];
      }
      profile = merged;
    }
    banned = Boolean(stored?.bannedAt);
    suspended = stored ? pauseActive(stored) : false;
  } catch (error) {
    // A database outage should render "still free", not a stack trace.
    console.error("[profile] lookup failed", error);
  }

  return { profile, banned, suspended };
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { handle } = await params;
  const clean = decodeHandle(handle).toLowerCase();

  // Demo names are owned by the platform and always win, exactly like the body.
  const demo = getDemo(clean);
  if (demo) {
    const profile = toBiaProfile(demo);
    return shareMetadata({
      path: `/${clean}`,
      title: profileTitle(profile, clean),
      description: profileDescription(profile),
      avatar: absoluteImage(profile.avatar),
    });
  }

  // A malformed or reserved name 404s; the layout's site metadata is right.
  if (!/^[a-z0-9-]{3,20}$/.test(clean) || RESERVED_USERNAMES.has(clean)) {
    return {};
  }

  // resolveAccount() already turns a failed lookup into "no profile", so this
  // can never throw and the page still renders.
  const { profile, banned, suspended } = await resolveAccount(clean);
  // A hidden page gets neutral tags: the same rule the body applies.
  if (banned || suspended) return unavailableMetadata();
  // No row (or no database): the body shows the free-handle card, so the tags
  // stay the generic site ones instead of inventing a person.
  if (!profile) return {};

  return shareMetadata({
    path: `/${clean}`,
    title: profileTitle(profile, clean),
    description: profileDescription(profile),
    avatar: absoluteImage(profile.avatar),
  });
}

export default async function HandlePage({ params }: { params: Params }) {
  const { handle } = await params;
  const clean = decodeHandle(handle).toLowerCase();
  const viewToken = createViewToken(clean);

  // Demo names are owned by the platform and always win.
  const demo = getDemo(clean);
  if (demo) {
    let views = 0;
    try {
      views = await getDemoViewCount(demo.slug);
    } catch (error) {
      console.error("[profile] demo view count failed", error);
    }
    return (
      <PublicProfile
        handle={clean}
        viewToken={viewToken}
        profile={{ ...toBiaProfile(demo), views }}
      />
    );
  }

  if (!/^[a-z0-9-]{3,20}$/.test(clean) || RESERVED_USERNAMES.has(clean)) {
    notFound();
  }

  const { profile, banned, suspended } = await resolveAccount(clean);

  // Do not render the payload of a hidden page at all — hiding it in CSS would
  // still ship the links and media to the visitor.
  if (banned) return <SuspendedProfile handle={clean} state="blocked" />;
  if (suspended) return <SuspendedProfile handle={clean} state="paused" />;

  return (
    <PublicProfile
      handle={clean}
      viewToken={viewToken}
      profile={profile}
      reportable={Boolean(profile)}
    />
  );
}
