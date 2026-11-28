import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { assertUploadTarget, MAX_PART_BYTES, saveUploadPart, UploadError } from "@/lib/uploads";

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

  const query = new URL(request.url).searchParams;
  const partId = query.get("id") ?? "";
  const index = Number(query.get("index"));
  const name = query.get("name") ?? "";
  const total = Number(query.get("total"));

  try {
    assertUploadTarget(query.get("kind"), name, total);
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
    await saveUploadPart(user.id, partId, index, data);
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
