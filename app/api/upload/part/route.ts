import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/auth/rate-limit";
import {
  assertUploadTarget,
  MAX_PART_BYTES,
  MAX_PARTS_PER_WINDOW,
  saveUploadPart,
  UploadError,
} from "@/lib/uploads";
import { proForUser } from "@/lib/entitlements";

export const runtime = "nodejs";

/** One slice of a split upload; see `POST /api/upload/assemble`. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "sign in to upload files." },
      { status: 401 },
    );
  }

  // A 100 MB video is roughly 17k slices, so this only stops a flood, not a
  // real upload. The quota in saveUploadPart is the actual disk bound.
  const limit = rateLimit(`upload-part:${user.id}`, MAX_PARTS_PER_WINDOW, 10 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: `too many upload parts — try again in ${limit.retryIn}s.` },
      { status: 429 },
    );
  }

  const query = new URL(request.url).searchParams;
  const partId = query.get("id") ?? "";
  const index = Number(query.get("index"));
  const name = query.get("name") ?? "";
  const total = Number(query.get("total"));

  const pro = await proForUser(user.id);

  try {
    assertUploadTarget(query.get("kind"), name, total, pro);
  } catch (error) {
    if (error instanceof UploadError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declared) && declared > MAX_PART_BYTES) {
    return NextResponse.json({ error: "part is too large." }, { status: 413 });
  }

  const data = Buffer.from(await request.arrayBuffer());

  try {
    await saveUploadPart(user.id, partId, index, data, total, pro);
    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof UploadError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("[upload] part failed", error);
    return NextResponse.json(
      { error: "couldn't store the file." },
      { status: 500 },
    );
  }
}
