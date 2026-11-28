import { NextResponse } from "next/server";
import { getDemo } from "@/lib/demos";
import { isHandleTaken } from "@/lib/db/queries";
import { normalizeLocale, tr, type Locale } from "@/lib/i18n";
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
  const url = new URL(request.url);
  const raw = url.searchParams.get("u") ?? "";
  const locale: Locale = normalizeLocale(url.searchParams.get("l"));
  const t = (text: string) => tr(locale, text);
  const local = inspectUsername(raw, locale);
  if (local.status !== "checking") {
    return NextResponse.json(local);
  }

  const handle = normalizeUsername(raw);

  if (getDemo(handle)) {
    return NextResponse.json<UsernameVerdict>({
      status: "taken",
      message: t("already taken."),
    });
  }

  try {
    const taken = await isHandleTaken(handle);
    return NextResponse.json<UsernameVerdict>(
      taken
        ? { status: "taken", message: t("already taken.") }
        : { status: "available", message: t("it's yours.") },
    );
  } catch (error) {
    console.error("[username] lookup failed", error);
    // Do not claim availability we cannot verify; signup will decide.
    return NextResponse.json<UsernameVerdict>({
      status: "checking",
      message: t("couldn't check right now — signup will verify it."),
    });
  }
}
