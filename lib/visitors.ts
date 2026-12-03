import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { clientIp } from "./auth/rate-limit.ts";
import { VIEW_TOKEN_TTL_MS } from "./view-constants.ts";

export { VIEW_TOKEN_TTL_MS };

/**
 * View identity.
 *
 * A counted view is one rendered page that a reader actually saw. The render
 * signs a random, short-lived token; the token hash is the row's replay key.
 * Separately, the API keeps a salted IP + coarse user-agent family hash in an
 * in-memory TTL cache for 24 hours, so the same client cannot count the same
 * profile twice per day. The hash never reaches the database.
 *
 * The network prefix is still computed, but only for rate limits. It is not
 * stored and it is not part of the view key.
 */

const LOCAL_PREFIX = "local";
const INVALID_PREFIX = "invalid";

/**
 * Known crawlers, unfurlers and scripted clients. This is a best-effort gate,
 * not a security boundary: a bot can send a browser UA.
 *
 * The `bot` branch uses a negative lookbehind for "cu" so CUBOT phones are not
 * classified as bots, while Googlebot/MyBot still are.
 */
const BOT_RE =
  /(?:googlebot|bingbot|yandexbot|duckduckbot|baiduspider|applebot|semrushbot|ahrefsbot|mj12bot|dotbot|petalbot|bytespider|slurp|bingpreview|facebookexternalhit|twitterbot|telegrambot|whatsapp|discordbot|slackbot|linkedinbot|embedly|pinterest|headless|phantomjs|lighthouse|python-requests|python-urllib|curl\/|wget\/|go-http-client|okhttp|java\/|libwww-perl|axios\/|node-fetch|undici|postmanruntime|insomnia|uptimerobot|pingdom|crawler|crawl|spider|(?<!cu)bot\b|\bcurl\b|\bwget\b)/i;

/**
 * A request without a user agent at all is a script, not a browser: every real
 * browser sends one.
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

/** Strips brackets, a port suffix and an IPv6 zone id before parsing. */
function cleanAddress(raw: string): string {
  let value = (raw ?? "").trim();
  if (!value) return "";

  if (value.startsWith("[")) {
    const end = value.indexOf("]");
    if (end === -1) return value;
    const rest = value.slice(end + 1);
    if (rest && !/^:\d+$/.test(rest)) return value;
    value = value.slice(1, end);
  } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(value)) {
    value = value.slice(0, value.lastIndexOf(":"));
  }

  return value.split("%")[0];
}

function ipv4Prefix(value: string): string | null {
  const parts = value.split(".");
  if (parts.length !== 4) return null;

  const octets: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const octet = Number(part);
    if (!Number.isInteger(octet) || octet < 0 || octet > 255) return null;
    octets.push(octet);
  }

  return `${octets[0]}.${octets[1]}.${octets[2]}.0/24`;
}

function parseHextets(groups: string[]): number[] | null {
  if (groups.length !== 8) return null;

  const values: number[] = [];
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/i.test(group)) return null;
    values.push(Number.parseInt(group, 16));
  }
  return values;
}

/**
 * Expands a valid IPv6 address to eight hextets. A dotted IPv4 tail is accepted
 * (`2001:db8::192.0.2.1`), because some proxies emit it.
 */
function expandIPv6(value: string): number[] | null {
  let address = value.toLowerCase();

  const lastColon = address.lastIndexOf(":");
  if (lastColon === -1) return null;

  const tail = address.slice(lastColon + 1);
  if (tail.includes(".")) {
    const parts = tail.split(".");
    if (parts.length !== 4) return null;
    const octets: number[] = [];
    for (const part of parts) {
      if (!/^\d{1,3}$/.test(part)) return null;
      const octet = Number(part);
      if (!Number.isInteger(octet) || octet < 0 || octet > 255) return null;
      octets.push(octet);
    }

    const high = ((octets[0] << 8) | octets[1]).toString(16);
    const low = ((octets[2] << 8) | octets[3]).toString(16);
    address = `${address.slice(0, lastColon + 1)}${high}:${low}`;
  }

  const halves = address.split("::");
  if (halves.length > 2) return null;

  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];

  if (halves.length === 2) {
    const missing = 8 - left.length - right.length;
    if (missing < 1) return null;
    return parseHextets([...left, ...Array(missing).fill("0"), ...right]);
  }

  return parseHextets(left);
}

function ipv6Prefix(groups: number[]): string {
  // ::ffff:a.b.c.d is an IPv4 visitor, not an IPv6 network.
  if (groups.slice(0, 5).every((group) => group === 0) && groups[5] === 0xffff) {
    const a = (groups[6] >> 8) & 0xff;
    const b = groups[6] & 0xff;
    const c = (groups[7] >> 8) & 0xff;
    const d = groups[7] & 0xff;
    return `${a}.${b}.${c}.0/24`;
  }

  return `${groups
    .slice(0, 4)
    .map((group) => group.toString(16))
    .join(":")}::/64`;
}

/**
 * The network the request came from, for rate limits only. IPv4 keeps /24 and
 * IPv6 keeps /64. Invalid values collapse into one bucket instead of becoming
 * a unique key of their own.
 */
