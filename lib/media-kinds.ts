/**
 * Media rules shared by the browser editor and the upload route.
 *
 * This module is deliberately free of `node:` and browser APIs: the client
 * and the server must agree on what a valid upload is, or the size/mime checks
 * would only be a suggestion.
 */
export type MediaKind = "image" | "video" | "audio" | "font";

export const MEDIA_KINDS: Record<
  MediaKind,
  { maxMb: number; proMb: number; extensions: readonly string[] }
> = {
  image: {
    maxMb: 15,
    proMb: 30,
    extensions: ["png", "jpg", "jpeg", "webp", "gif", "avif"],
  },
  video: { maxMb: 50, proMb: 100, extensions: ["mp4", "webm", "ogv"] },
  audio: {
    maxMb: 25,
    proMb: 50,
    extensions: ["mp3", "wav", "ogg", "oga", "m4a", "aac", "flac"],
  },
  font: { maxMb: 5, proMb: 10, extensions: ["woff2", "woff", "ttf", "otf"] },
};

/**
 * The per-file ceiling for one account. Pro doubles it; both the editor and
 * the upload route read the same function, so the browser cannot promise more
 * than the server accepts.
 */
export function maxUploadMb(
  kind: MediaKind,
  pro: boolean,
): number {
  const rules = MEDIA_KINDS[kind];
  return pro ? rules.proMb : rules.maxMb;
}

/** The largest file any account may send, for the body-size guard. */
export const MAX_BODY_MB = MEDIA_KINDS.video.proMb;

/**
 * Naming an SVG or an HTML file here would turn a profile into a stored-XSS
 * vector, so the list stays to passive formats and every response is sent with
 * `X-Content-Type-Options: nosniff`.
 */
export const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  mp4: "video/mp4",
  webm: "video/webm",
  ogv: "video/ogg",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  flac: "audio/flac",
  woff2: "font/woff2",
  woff: "font/woff",
  ttf: "font/ttf",
  otf: "font/otf",
};

/** Browser-provided MIME is inconsistent; this maps the common ones back. */
const EXT_BY_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/ogg": "ogv",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/wav": "wav",
  "audio/wave": "wav",
  "audio/x-wav": "wav",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
  "audio/flac": "flac",
  "audio/x-flac": "flac",
  "font/woff2": "woff2",
  "font/woff": "woff",
  "font/ttf": "ttf",
  "font/otf": "otf",
  "application/font-woff2": "woff2",
  "application/font-woff": "woff",
  "application/x-font-ttf": "ttf",
  "application/x-font-otf": "otf",
};

/** Uploaded files are served from here; see `app/api/media/[...path]`. */
export const MEDIA_URL_PREFIX = "/api/media/";

export function isMediaKind(value: unknown): value is MediaKind {
  return (
    typeof value === "string" && Object.hasOwn(MEDIA_KINDS, value)
  );
}

/** A reference that only resolves on the device that uploaded it. */
export function isDeviceMedia(ref: string | undefined): boolean {
  return Boolean(ref && ref.startsWith("idb:"));
}

/** A file this app stored on the server (as opposed to a pasted URL). */
export function isServerMedia(ref: string | undefined): boolean {
  return Boolean(ref && ref.startsWith(MEDIA_URL_PREFIX));
}

/** Any upload this app owns and can replace or delete. */
export function isStoredMedia(ref: string | undefined): boolean {
  return isDeviceMedia(ref) || isServerMedia(ref);
}

export function extFromName(name: string): string | null {
  const match = /\.([a-z0-9]{1,6})$/i.exec(name);
  return match ? match[1].toLowerCase() : null;
}

/** `audio/mpeg; codecs=...` → `mp3` */
export function extFromMime(mime: string | undefined): string | null {
  if (!mime) return null;
  const base = mime.split(";")[0]?.trim().toLowerCase();
  return base ? (EXT_BY_MIME[base] ?? null) : null;
}

export function mimeForExt(ext: string): string | null {
  return MIME_BY_EXT[ext.toLowerCase()] ?? null;
}
