import { randomInt } from "node:crypto";
import {
  bumpEmailCodeAttempts,
  deleteEmailCode,
  deleteExpiredEmailCodes,
  getEmailCode,
  upsertEmailCode,
} from "@/lib/db/queries";
import {
  betaCodesConfigured,
  emailMode,
  isBetaCode,
  smtpConfigured,
} from "@/lib/mail/config";
import { sendVerificationCode } from "@/lib/mail/send";
import { getLocale } from "@/lib/i18n-server";
import { hashPassword, verifyPassword } from "./password";

export const CODE_TTL_MS = 10 * 60 * 1000;
export const MAX_CODE_ATTEMPTS = 5;
const PURPOSE = "register";

export type IssueCodeResult =
  | { ok: true }
  | { ok: false; error: string };

export type VerifyCodeResult =
  | { ok: true; id: string | null }
  | { ok: false; error: string };

function generateCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

/**
 * Creates (or replaces) the pending code for an address and sends it when SMTP
 * is on. In `off` mode it only records that the flow may continue: the access
 * code is checked later against the operator's BETA_CODES list, so no mail and
 * no database row is needed.
 */
export async function issueRegistrationCode(
  email: string,
): Promise<IssueCodeResult> {
  const mode = emailMode();

  if (mode === "guest") {
    return { ok: false, error: "guest mode doesn't use a code." };
  }
  if (mode === "off") {
    if (!betaCodesConfigured()) {
      return {
        ok: false,
        error: "registration isn't open yet — ask for an access code.",
      };
    }
    return { ok: true };
  }

  if (!smtpConfigured()) {
    return {
      ok: false,
      error: "email delivery isn't configured yet — try again later.",
    };
  }

  const code = generateCode();
  const codeHash = await hashPassword(code);
  const expiresAt = new Date(Date.now() + CODE_TTL_MS);

  void deleteExpiredEmailCodes(new Date()).catch(() => {});

  let id: string;
  try {
    id = await upsertEmailCode({
      email,
      purpose: PURPOSE,
      codeHash,
      expiresAt,
    });
  } catch (error) {
    console.error("[auth] could not store the email code", error);
    return { ok: false, error: "couldn't prepare the code — try again." };
  }

  try {
    const locale = await getLocale();
    await sendVerificationCode(email, code, locale);
  } catch (error) {
    console.error("[auth] could not send the email code", error);
    // Do not leave a code the user never received.
    void deleteEmailCode(id).catch(() => {});
    return {
      ok: false,
      error: "couldn't send the email — check the SMTP settings and try again.",
    };
  }

  return { ok: true };
}

/**
 * Checks the submitted code. On success the row is not deleted yet: the caller
 * consumes it only after the account has actually been created, so a failed
 * insert does not force the user to request another email.
 */
export async function verifyRegistrationCode(
  email: string,
  code: string,
): Promise<VerifyCodeResult> {
  const mode = emailMode();

  if (mode === "guest") return { ok: true, id: null };

  if (mode === "off") {
    if (!betaCodesConfigured()) {
      return {
        ok: false,
        error: "registration isn't open yet — ask for an access code.",
      };
    }
    return isBetaCode(code)
      ? { ok: true, id: null }
      : { ok: false, error: "wrong access code." };
  }

  if (!/^\d{6}$/.test(code)) {
    return { ok: false, error: "wrong verification code." };
  }

  let row: Awaited<ReturnType<typeof getEmailCode>>;
  try {
    row = await getEmailCode(email, PURPOSE);
  } catch (error) {
    console.error("[auth] could not read the email code", error);
    return { ok: false, error: "couldn't check the code — try again." };
  }

  if (!row) {
    return {
      ok: false,
      error: "code expired or missing — request a new one.",
    };
  }

  if (row.expiresAt.getTime() <= Date.now()) {
    void deleteEmailCode(row.id).catch(() => {});
    return {
      ok: false,
      error: "code expired — request a new one.",
    };
  }

  if (row.attempts >= MAX_CODE_ATTEMPTS) {
    void deleteEmailCode(row.id).catch(() => {});
    return {
      ok: false,
      error: "too many wrong attempts — request a new code.",
    };
  }

  const valid = await verifyPassword(row.codeHash, code);
  if (!valid) {
    let attempts = row.attempts;
    try {
      attempts = await bumpEmailCodeAttempts(row.id);
    } catch (error) {
      console.error("[auth] could not record a wrong code attempt", error);
    }

    if (attempts >= MAX_CODE_ATTEMPTS) {
      void deleteEmailCode(row.id).catch(() => {});
      return {
        ok: false,
        error: "too many wrong attempts — request a new code.",
      };
    }

    return { ok: false, error: "wrong verification code." };
  }

  return { ok: true, id: row.id };
}

/** Best-effort cleanup after the account exists. */
export async function consumeRegistrationCode(id: string): Promise<void> {
  try {
    await deleteEmailCode(id);
  } catch (error) {
    console.error("[auth] could not consume the email code", error);
  }
}
