import { NextResponse } from "next/server";
import { getDemo } from "@/lib/demos";
import { isHandleTaken } from "@/lib/db/queries";
import {
  inspectUsername,
  normalizeUsername,
  type UsernameVerdict,
} from "@/lib/username";

/**
 * Live handle availability for the landing field, the editor and signup.
 * Advisory only: registration re-checks and the unique index is the referee.
 */
export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("u") ?? "";
  const local = inspectUsername(raw);
  if (local.status !== "checking") {
    return NextResponse.json(local);
  }

  const handle = normalizeUsername(raw);

  if (getDemo(handle)) {
    return NextResponse.json<UsernameVerdict>({
      status: "taken",
      message: "already taken.",
    });
  }

  try {
    const taken = await isHandleTaken(handle);
    return NextResponse.json<UsernameVerdict>(
      taken
        ? { status: "taken", message: "already taken." }
        : { status: "available", message: "it's yours." },
    );
  } catch (error) {
    console.error("[username] lookup failed", error);
    // Do not claim availability we cannot verify; signup will decide.
    return NextResponse.json<UsernameVerdict>({
      status: "checking",
      message: "couldn't check right now — signup will verify it.",
    });
  }
}
