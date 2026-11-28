import nodemailer, { type Transporter } from "nodemailer";
import { smtpConfig } from "./config";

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

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Verification mail. Deliberately plain: transactional providers are happier
 * with a small multipart message than with a marketing template, and the code
 * is the only thing that has to survive.
 */
export async function sendVerificationCode(
  to: string,
  code: string,
): Promise<void> {
  const config = smtpConfig();
  if (!config) throw new Error("SMTP is not configured.");

  const safeCode = escapeHtml(code);

  await transport().sendMail({
    from: config.from,
    to,
    subject: `bi.ax code: ${code}`,
    text: [
      `your bi.ax code is ${code}.`,
      "",
      "it expires in 10 minutes.",
      "if you didn't ask for this, ignore the email.",
    ].join("\n"),
    html: [
      '<!doctype html><html><body style="margin:0;padding:24px;background:#0b1220;color:#e8eefc;font-family:ui-sans-serif,system-ui,sans-serif">',
      '<div style="max-width:420px;margin:0 auto;padding:28px;border:1px solid #24314d;border-radius:20px;background:#111a2e">',
      '<p style="margin:0 0 6px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#8b9bb8">bi.ax</p>',
      '<h1 style="margin:0 0 18px;font-size:22px;line-height:1.2">your sign-in code</h1>',
      `<p style="margin:0 0 18px;font-family:ui-monospace,monospace;font-size:34px;letter-spacing:9px;color:#87fbea">${safeCode}</p>`,
      '<p style="margin:0;color:#a9b7cf;font-size:14px;line-height:1.6">it expires in 10 minutes.<br>if you didn\'t ask for this, ignore the email.</p>',
      "</div></body></html>",
    ].join(""),
  });
}
