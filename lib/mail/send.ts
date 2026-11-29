import nodemailer, { type Transporter } from "nodemailer";
import type { Locale } from "@/lib/i18n";
import { smtpConfig } from "./config";
import {
  accountDeletionEmail,
  resetPasswordEmail,
  verificationEmail,
  type EmailBody,
} from "./templates";

/**
 * One cached transport per process. Credentials only change with a restart,
 * which is also when Next reloads env files.
 */
let cached: { key: string; transport: Transporter } | null = null;

function transport(): Transporter {
  const config = smtpConfig();
  if (!config) {
    throw new Error(
      "SMTP is not configured: set SMTP_HOST and SMTP_FROM (plus SMTP_USER/SMTP_PASS if your relay needs auth).",
    );
  }

  const key = JSON.stringify(config);
  if (cached?.key === key) return cached.transport;

  const next = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: config.user
      ? { user: config.user, pass: config.pass ?? "" }
      : undefined,
    tls: { rejectUnauthorized: config.rejectUnauthorized },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });

  cached = { key, transport: next };
  return next;
}

/**
 * Verification mail. Kept small and automatic: a relay is less likely to
 * classify it as bulk, and the headers stop vacation replies from bouncing
 * back into the app.
 */
export async function sendVerificationCode(
  to: string,
  code: string,
  locale: Locale = "en",
): Promise<void> {
  await deliver(to, verificationEmail(code, locale));
}

/** Sign-in link for a forgotten password. */
export async function sendPasswordReset(
  to: string,
  url: string,
  locale: Locale = "en",
): Promise<void> {
  await deliver(to, resetPasswordEmail(url, locale));
}

/** The final confirmation before an account is deleted for good. */
export async function sendAccountDeletion(
  to: string,
  url: string,
  locale: Locale = "en",
): Promise<void> {
  await deliver(to, accountDeletionEmail(url, locale));
}

async function deliver(to: string, mail: EmailBody): Promise<void> {
  const config = smtpConfig();
  if (!config) throw new Error("SMTP is not configured.");

  await transport().sendMail({
    from: config.from,
    to,
    replyTo: config.replyTo,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
    headers: {
      "Auto-Submitted": "auto-generated",
      "X-Auto-Response-Suppress": "All",
    },
  });
}
