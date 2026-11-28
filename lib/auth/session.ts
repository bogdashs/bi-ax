import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "@/lib/db/client";
import {
  deleteExpiredSessions,
  deleteSession,
  findSessionUser,
} from "@/lib/db/queries";
import { sessions } from "@/lib/db/schema";

export const SESSION_COOKIE = "biax_session";
/** "stay signed in" (the default) avoids a login every time the browser opens. */
const REMEMBER_TTL_MS = 180 * 24 * 60 * 60 * 1000;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

/** The cookie holds a random token; the database only ever sees its hash. */
function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(
  userId: string,
  remember = true,
): Promise<void> {
  const ttl = remember ? REMEMBER_TTL_MS : SESSION_TTL_MS;
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + ttl);

  await db().insert(sessions).values({
    id: hashToken(token),
    userId,
    expiresAt,
  });

  // Best-effort cleanup of dead sessions; never blocks a login.
  void deleteExpiredSessions(new Date()).catch(() => {});

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ttl / 1000,
  });
}

export type SessionUser = { id: string; email: string };

/**
 * Cached per request: layouts, pages and actions can all ask without hitting
 * the database more than once. Returns null for a missing or expired session.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    return await findSessionUser(hashToken(token), new Date());
  } catch (error) {
    // A database hiccup must not crash the public site.
    console.error("[auth] session lookup failed", error);
    return null;
  }
});

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;

  if (token) {
    try {
      await deleteSession(hashToken(token));
    } catch (error) {
      console.error("[auth] could not revoke session", error);
    }
  }

  store.delete(SESSION_COOKIE);
}
