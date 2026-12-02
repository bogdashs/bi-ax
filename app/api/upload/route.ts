import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/auth/rate-limit";
import { MAX_BODY_MB, isMediaKind } from "@/lib/media-kinds";
import { proForUser } from "@/lib/entitlements";
import { saveUpload, UploadError } from "@/lib/uploads";

export const runtime = "nodejs";

/** Slightly above the largest allowed file so the JSON error can win. */
const MAX_BODY = (MAX_BODY_MB + 5) * 1024 * 1024;

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "sign in to upload files." },
      { status: 401 },
    );
  }

  // Uploads are the expensive endpoint: cap them per account, not per IP.
  const limit = rateLimit(`upload:${user.id}`, 60, 10 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: `too many uploads — try again in ${limit.retryIn}s.` },
      { status: 429 },
    );
  }

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declared) && declared > MAX_BODY) {
    return NextResponse.json({ error: "file is too large." }, { status: 413 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "couldn't read the upload." },
      { status: 400 },
    );
  }

  const file = form.get("file");
  const kind = form.get("kind");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "no file was sent." }, { status: 400 });
  }
  if (!isMediaKind(kind)) {
    return NextResponse.json({ error: "unknown file type." }, { status: 400 });
  }

  try {
    const pro = await proForUser(user.id);
    const saved = await saveUpload(user.id, kind, file, pro);
    return NextResponse.json(saved);
  } catch (error) {
    if (error instanceof UploadError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("[upload] failed", error);
    return NextResponse.json(
      { error: "couldn't store the file." },
      { status: 500 },
    );
  }
}
