import { getSessionUser } from "@/lib/auth/session";
import { getProfileModerationByUser } from "@/lib/db/queries";
import { pauseActive } from "@/lib/moderation";
import { deleteUpload, openUpload, uploadStream } from "@/lib/uploads";

export const runtime = "nodejs";

type Context = { params: Promise<{ path: string[] }> };

/**
 * Uploaded files are random and never overwritten, so the browser may keep
 * them forever. That also means a CDN or a reverse proxy can cache them.
 */
const CACHE_CONTROL = "public, max-age=31536000, immutable";

const USER_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseRange(
  header: string,
  size: number,
): { start: number; end: number } | null {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return null;

  const [, rawStart, rawEnd] = match;
  if (!rawStart && !rawEnd) return null;

  let start: number;
  let end: number;

  if (!rawStart) {
    // "bytes=-500" — the last 500 bytes.
    const suffix = Number(rawEnd);
    if (!Number.isInteger(suffix) || suffix <= 0) return null;
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd ? Number(rawEnd) : size - 1;
  }

  if (!Number.isInteger(start) || !Number.isInteger(end)) return null;
  if (size === 0 || start < 0 || start >= size || end < start) return null;

  return { start, end: Math.min(end, size - 1) };
}

export async function GET(request: Request, context: Context) {
  const { path: segments } = await context.params;
  if (segments.length !== 2) {
    return new Response("not found", { status: 404 });
  }

  const ownerId = segments[0];
  if (!USER_ID_RE.test(ownerId)) {
    return new Response("not found", { status: 404 });
  }

  // A hidden page must not leak its uploads through direct media URLs. The
  // owner keeps access so the editor can still preview and clear files.
  let hidden = false;
  try {
    const moderation = await getProfileModerationByUser(ownerId);
    if (moderation?.bannedAt || (moderation && pauseActive(moderation))) {
      hidden = true;
      const user = await getSessionUser();
      if (user?.id !== ownerId) {
        return new Response("not found", { status: 404 });
      }
    }
  } catch (error) {
    // A database hiccup must not break media for every live page.
    console.error("[media] moderation lookup failed", error);
  }

  const upload = await openUpload(ownerId, segments[1]);
  if (!upload) {
    return new Response("not found", { status: 404 });
  }

  const headers = new Headers({
    "content-type": upload.contentType,
    // An owner-only response for a hidden page must never land in a shared
    // cache: without this a CDN could serve it to everyone after the pause.
    "cache-control": hidden ? "private, no-store" : CACHE_CONTROL,
    "accept-ranges": "bytes",
    "content-disposition": "inline",
    // Never let a browser reinterpret an upload as HTML or SVG.
    "x-content-type-options": "nosniff",
  });

  const range = request.headers.get("range");
  if (range) {
    const parsed = parseRange(range, upload.size);
    if (!parsed) {
      headers.set("content-range", `bytes */${upload.size}`);
      return new Response(null, { status: 416, headers });
    }

    headers.set(
      "content-range",
      `bytes ${parsed.start}-${parsed.end}/${upload.size}`,
    );
    headers.set("content-length", String(parsed.end - parsed.start + 1));

    return new Response(uploadStream(upload, parsed.start, parsed.end), {
      status: 206,
      headers,
    });
  }

  headers.set("content-length", String(upload.size));
  return new Response(uploadStream(upload), { status: 200, headers });
}

/** Only the owner may remove a file; deleting a missing one is still a no-op. */
export async function DELETE(_request: Request, context: Context) {
  const { path: segments } = await context.params;
  if (segments.length !== 2) {
    return new Response(null, { status: 404 });
  }

  const user = await getSessionUser();
  if (!user) {
    return new Response(null, { status: 401 });
  }
  if (segments[0] !== user.id) {
    return new Response(null, { status: 403 });
  }

  await deleteUpload(segments[0], segments[1]);
  return new Response(null, { status: 204 });
}
