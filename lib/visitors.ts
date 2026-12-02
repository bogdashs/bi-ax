import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { clientIp } from "@/lib/auth/rate-limit";

/**
 * View identity.
 *
 * A view is counted at most once per network prefix, browser/platform pair
 * and day. That is deliberately coarse and it is the whole point: anything the
 * client can mint on demand (a cookie, a header we echo back) is free to
 * rotate, so a counter keyed on it can be inflated from one browser in a loop.
 * The only
 * identity a server can re-derive is the address it was contacted from plus the
 * advertised user agent, so those two are the key.
 *
 * Consequences, both accepted:
 *  - clearing cookies / opening incognito changes nothing, because no cookie is
 *    part of the key;
 *  - flipping airplane mode only helps if the carrier also moves the reader to
 *    another /24 (or /64 for IPv6), because the prefix is what is hashed.
 *
 * The price is that several readers behind one carrier NAT on the same platform
 * and browser collapse into one daily view. That trade is intentional: it is
 * better to undercount real people on a busy mobile network than to let a
 * single script mint thousands of views from one connection.
 *
 * The hash is salted so a stored row cannot be reversed to an address.
 */

export const VIEW_TOKEN_TTL_MS = 30 * 60 * 1000;

const BOT_RE =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|telegrambot|whatsapp|discordbot|embedly|pinterest|headless|phantomjs|lighthouse|python-requests|curl\/|wget\//i;

const MAX_USED_TOKENS = 5000;

/**
 * Link unfurlers and crawlers never count as readers. A request without a user
 * agent at all is a script, not a browser: every real browser sends one.
 */
export function isBot(userAgent: string | null | undefined): boolean {
  if (!userAgent || !userAgent.trim()) return true;
  return BOT_RE.test(userAgent);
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
 * The network the reader sits behind, not the reader. IPv4 keeps /24 and IPv6
 * keeps /64: a mobile carrier rotates the host part when the phone reconnects
 * but normally keeps handing out addresses inside the same block, so a prefix
 * survives the airplane-mode trick while the exact address does not.
 */
export function networkPrefix(ip: string): string {
  const value = (ip ?? "").trim();
  if (!value) return "local";

  // IPv4-mapped IPv6 (`::ffff:203.0.113.7`) is an IPv4 visitor.
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(value);
  if (mapped) return networkPrefix(mapped[1]);

  if (value.includes(":")) {
    const head = value.split("%")[0]; // drop a zone id
    const groups = head.split(":");
    const expanded: string[] = [];
    const fillAt = groups.indexOf("");
    if (fillAt !== -1) {
      const right = groups.slice(groups.indexOf("", fillAt + 1) + 1);
      const left = groups.slice(0, fillAt);
      const gap = Math.max(0, 8 - left.filter(Boolean).length - right.length);
      expanded.push(...left, ...Array(gap).fill("0"), ...right);
    } else {
      expanded.push(...groups);
    }
    const hextets = expanded
      .slice(0, 4)
      .map((part) => (part === "" ? "0" : part.toLowerCase()));
    return `${hextets.join(":")}::/64`;
  }

  const octets = value.split(".");
  if (octets.length !== 4 || octets.some((part) => !/^\d{1,3}$/.test(part))) {
    return value;
  }
  return `${octets[0]}.${octets[1]}.${octets[2]}.0/24`;
}

/**
 * Coarse browser fingerprint: platform plus engine family, no versions and no
 * device model. Rotating a UA string between Chrome builds or phone models must
 * not buy a new view, otherwise the prefix would stop being the limit.
 */
export function uaClass(userAgent: string | null | undefined): string {
  const value = (userAgent ?? "").toLowerCase();
  if (!value) return "none";

  const platform = /android/.test(value)
    ? "android"
    : /iphone|ipad|ipod/.test(value)
      ? "ios"
      : /windows/.test(value)
        ? "windows"
        : /macintosh|mac os x/.test(value)
          ? "macos"
          : /cros/.test(value)
            ? "chromeos"
            : /linux/.test(value)
              ? "linux"
              : "other";

  const browser = /yabrowser/.test(value)
    ? "yandex"
    : /edg\//.test(value)
      ? "edge"
      : /opr\/|opera/.test(value)
        ? "opera"
        : /firefox|fxios/.test(value)
          ? "firefox"
          : /chrome|crios/.test(value)
            ? "chrome"
            : /safari/.test(value)
              ? "safari"
              : "other";

  return `${platform}|${browser}`;
}

/**
 * Per-process fallback: a missing (or empty) variable must not turn the HMAC
 * key into a value anyone can guess. `||` is deliberate — `??` treats an empty
 * environment variable as a real secret, and then tokens are forgeable.
 */
const FALLBACK_SECRET = randomBytes(32).toString("hex");

export function viewSecret(): string {
  return (
    process.env.VIEW_HASH_SALT?.trim() ||
    process.env.SMARTCAPTCHA_SERVER_KEY?.trim() ||
    FALLBACK_SECRET
  );
}

/**
 * Salted daily hash of the network prefix plus the browser class. The address
 * and the user agent never reach the database in a readable form.
 */
export function visitorKeyFor(input: {
  day: string;
  request: Request;
  salt: string;
}): string {
  const identity =
    `net:${networkPrefix(clientIp(input.request.headers))}` +
    `|ua:${uaClass(input.request.headers.get("user-agent"))}`;

  return createHash("sha256")
    .update(`${input.day}|${identity}|${input.salt}`)
    .digest("hex");
}

/**
 * Per-render proof that the page was actually served. The token is signed,
 * short lived and single use, so counting needs at least one rendered page
 * rather than a blind POST loop. It is not a bot challenge — a headless browser
 * still passes — it only removes the trivial tier.
 */
export function createViewToken(handle: string, now = Date.now()): string {
  const stamp = Math.floor(now / 1000).toString(36);
  const signature = createHmac("sha256", viewSecret())
    .update(`${handle}|${stamp}`)
    .digest("base64url");
  return `${stamp}.${signature}`;
}

const usedTokens = new Map<string, number>();

function pruneTokens(now: number) {
  for (const [token, expiry] of usedTokens) {
    if (expiry > now) break; // insertion order == expiry order
    usedTokens.delete(token);
    if (usedTokens.size < MAX_USED_TOKENS * 0.9) return;
  }
}

export function consumeViewToken(
  handle: string,
  token: string | null | undefined,
  now = Date.now(),
): boolean {
  if (!token) return false;

  const [stamp, signature, ...rest] = token.split(".");
  if (!stamp || !signature || rest.length > 0) return false;

  const issuedAt = Number.parseInt(stamp, 36);
  if (!Number.isFinite(issuedAt)) return false;

  const age = now - issuedAt * 1000;
  if (age < -60_000 || age > VIEW_TOKEN_TTL_MS) return false;

  const expected = createHmac("sha256", viewSecret())
    .update(`${handle}|${stamp}`)
    .digest("base64url");
  const given = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length) return false;
  if (!timingSafeEqual(given, wanted)) return false;

  pruneTokens(now);
  if (usedTokens.has(token)) return false;
  usedTokens.set(token, now + VIEW_TOKEN_TTL_MS);

  // Hard bound: a flood must not grow the map beyond its cap, even while the
  // entries are still unexpired. Insertion order == expiry order here.
  while (usedTokens.size > MAX_USED_TOKENS) {
    const oldest = usedTokens.keys().next();
    if (oldest.done) break;
    usedTokens.delete(oldest.value);
  }

  return true;
}
