"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { verifyCaptcha } from "@/lib/captcha";
import { getDemo } from "@/lib/demos";
import { getLocale, getTr } from "@/lib/i18n-server";
import { LEGAL } from "@/lib/legal";
import { emailMode } from "@/lib/mail/config";
import { DEFAULT_PROFILE, mergeProfile } from "@/lib/profile";
import { inspectUsername, normalizeUsername } from "@/lib/username";
import {
  createAccount,
  getAccountByEmail,
  isHandleTaken,
  isUniqueViolation,
} from "@/lib/db/queries";
import {
  consumeRegistrationCode,
  issueRegistrationCode,
  verifyRegistrationCode,
} from "./email-codes";
import { hashPassword, verifyPassword } from "./password";
import { clientIp, clientKey, rateLimit } from "./rate-limit";
import { createSession } from "./session";
import type { AuthState, CodeRequestState } from "./types";
import type { Locale } from "@/lib/i18n";

/** A valid hash so a missing account costs the same time as a wrong password. */
const DUMMY_HASH =
  "$argon2id$v=19$m=19456,t=2,p=1$vtUZJpyAwjRXZjez5Ja8Kw$rffz7LdhIW5X2syyPsSvxqCAoBAZL/R+FGA0vDgq+kw";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Shared by "send code" and "create account" so the two steps cannot drift. */
function signupFields(formData: FormData): {
  handle: string;
  email: string;
  password: string;
  code: string;
  consent: boolean;
} {
  return {
    handle: normalizeUsername(String(formData.get("handle") ?? "")),
    email: String(formData.get("email") ?? "")
      .trim()
      .toLowerCase(),
    password: String(formData.get("password") ?? ""),
    code: String(formData.get("code") ?? "").trim(),
    consent: formData.get("consent") === "on",
  };
}

function identityError(
  handle: string,
  email: string,
  locale: Locale,
  t: (text: string, vars?: Record<string, string | number>) => string,
): string | null {
  const verdict = inspectUsername(handle, locale);
  if (verdict.status !== "checking") return verdict.message;
  if (getDemo(handle)) return t("that name belongs to a demo page.");
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return t("that email doesn't look right.");
  }
  return null;
}

/**
 * Step one of signup: validate the name/email and send a six-digit code.
 * In the default development mode (`off`) this is a no-op and the UI shows the
 * public beta code; in `guest` mode the UI skips this step entirely.
 */
export async function requestCodeAction(input: {
  handle: string;
  email: string;
  captchaToken?: string;
}): Promise<CodeRequestState> {
  const mode = emailMode();
  const locale = await getLocale();
  const t = await getTr();
  if (mode === "guest") {
    return { ok: false, error: t("guest mode doesn't need a code.") };
  }

  const handle = normalizeUsername(String(input.handle ?? ""));
  const email = String(input.email ?? "")
    .trim()
    .toLowerCase();

  const requestHeaders = await headers();
  const ip = clientIp(requestHeaders);
  const ipLimit = rateLimit(
    clientKey(requestHeaders, "code:ip"),
    10,
    15 * 60 * 1000,
  );
  if (!ipLimit.ok) {
    return {
      ok: false,
      error: t("too many code requests — try again in {seconds}s.", {
        seconds: ipLimit.retryIn,
      }),
    };
  }

  const invalid = identityError(handle, email, locale, t);
  if (invalid) return { ok: false, error: invalid };

  try {
    if (await isHandleTaken(handle)) {
      return {
        ok: false,
        error: t("r1x.lol/{handle} is already taken.", { handle }),
      };
    }
    if (await getAccountByEmail(email)) {
      return {
        ok: false,
        error: t("an account with that email already exists."),
      };
    }
  } catch (error) {
    console.error("[auth] code lookup failed", error);
    return {
      ok: false,
      error: t("couldn't reach the server — try again."),
    };
  }

  const emailLimit = rateLimit(`code:email:${email}`, 5, 5 * 60 * 1000);
  if (!emailLimit.ok) {
    return {
      ok: false,
      error: t("too many codes for this address — try again in {seconds}s.", {
        seconds: emailLimit.retryIn,
      }),
    };
  }

  // Checked after the identity lookups so a mistyped or taken name does not
  // burn the one-per-minute resend budget.
  if (mode === "smtp") {
    const cooldown = rateLimit(`code:send:${email}`, 1, 60 * 1000);
    if (!cooldown.ok) {
      return {
        ok: false,
        error: t(
          "a code was just sent — wait {seconds}s before asking again.",
          { seconds: cooldown.retryIn },
        ),
      };
    }
  }

  // Without this a bot could mail-bomb an address through our SMTP: the IP
  // limit alone was spoofable and there was no other human check here.
  if (!(await verifyCaptcha(String(input.captchaToken ?? ""), ip))) {
    return { ok: false, error: t("captcha check failed — try again.") };
  }

  const result = await issueRegistrationCode(email);
  return result.ok ? result : { ok: false, error: t(result.error) };
}

