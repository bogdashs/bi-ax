import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PublicProfile } from "@/components/public-profile";
import { SuspendedProfile } from "@/components/suspended-profile";
import { getDemoViewCount, getProfileByHandle } from "@/lib/db/queries";
import { getDemo } from "@/lib/demos";
import { pauseActive } from "@/lib/moderation";
import {
  mergeProfile,
  toBiaProfile,
  type BiaProfile,
} from "@/lib/profile";
import { RESERVED_USERNAMES } from "@/lib/username";
import { createViewToken } from "@/lib/visitors";

type Params = Promise<{ handle: string }>;

// Profiles change from the editor, so never serve a cached route.
export const dynamic = "force-dynamic";

/** Malformed percent-encoding must 404, not throw. */
function decodeHandle(handle: string) {
  try {
    return decodeURIComponent(handle);
  } catch {
    return handle;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { handle } = await params;
  return { title: `@${handle}` };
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

  let profile: BiaProfile | null = null;
  let banned = false;
  let suspended = false;

  try {
    // jsonb from an older editor (or a hand-seeded row) may miss newer fields;
    // mergeProfile() backfills them before anything reads `links` or `views`.
    const stored = await getProfileByHandle(clean);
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
    } else {
      profile = null;
    }
    banned = Boolean(stored?.bannedAt);
    suspended = stored ? pauseActive(stored) : false;
  } catch (error) {
    // A database outage should render "still free", not a stack trace.
    console.error("[profile] lookup failed", error);
  }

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
