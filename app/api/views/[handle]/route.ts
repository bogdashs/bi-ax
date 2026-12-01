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
import {
  consumeViewToken,
  isBot,
  isPrefetch,
  networkPrefix,
  visitorKeyFor,
} from "@/lib/visitors";

export const dynamic = "force-dynamic";

type Params = Promise<{ handle: string }>;

/** One warning per process; a misconfigured proxy is not a per-request event. */
let warnedNoAddress = false;

/**
 * Real view counter. One row per network prefix + browser class per page per
 * day, so clearing cookies, opening incognito or flipping airplane mode does
 * not mint a view: none of those change the address block the request comes
 * from. The reader is identified by the /24 (IPv4) or /64 (IPv6) prefix plus a
 * coarse platform+browser class, hashed with a salt before it touches the
 * database; the exact address and the user agent are never stored.
 *
 * The count is also gated on a single-use token minted by the server render, so
 * a blind POST loop does not work. Bots, link unfurlers, prefetches, paused
 * pages and the owner never increment.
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
  const prefix = networkPrefix(clientIp(request.headers));

  // A proxy that forwards no address header would collapse every visitor into
  // one daily view. That is a deployment bug, not traffic.
  const noAddress =
    prefix === "local" && process.env.NODE_ENV === "production";
  if (noAddress && !warnedNoAddress) {
    warnedNoAddress = true;
    console.warn(
      "[views] no client address in the request headers; every visitor shares one view key. Check the proxy's X-Real-IP / X-Forwarded-For.",
    );
  }

  // Link unfurlers fetch the page without a reader, and router prefetches are
  // not a visit. Report the current total but never add a row.
  const countsNothing = isBot(userAgent) || isPrefetch(request);

  // Only a page that was actually rendered can be counted. A missing or used
  // token leaves the number alone and looks like a normal response, so a
  // script cannot tell a rejected count from an accepted one.
  const token = new URL(request.url).searchParams.get("t");
  const countable = !countsNothing && consumeViewToken(handle, token);

  // Rate limits are checked only for requests that would actually count, so a
  // bot cannot spend a network's quota and lock real readers out. A carrier NAT
  // puts many readers behind one address, so the per-network cap is the
  // meaningful one; the IP cap only stops an obvious flood.
  if (countable) {
    const perNetwork = rateLimit(`views-net:${prefix}`, 60, 60_000);
    const perIp = rateLimit(
      clientKey(request.headers, "views-ip"),
      600,
      60_000,
    );
    const limit = !perNetwork.ok ? perNetwork : !perIp.ok ? perIp : null;
    if (limit) {
      return NextResponse.json(
        { views: 0, error: "too many requests" },
        {
          status: 429,
          headers: {
            "retry-after": String(limit.retryIn),
            "cache-control": "no-store",
          },
        },
      );
    }
  }

  const day = new Date().toISOString().slice(0, 10);
  const salt =
    process.env.VIEW_HASH_SALT ??
    process.env.SMARTCAPTCHA_SERVER_KEY ??
    "biax-view-v1";

  const visitorKey = visitorKeyFor({ day, request, salt });

  // Seeded demo pages have no profile row; count them in demo_views.
  const demo = getDemo(handle);
  if (demo) {
    try {
      const views = countable
        ? await recordDemoView({ slug: demo.slug, visitorKey, day })
        : await getDemoViewCount(demo.slug);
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
  const isOwner = session?.id === owner.userId;
  if (isOwner || !countable) {
    try {
      return NextResponse.json(
        { views: await getProfileViewCount(owner.userId) },
        { headers: { "cache-control": "no-store" } },
      );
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
      const views = await getProfileViewCount(owner.userId);
      return NextResponse.json({ views });
    } catch {
      return NextResponse.json({ views: 0 }, { status: 503 });
    }
  }
}
