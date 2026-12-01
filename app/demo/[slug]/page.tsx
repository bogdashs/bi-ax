import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicProfile } from "@/components/public-profile";
import { getDemoViewCount } from "@/lib/db/queries";
import { DEMOS, getDemo } from "@/lib/demos";
import { toBiaProfile, type BiaProfile } from "@/lib/profile";
import { SITE } from "@/lib/site";
import { createViewToken } from "@/lib/visitors";

type Params = Promise<{ slug: string }>;

// The layout reads the locale cookie and the demo counter needs Postgres, so
// this route is rendered per request rather than at build time.
export const dynamic = "force-dynamic";

/** Same sentence the root layout uses when there is nothing personal to say. */
const SITE_DESCRIPTION =
  "Music, videos and socials on one page. Grab your name at r1x.lol.";

/** Unfurlers cut at their own length, and not always on a word boundary. */
const MAX_DESCRIPTION = 155;
const MAX_NAME = 50;

/** Static 1200×630 brand tile for pages that have no avatar to show. */
const OG_FALLBACK = `${SITE.url}/og.png`;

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
 * last resort the site line.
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

/** One shape for the share tags, mirroring `app/[handle]/page.tsx`. */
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

export function generateStaticParams() {
  return DEMOS.map((demo) => ({ slug: demo.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  const demo = getDemo(slug);
  // An unknown slug 404s; the layout's site metadata is right for that.
  if (!demo) return {};

  const profile = toBiaProfile(demo);
  return shareMetadata({
    path: `/demo/${demo.slug}`,
    title: profileTitle(profile, demo.slug),
    description: profileDescription(profile),
    avatar: absoluteImage(profile.avatar),
  });
}

export default async function DemoPage({ params }: { params: Params }) {
  const { slug } = await params;
  const demo = getDemo(slug);
  if (!demo) notFound();

  let views = 0;
  try {
    views = await getDemoViewCount(demo.slug);
  } catch (error) {
    console.error("[demo] view count failed", error);
  }

  return (
    <PublicProfile
      handle={demo.slug}
      viewToken={createViewToken(demo.slug)}
      profile={{ ...toBiaProfile(demo), views }}
    />
  );
}
