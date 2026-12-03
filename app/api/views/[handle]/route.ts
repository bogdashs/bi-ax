import { NextResponse } from "next/server";
import { clientIp, clientKey, rateLimit } from "@/lib/auth/rate-limit";
import { getSessionUser } from "@/lib/auth/session";
import { getProfileOwner } from "@/lib/db/queries";
import { getDemo } from "@/lib/demos";
import { pauseActive } from "@/lib/moderation";
import { normalizeUsername } from "@/lib/username";
import { VIEW_MIN_AGE_MS } from "@/lib/view-constants";
import { claimView } from "@/lib/view-buffer";
import {
  isBot,
  isPrefetch,
  networkPrefix,
  verifyViewToken,
  visitorHashFor,
} from "@/lib/visitors";

export const dynamic = "force-dynamic";

type Params = Promise<{ handle: string }>;

/**
 * One counted view is one rendered page that stayed visible long enough for the
 * client to send its single-use token, and one visit per client per profile per
 * 24 hours. The visit key is a salted IP + coarse user-agent family hash kept
 * only in an in-memory TTL cache; the raw address and UA never reach Postgres.
 *
 * Accepted views are buffered in memory and flushed in batches, so this route
 * never updates the profile row on the request path.
 */
const VIEWS_PER_NETWORK_PER_MINUTE = 1200;
const VIEWS_PER_IP_PER_MINUTE = 300;

/** One warning per process; a misconfigured proxy is not a per-request event. */
let warnedNoAddress = false;

function json(counted: boolean) {
  return NextResponse.json(
    { counted },
    { headers: { "cache-control": "no-store" } },
  );
}

function noCount() {
  return new NextResponse(null, {
    status: 204,
    headers: { "cache-control": "no-store" },
  });
}

function failure(error: string, status: number) {
  return NextResponse.json(
    { error },
    { status, headers: { "cache-control": "no-store" } },
  );
}

/** The UTC day the page was rendered, not the day the POST arrived. */
function viewDay(issuedAt: number): string {
  return new Date(issuedAt).toISOString().slice(0, 10);
}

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
    return failure("not found", 404);
  }

  const userAgent = request.headers.get("user-agent");
  const prefix = networkPrefix(clientIp(request.headers));

  const noAddress = prefix === "local" || prefix === "invalid";
  if (noAddress && process.env.NODE_ENV === "production" && !warnedNoAddress) {
    warnedNoAddress = true;
    console.warn(
      "[views] no usable client address in the request headers; every visitor shares one dedupe/rate-limit key. Check the proxy's X-Real-IP / X-Forwarded-For.",
    );
  }

  // Link unfurlers and prefetches do not execute the client. Leave before any
  // database or buffer work.
  if (isBot(userAgent) || isPrefetch(request)) {
    return noCount();
  }

  const token = new URL(request.url).searchParams.get("t");
  const view = verifyViewToken(handle, token);
  if (!view) return noCount();

  // The client waits VIEW_DWELL_MS; reject a script that posts immediately.
  if (Date.now() - view.issuedAt < VIEW_MIN_AGE_MS) {
    return noCount();
  }

  // These limits stop a flood. A duplicate 24h visit still costs one request
  // here, but never reaches Postgres or the buffer.
  const perNetwork = rateLimit(
    `views-net:${prefix}:${handle}`,
    VIEWS_PER_NETWORK_PER_MINUTE,
    60_000,
  );
  const perIp = rateLimit(
    clientKey(request.headers, "views-ip"),
    VIEWS_PER_IP_PER_MINUTE,
    60_000,
  );
  const limit = !perNetwork.ok ? perNetwork : !perIp.ok ? perIp : null;
  if (limit) {
    return NextResponse.json(
      { error: "too many requests" },
      {
        status: 429,
        headers: {
          "retry-after": String(limit.retryIn),
          "cache-control": "no-store",
        },
      },
    );
  }

  const day = viewDay(view.issuedAt);
  const visitorHash = visitorHashFor(request);

  // Seeded demo pages have no profile row; count them in demo_views.
  const demo = getDemo(handle);
  if (demo) {
    const counted = claimView({
      profileKey: `demo:${demo.slug}`,
      visitorHash,
      viewKey: view.tokenId,
      day,
    });
    return json(counted);
  }

  let owner: Awaited<ReturnType<typeof getProfileOwner>> = null;
  try {
    owner = await getProfileOwner(handle);
  } catch (error) {
    console.error("[views] lookup failed", error);
    return failure("view count unavailable", 503);
  }

  if (!owner || owner.bannedAt || pauseActive(owner)) {
    return failure("not found", 404);
  }

  const session = await getSessionUser();
  if (session?.id === owner.userId) {
    return json(false);
  }

  const counted = claimView({
    profileKey: `user:${owner.userId}`,
    visitorHash,
    viewKey: view.tokenId,
    day,
  });
  return json(counted);
}
