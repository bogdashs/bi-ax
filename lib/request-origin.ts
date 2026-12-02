/**
 * Absolute origin for redirects. Next behind the nginx proxy builds
 * `request.url` from the internal socket, so it can point at localhost:3000.
 *
 * APP_URL wins everywhere it is set (production sets it). Otherwise the Host
 * header is used, never `X-Forwarded-Host`: nothing on the box overwrites that
 * header, so trusting it let a request choose where the redirect went.
 */
const INTERNAL_HOST =
  /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|::1)(?::\d+)?$/i;

const ALLOWED_HOST = /^[a-z0-9.-]+(?::\d{1,5})?$/i;

export function requestOrigin(request: Request): string {
  const configured = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;

  const headers = request.headers;
  const host = headers.get("host");
  const proto =
    headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";

  if (host && !INTERNAL_HOST.test(host) && ALLOWED_HOST.test(host)) {
    return `${proto === "http" ? "http" : "https"}://${host}`;
  }

  try {
    return new URL(request.url).origin;
  } catch {
    return "http://localhost:3000";
  }
}
