import { NextResponse } from "next/server";
import { destroySession, SESSION_COOKIE } from "@/lib/auth/session";

export async function GET(request: Request) {
  await destroySession();

  const response = NextResponse.redirect(new URL("/", request.url));
  // destroySession() already deletes both through cookies(); repeat on the
  // response so the Set-Cookie headers are guaranteed on this redirect.
  response.cookies.delete(SESSION_COOKIE);
  response.cookies.delete("biax_demo");
  return response;
}
