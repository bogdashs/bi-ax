import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { Readable } from "node:stream";
import { randomBytes } from "node:crypto";
import path from "node:path";
import {
  MEDIA_KINDS,
  extFromMime,
  extFromName,
  isMediaKind,
  mimeForExt,
  type MediaKind,
} from "./media-kinds";

/**
 * Uploads live outside Next's build output on purpose: `.next/standalone` is
 * replaced on every deploy. Set UPLOAD_DIR on a server (for example
 * `/srv/biax/uploads`) so a redeploy cannot wipe everybody's files.
 */
export const DEFAULT_UPLOAD_DIR = path.join(process.cwd(), ".data", "uploads");

const USER_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FILE_NAME_RE = /^[a-z][a-z0-9]{12,40}\.[a-z0-9]{2,5}$/;

let warnedAboutDir = false;

export function uploadRoot(): string {
  const configured = process.env.UPLOAD_DIR?.trim();
  if (configured) return path.resolve(configured);

  if (process.env.NODE_ENV === "production" && !warnedAboutDir) {
    warnedAboutDir = true;
    console.warn(
      "[uploads] UPLOAD_DIR is not set — files go to " +
        `${DEFAULT_UPLOAD_DIR}, which a redeploy of .next/standalone replaces.`,
    );
  }
  return DEFAULT_UPLOAD_DIR;
}

export class UploadError extends Error {}

export type SavedUpload = { name: string; url: string; bytes: number };

function pickExtension(file: File, allowed: readonly string[]): string | null {
  const fromName = extFromName(file.name);
  if (fromName && allowed.includes(fromName)) return fromName;

  const fromMime = extFromMime(file.type);
  if (fromMime && allowed.includes(fromMime)) return fromMime;

  return null;
}

/**
 * Validates the file against the shared rules and writes it under
 * `<root>/<userId>/<random>.<ext>`. The name is generated here, never taken
 * from the request, so a malicious filename cannot escape the directory.
 */
export async function saveUpload(
  userId: string,
  kind: MediaKind,
  file: File,
): Promise<SavedUpload> {
  if (!isMediaKind(kind)) throw new UploadError("unknown file type");
  if (!USER_ID_RE.test(userId)) throw new UploadError("unknown account");

  const rules = MEDIA_KINDS[kind];
  const limit = rules.maxMb * 1024 * 1024;

  if (file.size <= 0) throw new UploadError("the file is empty");
  if (file.size > limit) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    throw new UploadError(`file is ${mb} MB, max is ${rules.maxMb} MB`);
  }

  const ext = pickExtension(file, rules.extensions);
  if (!ext) {
    throw new UploadError(
      `unsupported file — allowed: ${rules.extensions.join(", ")}`,
    );
  }

  const name = uploadName(kind, ext);
  const directory = path.join(uploadRoot(), userId);
  await mkdir(/* turbopackIgnore: true */ directory, { recursive: true });
  await writeFile(
    /* turbopackIgnore: true */ path.join(directory, name),
    Buffer.from(await file.arrayBuffer()),
    { flag: "wx" },
  );

  return {
    name,
    url: `/api/media/${userId}/${name}`,
    bytes: file.size,
  };
}

function uploadName(kind: MediaKind, ext: string): string {
  return `${kind[0]}${randomBytes(10).toString("hex")}.${ext}`;
}

/**
 * Split uploads. The machine this app is developed on stalls on loopback POSTs
 * larger than a few KB (the same kernel bug `scripts/split-responses.cjs`
 * works around for responses), so a local browser sends the file as many small
 * parts, in parallel, and the server assembles them here.
 */
const PART_ID_RE = /^[a-z0-9-]{8,40}$/;
const PART_INDEX_RE = /^\d{6}$/;

export const MAX_PART_BYTES = 64 * 1024;

function partsDirectory(userId: string): string {
  return path.join(uploadRoot(), userId, ".parts");
}

function uploadPartsDirectory(userId: string, partId: string): string {
  if (!USER_ID_RE.test(userId) || !PART_ID_RE.test(partId)) {
    throw new UploadError("unknown upload");
  }
  return path.join(partsDirectory(userId), partId);
}

/** Removes half-finished uploads so an abandoned tab cannot fill the disk. */
function cleanupStaleParts(userId: string): void {
  const root = partsDirectory(userId);
  const cutoff = Date.now() - 2 * 60 * 60 * 1000;

  void readdir(/* turbopackIgnore: true */ root)
    .then(async (names) => {
      for (const name of names) {
        const entry = path.join(root, name);
        const info = await stat(/* turbopackIgnore: true */ entry).catch(
          () => null,
        );
        if (info && info.mtimeMs < cutoff) {
          await rm(/* turbopackIgnore: true */ entry, {
            recursive: true,
            force: true,
          }).catch(() => {});
        }
      }
    })
    .catch(() => {});
}

export async function saveUploadPart(
  userId: string,
  partId: string,
  index: number,
  data: Buffer,
): Promise<void> {
  if (!Number.isInteger(index) || index < 0 || index > 999_999) {
    throw new UploadError("unknown upload");
  }
  if (data.length === 0 || data.length > MAX_PART_BYTES) {
    throw new UploadError("bad part size");
  }

  const directory = uploadPartsDirectory(userId, partId);
  await mkdir(/* turbopackIgnore: true */ directory, { recursive: true });
  await writeFile(
    /* turbopackIgnore: true */
    path.join(directory, String(index).padStart(6, "0")),
    data,
  );

  if (index === 0) cleanupStaleParts(userId);
}