export async function registerAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const mode = emailMode();
  const locale = await getLocale();
  const t = await getTr();
  const { handle, email, password, code, consent } = signupFields(formData);
  const remember = formData.get("remember") === "on";

  const requestHeaders = await headers();
  const ip = clientIp(requestHeaders);
  const limit = rateLimit(clientKey(requestHeaders, "register"), 5, 10 * 60 * 1000);
  if (!limit.ok) {
    return {
      error: t("too many attempts — try again in {seconds}s.", {
        seconds: limit.retryIn,
      }),
    };
  }

  const invalid = identityError(handle, email, locale, t);
  if (invalid) return { error: invalid };

  if (password.length < 8) {
    return { error: t("password needs at least 8 characters.") };
  }
  if (password.length > 200) return { error: t("password is too long.") };
  if (!consent) {
    return {
      error: t(
        "please accept the terms and the privacy policy to create an account.",
      ),
    };
  }

  const captchaToken = String(formData.get("smart-token") ?? "");

  // The emailed code is checked first: a typo must not consume a one-time
  // captcha token, and a valid code already proves the address. That is why
  // the second step of smtp signup carries no captcha of its own. Guest
  // signup and the shared beta code have no such proof, so they keep it.
  let codeId: string | null = null;
  if (mode !== "guest") {
    const checked = await verifyRegistrationCode(email, code);
    if (!checked.ok) return { error: t(checked.error) };
    codeId = checked.id;
  }

  if (mode !== "smtp" && !(await verifyCaptcha(captchaToken, ip))) {
    return {
      error: t("captcha check failed — try again."),
      captchaUsed: true,
    };
  }

  const passwordHash = await hashPassword(password);
  const starter = mergeProfile({
    ...DEFAULT_PROFILE,
    handle,
    name: handle,
    background: "",
    mediaType: "",
    trackTitle: "",
    trackUrl: "",
    showPlayer: false,
    showViews: true,
    links: [],
  });

  let userId: string;
  try {
    if (await isHandleTaken(handle)) {
      return {
        error: t("r1x.lol/{handle} is already taken.", { handle }),
        captchaUsed: true,
      };
    }
    if (await getAccountByEmail(email)) {
      return {
        error: t("an account with that email already exists."),
        captchaUsed: true,
      };
    }

    userId = await createAccount({
      email,
      passwordHash,
      handle,
      profile: starter,
      consentAt: new Date(),
      consentVersion: LEGAL.consentVersion,
      // The fixed beta code and guest mode do not prove the address.
      emailVerified: mode === "smtp",
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        error: t("that name or email was just taken — try another."),
        captchaUsed: true,
      };
    }
    console.error("[auth] register failed", error);
    return {
      error: t("couldn't create the account — try again."),
      captchaUsed: true,
    };
  }

  if (codeId) await consumeRegistrationCode(codeId);

  try {
    await createSession(userId, remember);
  } catch (error) {
    console.error("[auth] session failed", error);
    return {
      error: t("account created, but signing in failed — log in instead."),
      captchaUsed: true,
    };
  }

  redirect("/dashboard");
}

export async function loginAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const locale = await getLocale();
  const t = await getTr();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const remember = formData.get("remember") === "on";
  const consent = formData.get("consent") === "on";
  const captchaToken = String(formData.get("smart-token") ?? "");

  const requestHeaders = await headers();
  const ip = clientIp(requestHeaders);
  const ipLimit = rateLimit(clientKey(requestHeaders, "login"), 10, 5 * 60 * 1000);
  const emailLimit = rateLimit(`login:${email}`, 10, 5 * 60 * 1000);
  if (!ipLimit.ok) {
    return {
      error: t("too many attempts — try again in {seconds}s.", {
        seconds: ipLimit.retryIn,
      }),
    };
  }
  if (!emailLimit.ok) {
    return {
      error: t("too many attempts — try again in {seconds}s.", {
        seconds: emailLimit.retryIn,
      }),
    };
  }

  if (!EMAIL_RE.test(email) || !password) {
    return { error: t("wrong email or password.") };
  }

  if (!consent) {
    return { error: t("please accept the terms and the privacy policy to log in.") };
  }

  if (!(await verifyCaptcha(captchaToken, ip))) {
    return {
      error: t("captcha check failed — try again."),
      captchaUsed: true,
    };
  }

  let account: Awaited<ReturnType<typeof getAccountByEmail>> = null;
  try {
    account = await getAccountByEmail(email);
  } catch (error) {
    console.error("[auth] login lookup failed", error);
    return {
      error: t("couldn't reach the server — try again."),
      captchaUsed: true,
    };
  }

  const valid = await verifyPassword(account?.passwordHash ?? DUMMY_HASH, password);
  if (!account || !valid) {
    return { error: t("wrong email or password."), captchaUsed: true };
  }

  try {
    await createSession(account.id, remember);
  } catch (error) {
    console.error("[auth] session failed", error);
    return {
      error: t("couldn't sign in — try again."),
      captchaUsed: true,
    };
  }

  redirect("/dashboard");
}
