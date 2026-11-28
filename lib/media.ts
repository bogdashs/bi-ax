import { isServerMedia, type MediaKind } from "./media-kinds";

const DB_NAME = "biax-media";
const STORE = "files";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function putMedia(file: File): Promise<string> {
  const db = await openDb();
  const key = `m${Date.now()}${Math.random().toString(36).slice(2, 6)}`;

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(file, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  db.close();
  return `idb:${key}`;
}

export async function getMediaBlob(ref: string): Promise<Blob | null> {
  if (!ref.startsWith("idb:")) return null;

  const db = await openDb();
  const blob = await new Promise<Blob | null>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const request = tx.objectStore(STORE).get(ref.slice(4));
    request.onsuccess = () => resolve((request.result as Blob) ?? null);
    request.onerror = () => reject(request.error);
  });

  db.close();
  return blob;
}

export async function deleteMedia(ref: string): Promise<void> {
  if (!ref.startsWith("idb:")) return;

  const db = await openDb();
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(ref.slice(4));
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
  db.close();
}

/** Device-local blob, kept for demo mode and older saved designs. */
export function isUploaded(ref: string): boolean {
  return ref.startsWith("idb:");
}

/** A single loopback POST over ~8 KB stalls; see lib/uploads.ts. */
const LOCAL_PART_BYTES = 6 * 1024;
const LOCAL_CONCURRENCY = 6;

export type UploadProgress = (fraction: number) => void;

/**
 * This dev machine stalls on localhost request bodies bigger than a few KB
 * (the same kernel bug `scripts/split-responses.cjs` works around). Real
 * deployments never match these hosts, so they use one normal upload.
 */
function needsSplitUpload(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

async function readError(response: Response, fallback: string): Promise<Error> {
  const data = (await response.json().catch(() => null)) as {
    error?: string;
  } | null;
  return new Error(data?.error || fallback);
}

/**
 * Sends the file as many small parts, a few at a time, then asks the server to
 * join them. Sequential parts were latency-bound: a 36 MB video spent minutes
 * in round trips.
 */
async function uploadInParts(
  file: File,
  kind: MediaKind,
  onProgress?: UploadProgress,
): Promise<string> {
  const id =
    typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2);

  const partCount = Math.ceil(file.size / LOCAL_PART_BYTES);
  let nextIndex = 0;
  let uploaded = 0;
  let lastPercent = -1;
  let failure: unknown = null;

  const worker = async () => {
    while (!failure) {
      const index = nextIndex++;
      if (index >= partCount) return;

      const start = index * LOCAL_PART_BYTES;
      const chunk = file.slice(
        start,
        Math.min(start + LOCAL_PART_BYTES, file.size),
      );
      const query = new URLSearchParams({
        kind,
        id,
        index: String(index),
        name: file.name,
        total: String(file.size),
      });

      const response = await fetch(`/api/upload/part?${query}`, {
        method: "POST",
        body: chunk,
      });

      if (!response.ok) {
        failure = await readError(response, "couldn't store the file");
        return;
      }

      uploaded += 1;
      const percent = Math.floor((uploaded / partCount) * 100);
      if (percent !== lastPercent) {
        lastPercent = percent;
        onProgress?.(uploaded / partCount);
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(LOCAL_CONCURRENCY, partCount) }, worker),
  );
  if (failure) throw failure;

  const query = new URLSearchParams({
    id,
    kind,
    name: file.name,
    total: String(file.size),
  });
  const response = await fetch(`/api/upload/assemble?${query}`, {
    method: "POST",
  });
  if (!response.ok) {
    throw await readError(response, "couldn't store the file");
  }

  const data = (await response.json().catch(() => null)) as {
    url?: string;
  } | null;
  if (!data?.url) throw new Error("couldn't store the file");
  return data.url;
}

/**
 * Sends a file to the account's folder on the server and returns its public
 * URL. The editor only calls this in account mode: a demo account has no user
 * record to own the file.
 */
export async function uploadMedia(
  file: File,
  kind: MediaKind,
  onProgress?: UploadProgress,
): Promise<string> {
  if (file.size === 0) throw new Error("the file is empty");

  if (needsSplitUpload() && file.size > LOCAL_PART_BYTES) {
    return uploadInParts(file, kind, onProgress);
  }

  const body = new FormData();
  body.set("file", file);
  body.set("kind", kind);

  let response: Response;
  try {
    response = await fetch("/api/upload", { method: "POST", body });
  } catch {
    throw new Error("couldn't reach the server — check your connection");
  }

  if (!response.ok) {
    throw await readError(response, "couldn't store the file");
  }

  const data = (await response.json().catch(() => null)) as {
    url?: string;
  } | null;
  if (!data?.url) throw new Error("couldn't store the file");
  return data.url;
}

/**
 * Removes whatever this app owns behind a reference: a device-local blob or a
 * server file. Pasted third-party URLs are left alone.
 */
export async function deleteStoredMedia(ref: string | undefined): Promise<void> {
  if (!ref) return;

  if (isUploaded(ref)) {
    await deleteMedia(ref);
    return;
  }

  if (isServerMedia(ref)) {
    await fetch(ref, { method: "DELETE" }).catch(() => {
      /* a stale file is harmless; never block the editor on cleanup */
    });
  }
}

export function guessMediaType(file: File): "video" | "image" {
  return file.type.startsWith("video/") ? "video" : "image";
}

export function checkFileSize(file: File, maxMb: number): string | null {
  const mb = file.size / (1024 * 1024);
  if (mb > maxMb) return `file is ${mb.toFixed(1)} MB, max is ${maxMb} MB`;
  return null;
}