export function networkPrefix(ip: string): string {
  const value = cleanAddress(ip);
  if (!value) return LOCAL_PREFIX;

  if (!value.includes(":")) {
    return ipv4Prefix(value) ?? INVALID_PREFIX;
  }

  const groups = expandIPv6(value);
  if (!groups) return INVALID_PREFIX;
  return ipv6Prefix(groups);
}

/**
 * Per-process fallback: a missing (or empty) variable must not turn the HMAC
 * key into a value anyone can guess. `||` is deliberate — `??` treats an empty
 * environment variable as a real secret, and then tokens are forgeable.
 *
 * The fallback is fine for a single long-lived process. A restart loses the
 * in-memory 24-hour dedupe and any tokens in flight; it does not lose already
 * flushed rows.
 */
const globalForViewSecret = globalThis as typeof globalThis & {
  __biaxViewFallback?: string;
  __biaxViewWarned?: boolean;
};
const FALLBACK_SECRET = (globalForViewSecret.__biaxViewFallback ??=
  randomBytes(32).toString("hex"));

export function viewSecret(): string {
  const explicit =
    process.env.VIEW_HASH_SALT?.trim() ||
    process.env.SMARTCAPTCHA_SERVER_KEY?.trim();

  if (explicit) return explicit;

  if (
    process.env.NODE_ENV === "production" &&
    !globalForViewSecret.__biaxViewWarned
  ) {
    globalForViewSecret.__biaxViewWarned = true;
    console.warn(
      "[views] VIEW_HASH_SALT is not set; view tokens and the 24h visitor dedupe will not survive a restart",
    );
  }

  return FALLBACK_SECRET;
}

/**
 * Coarse browser family: platform plus engine. A bot could otherwise set a
 * fresh User-Agent on every request and get a fresh 24h dedupe key; versions
 * and device model numbers must not buy a view.
 */
function uaClass(userAgent: string | null | undefined): string {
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
 * Salted IP + coarse user-agent family hash for the 24-hour dedupe cache. It is
 * stored only in process memory and never written to Postgres. The raw address
 * and UA are not logged by the view code.
 */
export function visitorHashFor(request: Request): string {
  const raw = clientIp(request.headers);
  // An invalid address must not become a unique visitor key. Empty and
  // invalid values collapse into the same small set, same as the rate limit.
  const address = networkPrefix(raw) === INVALID_PREFIX ? INVALID_PREFIX : raw;
  const identity = `${address}|${uaClass(request.headers.get("user-agent"))}`;
  return createHmac("sha256", viewSecret())
    .update(`viewer|${identity}`)
    .digest("hex");
}

const STAMP_RE = /^[0-9a-z]{1,12}$/;
const NONCE_RE = /^[A-Za-z0-9_-]{16,64}$/;
const SIGNATURE_RE = /^[A-Za-z0-9_-]{32,64}$/;
const MAX_TOKEN_LENGTH = 512;

/**
 * Per-render proof that the page was actually served. The signature covers a
 * random nonce, so two readers in the same second get different tokens. The
 * view buffer also keeps spent token ids in memory for the token's TTL; the
 * database unique index is the durable backstop at flush time.
 */
export function createViewToken(handle: string, now = Date.now()): string {
  const stamp = Math.floor(now / 1000).toString(36);
  const nonce = randomBytes(18).toString("base64url");
  const signature = createHmac("sha256", viewSecret())
    .update(`${handle}|${stamp}|${nonce}`)
    .digest("base64url");
  return `${stamp}.${nonce}.${signature}`;
}

export type VerifiedViewToken = {
  /** SHA-256 of the whole token; the database's replay key. */
  tokenId: string;
  /** The second the page was rendered, in milliseconds. */
  issuedAt: number;
};

/**
 * Verifies the signature and age of a render token. Replay protection lives in
 * the database, where the token id is unique per profile/demo and day.
 */
export function verifyViewToken(
  handle: string,
  token: string | null | undefined,
  now = Date.now(),
): VerifiedViewToken | null {
  if (!token || token.length > MAX_TOKEN_LENGTH) return null;

  const [stamp, nonce, signature, ...rest] = token.split(".");
  if (!stamp || !nonce || !signature || rest.length > 0) return null;
  if (!STAMP_RE.test(stamp) || !NONCE_RE.test(nonce)) return null;
  if (!SIGNATURE_RE.test(signature)) return null;

  const issuedAt = Number.parseInt(stamp, 36);
  if (!Number.isFinite(issuedAt)) return null;

  const age = now - issuedAt * 1000;
  if (age < -60_000 || age > VIEW_TOKEN_TTL_MS) return null;

  const expected = createHmac("sha256", viewSecret())
    .update(`${handle}|${stamp}|${nonce}`)
    .digest("base64url");
  const given = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length) return null;
  if (!timingSafeEqual(given, wanted)) return null;

  return {
    tokenId: createHash("sha256").update(token).digest("hex"),
    issuedAt: issuedAt * 1000,
  };
}
