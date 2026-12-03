/**
 * In-memory fixed-window limiter. Good enough for a single Node process;
 * a multi-instance deployment should move this to Redis or the proxy.
 */
type Bucket = { count: number; resetAt: number };

const globalForLimits = globalThis as typeof globalThis & {
  __biaxRateBuckets?: Map<string, Bucket>;
};

// Shared across Next's server chunks, so a route handler and a page see the
// same buckets in one process.
const buckets = (globalForLimits.__biaxRateBuckets ??= new Map());
const MAX_KEYS = 5000;

function prune(now: number) {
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

  // A flood of unique keys (an email per attempt, an address per request) must
  // not grow this map without bound. Expired buckets go first; if the map is
  // still full, the oldest insertion is dropped — the cap is memory safety,
  // the limiters themselves stay in charge of behaviour.
  if (buckets.size >= MAX_KEYS) prune(now);
  while (buckets.size >= MAX_KEYS) {
    const oldest = buckets.keys().next();
    if (oldest.done) break;
    buckets.delete(oldest.value);
  }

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
 * Only a header the reverse proxy overwrites may key a limit. The old code
 * trusted `CF-Connecting-IP` first, but nothing on the box sets it: a client
 * could pick its own address and escape every IP limit. Cloudflare is
 * supported explicitly through `TRUSTED_IP_HEADER=cf-connecting-ip`; with no
 * such proxy configured the proxy-set headers (`X-Real-IP`, then the
 * right-most `X-Forwarded-For` hop) are the only candidates. The app must not
 * be reachable directly on its Next port, or all of this is client-controlled.
 */
function lastHop(value: string | null): string {
  if (!value) return "";
  const hops = value
    .split(",")
    .map((hop) => hop.trim())
    .filter(Boolean);
  return hops.length ? hops[hops.length - 1] : "";
}

export function clientIp(headers: Headers): string {
  const trusted = process.env.TRUSTED_IP_HEADER?.trim().toLowerCase();
  if (trusted) {
    // The configured proxy header is the only source. Falling back to
    // X-Real-IP here would let a client omit the trusted header and choose
    // its own address, which is exactly what this switch exists to prevent.
    return lastHop(headers.get(trusted));
  }

  const real = headers.get("x-real-ip");
  if (real?.trim()) return lastHop(real);

  return lastHop(headers.get("x-forwarded-for"));
}

/** Best-effort client address key for the in-memory limiter. */
export function clientKey(headers: Headers, scope: string): string {
  return `${scope}:${clientIp(headers) || "local"}`;
}
