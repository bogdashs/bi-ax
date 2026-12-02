import { NextResponse } from "next/server";
import { requestOrigin } from "@/lib/request-origin";
import { destroySession, SESSION_COOKIE } from "@/lib/auth/session";

/**
 * POST only: destroying a session on a GET is CSRF-able with a plain link or
 * an image tag, and a redirect is not allowed to carry that side effect.
 */
export async function POST(request: Request) {
  await destroySession();

  const response = NextResponse.redirect(new URL("/", requestOrigin(request)), 303);
  // destroySession() already deletes both through cookies(); repeat on the
  // response so the Set-Cookie headers are guaranteed on this redirect.
  response.cookies.delete(SESSION_COOKIE);
  response.cookies.delete("biax_demo");
  return response;
}
