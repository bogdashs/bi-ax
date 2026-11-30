import { createHash } from "node:crypto";
import { clientIp } from "@/lib/auth/rate-limit";

/**
 * Anonymous visitor identity for the view counter.
 *
 * The old key was IP + user-agent. On mobile that is far too coarse: a whole
 * carrier NAT (and every phone of the same model running the same Chrome)
 * shares one IP and one UA string, so thousands of real readers collapsed into
 * a single daily view. A first-party random cookie identifies the device
 * instead; IP + UA stay as the fallback when cookies are blocked.
 */
export const VISITOR_COOKIE = "biax_vid";
export const VISITOR_COOKIE_MAX_AGE = 365 * 24 * 60 * 60;

const VISITOR_RE = /^[a-f0-9-]{16,64}$/;

const BOT_RE =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|telegrambot|whatsapp|discordbot|embedly|pinterest|headless|phantomjs|lighthouse|python-requests|curl\/|wget\//i;

export function readVisitorId(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name !== VISITOR_COOKIE) continue;
    const value = rest.join("=");
    return VISITOR_RE.test(value) ? value : null;
  }

  return null;
}

/** Link unfurlers and crawlers never count as readers. */
export function isBot(userAgent: string | null | undefined): boolean {
  return Boolean(userAgent && BOT_RE.test(userAgent));
}

/** Next.js/router prefetches ask for the page but nobody actually reads it. */
export function isPrefetch(request: Request): boolean {
  const purpose =
    request.headers.get("sec-purpose") ??
    request.headers.get("purpose") ??
    request.headers.get("x-purpose") ??
    "";
  return purpose.toLowerCase().includes("prefetch");
}

/**
 * Salted daily hash. The cookie id never leaves the server in a readable form
 * and the fallback still never stores the IP or the user agent.
 */
export function visitorKeyFor(input: {
  day: string;
  request: Request;
  visitorId?: string | null;
  salt: string;
}): string {
  const { day, request, visitorId, salt } = input;
  const identity = visitorId
    ? `vid:${visitorId}`
    : `ip:${clientIp(request.headers)}|ua:${request.headers.get("user-agent") ?? ""}`;

  return createHash("sha256").update(`${day}|${identity}|${salt}`).digest("hex");
}
