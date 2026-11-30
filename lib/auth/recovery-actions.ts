"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { verifyCaptcha } from "@/lib/captcha";
import {
  deleteAccount,
  deleteSessionsForUser,
  getAccountByEmail,
  getAccountById,
  updatePassword,
} from "@/lib/db/queries";
import { getLocale, getTr } from "@/lib/i18n-server";
import { LEGAL } from "@/lib/legal";
import { emailMode, smtpConfigured } from "@/lib/mail/config";
import { sendAccountDeletion, sendPasswordReset } from "@/lib/mail/send";
import { deleteUserUploads } from "@/lib/uploads";
import { hashPassword } from "./password";
import { clientIp, clientKey, rateLimit } from "./rate-limit";
import { destroySession, getSessionUser } from "./session";
import { signAuthToken, tokenFingerprint, verifyAuthToken } from "./tokens";
import type { NoticeState } from "./types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function appUrl(): string {
  const configured = process.env.APP_URL?.trim();
  return (configured || `https://${LEGAL.site}`).replace(/\/+$/, "");
}

function mailReady(): boolean {
  return emailMode() === "smtp" && smtpConfigured();
}

/**
 * Step one of a reset. The response is deliberately identical whether or not
 * the address belongs to an account: otherwise the form becomes a way to ask
 * "does this person use r1x.lol?".
 */
export async function requestPasswordResetAction(
  _prev: NoticeState,
  formData: FormData,
): Promise<NoticeState> {
  const t = await getTr();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const captchaToken = String(formData.get("smart-token") ?? "");

  const requestHeaders = await headers();
  const ip = clientIp(requestHeaders);

  const ipLimit = rateLimit(
    clientKey(requestHeaders, "reset:ip"),
    5,
    15 * 60 * 1000,
  );
  if (!ipLimit.ok) {
    return {
      error: t("too many attempts — try again in {seconds}s.", {
        seconds: ipLimit.retryIn,
      }),
    };
  }

  if (!EMAIL_RE.test(email) || email.length > 254) {
    return { error: t("that email doesn't look right.") };
  }

  if (!mailReady()) {
    return {
      error: t("email delivery is off here, so the link can't be sent."),
    };
  }

  if (!(await verifyCaptcha(captchaToken, ip))) {
    return {
      error: t("captcha check failed — try again."),
      captchaUsed: true,
    };
  }

  const emailLimit = rateLimit(
    `reset:mail:${email}`,
    3,
    15 * 60 * 1000,
  );
  if (!emailLimit.ok) {
    return {
      error: t("too many attempts — try again in {seconds}s.", {
        seconds: emailLimit.retryIn,
      }),
      captchaUsed: true,
    };
  }

  // Every failure below is swallowed on purpose: a different answer for
  // "account exists but mail broke" would be just as revealing as a direct
  // "no such account".
  try {
    const account = await getAccountByEmail(email);
    if (account) {
      const token = signAuthToken("reset", account.id, account.passwordHash);
      if (token) {
        const locale = await getLocale();
        await sendPasswordReset(
          account.email,
          `${appUrl()}/reset/${token}`,
          locale,
        );
      } else {
        console.error("[auth] AUTH_TOKEN_SECRET and DATABASE_URL are both unset");
      }
    }
  } catch (error) {
    console.error("[auth] password reset mail failed", error);
  }

  return { ok: true };
}

export async function resetPasswordAction(
  _prev: NoticeState,
  formData: FormData,
): Promise<NoticeState> {
  const t = await getTr();
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const requestHeaders = await headers();
  const limit = rateLimit(
    clientKey(requestHeaders, "reset:submit"),
    10,
    15 * 60 * 1000,
  );
  if (!limit.ok) {
    return {
      error: t("too many attempts — try again in {seconds}s.", {
        seconds: limit.retryIn,
      }),
    };
  }

  if (password.length < 8) {
    return { error: t("password needs at least 8 characters.") };
  }
  if (password.length > 200) return { error: t("password is too long.") };
  if (password !== confirm) return { error: t("passwords don't match.") };

  const payload = verifyAuthToken(token, "reset");
  if (!payload) {
    return { error: t("this link is invalid or has expired.") };
  }

  let account: Awaited<ReturnType<typeof getAccountById>> = null;
  try {
    account = await getAccountById(payload.userId);
  } catch (error) {
    console.error("[auth] reset lookup failed", error);
    return { error: t("couldn't reach the server — try again.") };
  }

  // The fingerprint is what makes the link single-use: once the password
  // changes, this token can never match again.
  if (
    !account ||
    !payload.fingerprint ||
    tokenFingerprint(account.passwordHash) !== payload.fingerprint
  ) {
    return {
      error: t("this link has already been used or has expired."),
    };
  }

  try {
    await updatePassword(account.id, await hashPassword(password));
    await deleteSessionsForUser(account.id);
  } catch (error) {
    console.error("[auth] password update failed", error);
    return { error: t("couldn't save the new password — try again.") };
  }

  redirect("/login?reset=1");
}

/** Signed-in step: mail the deletion link to the account address. */
export async function requestAccountDeletionAction(
  _prev: NoticeState,
  _formData: FormData,
): Promise<NoticeState> {
  const t = await getTr();
  const user = await getSessionUser();
  if (!user) return { error: t("log in to delete your account.") };
  if (!mailReady()) {
    return { error: t("email delivery is off here, so the link can't be sent.") };
  }

  const limit = rateLimit(`delete:mail:${user.id}`, 3, 60 * 60 * 1000);
  if (!limit.ok) {
    return {
      error: t("too many attempts — try again in {seconds}s.", {
        seconds: limit.retryIn,
      }),
    };
  }

  const token = signAuthToken("delete", user.id);
  if (!token) {
    console.error("[auth] AUTH_TOKEN_SECRET and DATABASE_URL are both unset");
    return { error: t("couldn't prepare the link — try again.") };
  }

  try {
    const locale = await getLocale();
    await sendAccountDeletion(
      user.email,
      `${appUrl()}/delete-account/${token}`,
      locale,
    );
  } catch (error) {
    console.error("[auth] deletion mail failed", error);
    return {
      error: t("couldn't send the email — check the SMTP settings and try again."),
    };
  }

  return { ok: true };
}

/** Final step: the link is the proof, no session required. */
export async function confirmAccountDeletionAction(
  _prev: NoticeState,
  formData: FormData,
): Promise<NoticeState> {
  const t = await getTr();
  const token = String(formData.get("token") ?? "");

  const payload = verifyAuthToken(token, "delete");
  if (!payload) {
    return { error: t("this link is invalid or has expired.") };
  }

  const current = await getSessionUser();

  let deleted = false;
  try {
    deleted = await deleteAccount(payload.userId);
  } catch (error) {
    console.error("[auth] account deletion failed", error);
    return { error: t("couldn't delete the account — try again.") };
  }

  if (!deleted) {
    return { error: t("this link has already been used or has expired.") };
  }

  // Database first: if the folder removal fails, only orphaned files remain,
  // never an account that still works without its media.
  await deleteUserUploads(payload.userId);

  if (current?.id === payload.userId) {
    await destroySession();
  }

  redirect("/account-deleted");
}