/** Shared checks for a split upload. Returns the final extension. */
export function assertUploadTarget(
  kind: unknown,
  originalName: string,
  total: number,
): { kind: MediaKind; ext: string } {
  if (!isMediaKind(kind)) throw new UploadError("unknown file type");
  if (!Number.isFinite(total)) throw new UploadError("bad upload request");

  const rules = MEDIA_KINDS[kind];
  if (total <= 0) throw new UploadError("the file is empty");
  if (total > rules.maxMb * 1024 * 1024) {
    const mb = (total / (1024 * 1024)).toFixed(1);
    throw new UploadError(`file is ${mb} MB, max is ${rules.maxMb} MB`);
  }

  const ext = extFromName(originalName);
  if (!ext || !rules.extensions.includes(ext)) {
    throw new UploadError(
      `unsupported file — allowed: ${rules.extensions.join(", ")}`,
    );
  }

  return { kind, ext };
}

/** Joins the parts in index order and moves the result into place. */
export async function finalizeUploadParts(
  userId: string,
  kind: MediaKind,
  partId: string,
  originalName: string,
  total: number,
): Promise<SavedUpload> {
  if (!USER_ID_RE.test(userId)) throw new UploadError("unknown account");

  const { ext } = assertUploadTarget(kind, originalName, total);
  const directory = uploadPartsDirectory(userId, partId);

  const entries = (
    await readdir(/* turbopackIgnore: true */ directory).catch(() => [])
  )
    .filter((entry) => PART_INDEX_RE.test(entry))
    .sort();

  if (!entries.length) throw new UploadError("upload is incomplete");

  const name = uploadName(kind, ext);
  const finalPath = path.join(uploadRoot(), userId, name);
  const assembled = path.join(directory, "assembled.bin");

  let written = 0;
  const out = createWriteStream(/* turbopackIgnore: true */ assembled);

  try {
    for (const entry of entries) {
      const source = createReadStream(
        /* turbopackIgnore: true */ path.join(directory, entry),
      );

      for await (const chunk of source) {
        const buffer = chunk as Buffer;
        written += buffer.length;
        if (written > total) {
          throw new UploadError("upload is larger than declared");
        }
        if (!out.write(buffer)) {
          await new Promise<void>((resolve, reject) => {
            out.once("drain", resolve);
            out.once("error", reject);
          });
        }
      }
    }

    await new Promise<void>((resolve, reject) => {
      out.end(() => resolve());
      out.once("error", reject);
    });
  } catch (error) {
    out.destroy();
    await rm(/* turbopackIgnore: true */ directory, {
      recursive: true,
      force: true,
    }).catch(() => {});
    throw error instanceof UploadError
      ? error
      : new UploadError("upload was interrupted");
  }

  if (written !== total) {
    await rm(/* turbopackIgnore: true */ directory, {
      recursive: true,
      force: true,
    }).catch(() => {});
    throw new UploadError("upload is incomplete");
  }

  await rename(/* turbopackIgnore: true */ assembled, /* turbopackIgnore: true */ finalPath);
  await rm(/* turbopackIgnore: true */ directory, {
    recursive: true,
    force: true,
  }).catch(() => {});

  return { name, url: `/api/media/${userId}/${name}`, bytes: total };
}

export type OpenedUpload = {
  filePath: string;
  size: number;
  contentType: string;
};

/** Resolves a public media URL back to a file, or null for anything odd. */
export async function openUpload(
  userId: string,
  name: string,
): Promise<OpenedUpload | null> {
  if (!USER_ID_RE.test(userId) || !FILE_NAME_RE.test(name)) return null;

  const ext = name.split(".").pop() ?? "";
  const contentType = mimeForExt(ext);
  if (!contentType) return null;

  const filePath = path.join(uploadRoot(), userId, name);
  const info = await stat(/* turbopackIgnore: true */ filePath).catch(() => null);
  if (!info || !info.isFile()) return null;

  return { filePath, size: info.size, contentType };
}

export function uploadStream(
  upload: OpenedUpload,
  start?: number,
  end?: number,
): ReadableStream<Uint8Array> {
  const stream = createReadStream(
    /* turbopackIgnore: true */ upload.filePath,
    { start, end },
  );
  return Readable.toWeb(stream) as unknown as ReadableStream<Uint8Array>;
}

export async function deleteUpload(
  userId: string,
  name: string,
): Promise<void> {
  if (!USER_ID_RE.test(userId) || !FILE_NAME_RE.test(name)) return;
  await rm(/* turbopackIgnore: true */ path.join(uploadRoot(), userId, name), {
    force: true,
  });
}

/**
 * Account deletion: removes the whole per-user directory, including any
 * half-finished split uploads under `.parts`. Best effort by design — the
 * database row is already gone when this runs, so a leftover file must not
 * turn a finished deletion into an error.
 */
export async function deleteUserUploads(userId: string): Promise<void> {
  if (!USER_ID_RE.test(userId)) return;

  await rm(/* turbopackIgnore: true */ path.join(uploadRoot(), userId), {
    recursive: true,
    force: true,
  }).catch((error) => {
    console.error("[uploads] could not remove the account folder", error);
  });
}
