import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { clientIp, clientKey, rateLimit } from "@/lib/auth/rate-limit";
import { verifyCaptcha } from "@/lib/captcha";
import { createReport, getProfileOwner } from "@/lib/db/queries";
import { getDemo } from "@/lib/demos";
import { pauseActive } from "@/lib/moderation";
import {
  isReportReason,
  REPORT_DETAILS_MAX,
  type ReportReason,
} from "@/lib/reports";
import { normalizeUsername, RESERVED_USERNAMES } from "@/lib/username";
import { requestOrigin } from "@/lib/request-origin";

export const runtime = "nodejs";

type Body = {
  handle?: unknown;
  reason?: unknown;
  details?: unknown;
  "smart-token"?: unknown;
};

/** The plain HTML form on /report/<handle> posts here; JSON clients still work. */
function isFormPost(request: Request): boolean {
  const type = request.headers.get("content-type") ?? "";
  return (
    type.includes("application/x-www-form-urlencoded") ||
    type.includes("multipart/form-data")
  );
}

export async function POST(request: Request) {
  const form = isFormPost(request);

  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, requestOrigin(request)), 303);

  // The form is a few hundred bytes; anything larger is not a report.
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declared) && declared > 64 * 1024) {
    if (form) return redirect("/?report=error");
    return NextResponse.json({ error: "report is too large." }, { status: 413 });
  }

  const limit = rateLimit(
    clientKey(request.headers, "report"),
    5,
    60 * 60 * 1000,
  );
  if (!limit.ok) {
    if (form) return redirect("/?report=limit");
    return NextResponse.json(
      { error: `too many reports — try again in ${limit.retryIn}s.` },
      { status: 429 },
    );
  }

  const body = form
    ? await request.formData().catch(() => null)
    : ((await request.json().catch(() => null)) as Body | null);

  if (!body) {
    if (form) return redirect("/?report=error");
    return NextResponse.json({ error: "bad request." }, { status: 400 });
  }

  const read = (key: keyof Body): unknown =>
    form
      ? (body as FormData).get(key)
      : (body as Body)[key];

  const handle = normalizeUsername(String(read("handle") ?? ""));

  const fail = (status: number, code: string, message: string) => {
    if (form) {
      return redirect(
        /^[a-z0-9-]{3,20}$/.test(handle)
          ? `/report/${encodeURIComponent(handle)}?error=${code}`
          : "/?report=error",
      );
    }
    return NextResponse.json({ error: message }, { status });
  };

  if (!/^[a-z0-9-]{3,20}$/.test(handle) || RESERVED_USERNAMES.has(handle)) {
    return fail(404, "missing", "unknown page.");
  }

  if (getDemo(handle)) {
    return fail(
      400,
      "demo",
      "this is an official demo page — email us instead.",
    );
  }

  const reason: ReportReason | null = isReportReason(read("reason"))
    ? (read("reason") as ReportReason)
    : null;
  if (!reason) return fail(400, "reason", "pick a reason.");

  const details =
    typeof read("details") === "string"
      ? (read("details") as string).trim().slice(0, REPORT_DETAILS_MAX)
      : "";

  let owner: Awaited<ReturnType<typeof getProfileOwner>> = null;
  try {
    owner = await getProfileOwner(handle);
  } catch (error) {
    console.error("[report] lookup failed", error);
    return fail(500, "save", "couldn't reach the server — try again.");
  }

  if (!owner) return fail(404, "missing", "unknown page.");
  if (owner.bannedAt || pauseActive(owner)) {
    return fail(409, "banned", "this page is already unavailable.");
  }

  // A report has no session to gate it, so the captcha is the only proof a
  // person is behind it. Checked late: a bad handle or a hidden page must not
  // spend the visitor's one-time token.
  if (
    !(await verifyCaptcha(
      String(read("smart-token") ?? ""),
      clientIp(request.headers),
    ))
  ) {
    return fail(400, "captcha", "captcha check failed — try again.");
  }

  const reporter = await getSessionUser();

  try {
    await createReport({
      // Reports always point at the canonical address, even when the visitor
      // found the page through an alias.
      handle: owner.handle,
      profileUserId: owner.userId,
      reporterUserId: reporter?.id ?? null,
      reason,
      details,
    });
  } catch (error) {
    console.error("[report] insert failed", error);
    return fail(500, "save", "couldn't save the report — try again.");
  }

  if (form) return redirect(`/report/${encodeURIComponent(handle)}?sent=1`);
  return NextResponse.json({ ok: true });
}
