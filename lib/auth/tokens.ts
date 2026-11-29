import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Stateless, signed links for password reset and account deletion.
 *
 * Nothing is written to the database, which keeps the flow working on a
 * deployment that does not run migrations. A token is a small payload plus an
 * HMAC; the payload holds the user id, the purpose, the expiry and (for a
 * reset) a fingerprint of the current password hash.
 *
 * Single use:
 * - reset: changing the password changes the hash, so the fingerprint stops
 *   matching and the same link can never be replayed;
 * - delete: the user row is gone, so there is nothing left to act on.
 *
 * `AUTH_TOKEN_SECRET` is the intended key. Without it the app falls back to a
 * hash of `DATABASE_URL` so links keep working on an existing deployment that
 * has not been given a new variable yet.
 */

export type AuthTokenPurpose = "reset" | "delete";

export type AuthTokenPayload = {
  userId: string;
  purpose: AuthTokenPurpose;
  expiresAt: number;
  /** Only for reset links: fingerprint of the password hash at issue time. */
  fingerprint?: string;
};

const TTL_MS: Record<AuthTokenPurpose, number> = {
  reset: 30 * 60 * 1000,
  delete: 60 * 60 * 1000,
};

const MAX_TOKEN_LENGTH = 4096;

function secret(): string | null {
  const explicit = process.env.AUTH_TOKEN_SECRET?.trim();
  if (explicit) return explicit;

  const database = process.env.DATABASE_URL?.trim();
  return database ? `biax-token:${database}` : null;
}

function base64url(value: string | Buffer): string {
  return Buffer.from(value).toString("base64url");
}

/** Short, non-reversible fingerprint of a stored password hash. */
export function tokenFingerprint(passwordHash: string): string {
  return createHash("sha256")
    .update(passwordHash)
    .digest("base64url")
    .slice(0, 22);
}

function signature(body: string, key: string): string {
  return createHmac("sha256", key).update(body).digest("base64url");
}

/**
 * Returns null when no signing key is configured. Callers treat that as
 * "couldn't prepare the link" rather than crashing a public page.
 */
export function signAuthToken(
  purpose: AuthTokenPurpose,
  userId: string,
  passwordHash?: string,
): string | null {
  const key = secret();
  if (!key) return null;

  const payload: AuthTokenPayload = {
    userId,
    purpose,
    expiresAt: Date.now() + TTL_MS[purpose],
    ...(purpose === "reset" && passwordHash
      ? { fingerprint: tokenFingerprint(passwordHash) }
      : {}),
  };

  const body = base64url(JSON.stringify(payload));
  return `${body}.${signature(body, key)}`;
}

/** Constant-time check of the HMAC, then of the purpose and the expiry. */
export function verifyAuthToken(
  token: string,
  purpose: AuthTokenPurpose,
): AuthTokenPayload | null {
  const key = secret();
  if (!key || !token || token.length > MAX_TOKEN_LENGTH) return null;

  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;

  const expected = signature(parts[0], key);
  const given = parts[1];
  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  let payload: AuthTokenPayload;
  try {
    payload = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
  } catch {
    return null;
  }

  if (
    typeof payload?.userId !== "string" ||
    payload.purpose !== purpose ||
    typeof payload.expiresAt !== "number" ||
    payload.expiresAt <= Date.now()
  ) {
    return null;
  }

  if (purpose === "reset" && typeof payload.fingerprint !== "string") {
    return null;
  }

  return payload;
}
