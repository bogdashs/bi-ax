import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/auth/rate-limit";
import { finalizeUploadParts, UploadError } from "@/lib/uploads";
import type { MediaKind } from "@/lib/media-kinds";
import { assertUploadTarget } from "@/lib/uploads";
import { proForUser } from "@/lib/entitlements";

export const runtime = "nodejs";

/** Joins the parts uploaded through `POST /api/upload/part`. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "sign in to upload files." },
      { status: 401 },
    );
  }

  const limit = rateLimit(`upload-assemble:${user.id}`, 80, 10 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: `too many uploads — try again in ${limit.retryIn}s.` },
      { status: 429 },
    );
  }

  const query = new URL(request.url).searchParams;
  const partId = query.get("id") ?? "";
  const name = query.get("name") ?? "";
  const total = Number(query.get("total"));

  const pro = await proForUser(user.id);

  let kind: MediaKind;
  try {
    kind = assertUploadTarget(query.get("kind"), name, total, pro).kind;
  } catch (error) {
    if (error instanceof UploadError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }

  try {
    const saved = await finalizeUploadParts(
      user.id,
      kind,
      partId,
      name,
      total,
      pro,
    );
    return NextResponse.json(saved);
  } catch (error) {
    if (error instanceof UploadError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("[upload] assemble failed", error);
    return NextResponse.json(
      { error: "couldn't store the file." },
      { status: 500 },
    );
  }
}
