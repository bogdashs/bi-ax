/**
 * Registration email delivery is switchable so the beta can run without an
 * SMTP provider, then move to real mail without touching the UI:
 *
 *   EMAIL_MODE=off    operator-issued access codes from BETA_CODES, no mail
 *   EMAIL_MODE=smtp   real six-digit codes, sent through SMTP_* below
 *   EMAIL_MODE=guest  no code step at all (email is still the login name)
 *
 * Development defaults to `off`; production defaults to `smtp` and fails
 * closed when SMTP is not configured. That is deliberate: a production deploy
 * must never silently accept a public beta code.
 */
export type EmailMode = "off" | "smtp" | "guest";

/** Comma/space-separated access codes for `EMAIL_MODE=off`. */
export function betaCodes(): string[] {
  const raw = process.env.BETA_CODES?.trim();
  if (!raw) return [];

  return [
    ...new Set(
      raw
        .split(/[\s,]+/)
        .map((code) => code.trim().toUpperCase())
        .filter(Boolean),
    ),
  ];
}

export function betaCodesConfigured(): boolean {
  return betaCodes().length > 0;
}

export function isBetaCode(code: string): boolean {
  const normalized = code.trim().toUpperCase();
  return normalized.length > 0 && betaCodes().includes(normalized);
}

export function emailMode(): EmailMode {
  const raw = process.env.EMAIL_MODE?.trim().toLowerCase();
  if (raw === "off" || raw === "smtp" || raw === "guest") return raw;
  return process.env.NODE_ENV === "production" ? "smtp" : "off";
}

export type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from: string;
  replyTo?: string;
  rejectUnauthorized: boolean;
};

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  return /^(1|true|yes|on)$/i.test(value.trim());
}

/** Null when SMTP_HOST/SMTP_FROM are missing or the auth pair is incomplete. */
export function smtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim();
  if (!host) return null;

  const port = Number(process.env.SMTP_PORT ?? 587);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) return null;

  const user = process.env.SMTP_USER?.trim() || undefined;
  const pass = process.env.SMTP_PASS || undefined;
  // Some relays are open on localhost; if credentials are present, they must
  // be a complete pair.
  if ((user && !pass) || (!user && pass)) return null;

  return {
    host,
    port,
    secure: bool(process.env.SMTP_SECURE, port === 465),
    user,
    pass,
    from:
      process.env.SMTP_FROM?.trim() || "r1x.lol <no-reply@bi.axven.xyz>",
    // A code mail is often answered by mistake; that should reach a human
    // mailbox instead of the no-reply sink.
    replyTo: process.env.SMTP_REPLY_TO?.trim() || undefined,
    rejectUnauthorized: bool(
      process.env.SMTP_TLS_REJECT_UNAUTHORIZED,
      true,
    ),
  };
}

export function smtpConfigured(): boolean {
  return smtpConfig() !== null;
}
