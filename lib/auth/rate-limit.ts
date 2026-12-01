/**
 * In-memory sliding-window limiter. Good enough for a single Node process;
 * a multi-instance deployment should move this to Redis or the proxy.
 */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_KEYS = 5000;

function prune(now: number) {
  if (buckets.size < MAX_KEYS) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { ok: true } | { ok: false; retryIn: number } {
  const now = Date.now();
  prune(now);

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }

  if (bucket.count >= limit) {
    return { ok: false, retryIn: Math.ceil((bucket.resetAt - now) / 1000) };
  }

  bucket.count += 1;
  return { ok: true };
}

/**
 * Best-effort client address.
 *
 * The left-most `X-Forwarded-For` entry is whatever the client chose to send,
 * so trusting it lets a script pick its own address — enough to escape every
 * per-address limit and to mint "unique" readers. Prefer the headers only a
 * proxy can set, then the right-most hop (added by the nearest proxy), and keep
 * the left-most entry as a last resort.
 */
export function clientIp(headers: Headers): string {
  const cloudflare = headers.get("cf-connecting-ip");
  if (cloudflare?.trim()) return cloudflare.trim();

  const real = headers.get("x-real-ip");
  if (real?.trim()) return real.trim();

  const forwarded = headers.get("x-forwarded-for");
  if (!forwarded) return "";

  const hops = forwarded
    .split(",")
    .map((hop) => hop.trim())
    .filter(Boolean);
  return hops.length ? hops[hops.length - 1] : "";
}

/** Best-effort client address key for the in-memory limiter. */
export function clientKey(headers: Headers, scope: string): string {
  return `${scope}:${clientIp(headers) || "local"}`;
}
