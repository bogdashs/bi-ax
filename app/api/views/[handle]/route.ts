import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { clientKey, rateLimit } from "@/lib/auth/rate-limit";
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
import {
  VISITOR_COOKIE,
  VISITOR_COOKIE_MAX_AGE,
  isBot,
  isPrefetch,
  readVisitorId,
  visitorKeyFor,
} from "@/lib/visitors";

export const dynamic = "force-dynamic";

type Params = Promise<{ handle: string }>;

/**
 * Real view counter. One row per visitor per page per day. The visitor is a
 * random first-party cookie (hashed with the day and a salt before it touches
 * the database); IP + user agent are only the fallback. The owner of a profile
 * does not increment it, bots and prefetches never do, and paused pages don't
 * either. The same endpoint also counts the seeded demo pages.
 */
export async function POST(request: Request, { params }: { params: Params }) {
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

  const userAgent = request.headers.get("user-agent");
  const storedVisitor = readVisitorId(request.headers.get("cookie"));
  const visitorId = storedVisitor ?? randomUUID();
  const shouldSetCookie = !storedVisitor;

  /** Every branch goes through here so the visitor id lands even on a 404. */
  function reply(
    body: { views: number; error?: string },
    init?: { status?: number; headers?: Record<string, string> },
  ) {
    const response = NextResponse.json(body, init);
    if (shouldSetCookie) {
      response.cookies.set(VISITOR_COOKIE, visitorId, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: VISITOR_COOKIE_MAX_AGE,
      });
    }
    return response;
  }

  // A carrier NAT puts thousands of readers behind one IP, so the tight limit
  // belongs to the visitor id; the IP cap only stops an obvious flood.
  const perVisitor = rateLimit(`views:${visitorId}`, 60, 60_000);
  const perIp = rateLimit(clientKey(request.headers, "views-ip"), 600, 60_000);
  const limit = !perVisitor.ok ? perVisitor : !perIp.ok ? perIp : null;
  if (limit) {
    return reply(
      { views: 0, error: "too many requests" },
      { status: 429, headers: { "retry-after": String(limit.retryIn) } },
    );
  }

  const day = new Date().toISOString().slice(0, 10);
  const salt =
    process.env.VIEW_HASH_SALT ??
    process.env.SMARTCAPTCHA_SERVER_KEY ??
    "biax-view-v1";

  // Link unfurlers fetch the page without a reader, and router prefetches are
  // not a visit. Report the current total but never add a row.
  const countsNothing = isBot(userAgent) || isPrefetch(request);
  // Use the fresh id right away: the same key then comes back with the cookie
  // on the next visit and the daily index dedupes it.
  const visitorKey = visitorKeyFor({
    day,
    request,
    visitorId,
    salt,
  });

  // Seeded demo pages have no profile row; count them in demo_views.
  const demo = getDemo(handle);
  if (demo) {
    try {
      const views = countsNothing
        ? await getDemoViewCount(demo.slug)
        : await recordDemoView({ slug: demo.slug, visitorKey, day });
      return reply({ views }, { headers: { "cache-control": "no-store" } });
    } catch (error) {
      console.error("[views] could not record a demo view", error);
      return reply({ views: 0 }, { status: 503 });
    }
  }

  let owner: Awaited<ReturnType<typeof getProfileOwner>> = null;
  try {
    owner = await getProfileOwner(handle);
  } catch (error) {
    console.error("[views] lookup failed", error);
    return reply({ views: 0 }, { status: 503 });
  }

  if (!owner || owner.bannedAt || pauseActive(owner)) {
    return reply({ views: 0 }, { status: 404 });
  }

  const session = await getSessionUser();
  const isOwner = session?.id === owner.userId;
  if (isOwner || countsNothing) {
    try {
      return reply({ views: await getProfileViewCount(owner.userId) });
    } catch {
      return reply({ views: 0 });
    }
  }

  try {
    const views = await recordProfileView({
      userId: owner.userId,
      visitorKey,
      day,
    });
    return reply({ views }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.error("[views] could not record a view", error);
    try {
      const views = await getProfileViewCount(owner.userId);
      return reply({ views });
    } catch {
      return reply({ views: 0 }, { status: 503 });
    }
  }
}
