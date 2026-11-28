/**
 * Absolute origin for redirects. Next behind the nginx proxy builds
 * `request.url` from the internal socket, so it can point at localhost:3000.
 * Prefer the public Host / X-Forwarded-* headers, then APP_URL, then the
 * request's own origin (development).
 */
const INTERNAL_HOST =
  /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|::1)(?::\d+)?$/i;

export function requestOrigin(request: Request): string {
  const headers = request.headers;
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  const proto =
    headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";

  if (host && !INTERNAL_HOST.test(host)) {
    return `${proto === "http" ? "http" : "https"}://${host}`;
  }

  const configured = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;

  try {
    return new URL(request.url).origin;
  } catch {
    return "http://localhost:3000";
  }
}
