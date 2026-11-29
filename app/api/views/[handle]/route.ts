import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { clientIp, clientKey, rateLimit } from "@/lib/auth/rate-limit";
import { getSessionUser } from "@/lib/auth/session";
import {
  getDemoViewCount,
  getProfileOwner,
  getProfileViewCount,
  recordDemoView,
  recordProfileView,
} from "@/lib/db/queries";
import { getDemo } from "@/lib/demos";
import { pauseActive } from "@/lib/moderation";
import { normalizeUsername } from "@/lib/username";

export const dynamic = "force-dynamic";

type Params = Promise<{ handle: string }>;

/**
 * Real view counter. One row per visitor per page per day; the visitor key is
 * a salted hash, so neither IP nor user agent is ever written to the DB. The
 * owner of a profile does not increment it, and banned pages do not either.
 * The same endpoint also counts the seeded demo pages.
 */
export async function POST(
  request: Request,
  { params }: { params: Params },
) {
  const { handle: raw } = await params;

  let handle = raw;
  try {
    handle = decodeURIComponent(raw);
  } catch {
    /* malformed encoding falls through to the validation below */
  }
  handle = normalizeUsername(handle);

  if (!/^[a-z0-9-]{3,20}$/.test(handle)) {
    return NextResponse.json({ views: 0 }, { status: 404 });
  }

  const limit = rateLimit(clientKey(request.headers, "views"), 60, 60_000);
  if (!limit.ok) {
    return NextResponse.json(
      { views: 0, error: "too many requests" },
      { status: 429, headers: { "retry-after": String(limit.retryIn) } },
    );
  }

  const day = new Date().toISOString().slice(0, 10);
  const salt =
    process.env.VIEW_HASH_SALT ??
    process.env.SMARTCAPTCHA_SERVER_KEY ??
    "biax-view-v1";
  const visitorKey = createHash("sha256")
    .update(
      `${day}|${clientIp(request.headers)}|${request.headers.get("user-agent") ?? ""}|${salt}`,
    )
    .digest("hex");

  // Seeded demo pages have no profile row; count them in demo_views.
  const demo = getDemo(handle);
  if (demo) {
    try {
      const views = await recordDemoView({
        slug: demo.slug,
        visitorKey,
        day,
      });
      return NextResponse.json(
        { views },
        { headers: { "cache-control": "no-store" } },
      );
    } catch (error) {
      console.error("[views] could not record a demo view", error);
      return NextResponse.json({ views: 0 }, { status: 503 });
    }
  }

  let owner: Awaited<ReturnType<typeof getProfileOwner>> = null;
  try {
    owner = await getProfileOwner(handle);
  } catch (error) {
    console.error("[views] lookup failed", error);
    return NextResponse.json({ views: 0 }, { status: 503 });
  }

  if (!owner || owner.bannedAt || pauseActive(owner)) {
    return NextResponse.json({ views: 0 }, { status: 404 });
  }

  const session = await getSessionUser();
  if (session?.id === owner.userId) {
    try {
      return NextResponse.json({
        views: await getProfileViewCount(owner.userId),
      });
    } catch {
      return NextResponse.json({ views: 0 });
    }
  }

  try {
    const views = await recordProfileView({
      userId: owner.userId,
      visitorKey,
      day,
    });
    return NextResponse.json(
      { views },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    console.error("[views] could not record a view", error);
    try {
      return NextResponse.json({ views: await getProfileViewCount(owner.userId) });
    } catch {
      return NextResponse.json({ views: 0 }, { status: 503 });
    }
  }
}
