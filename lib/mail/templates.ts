import type { Locale } from "@/lib/i18n";

/**
 * Transactional email bodies. Kept free of framework imports so the same
 * markup can be rendered from an action, a route handler or a script.
 *
 * Rules that matter for delivery:
 * - tables and inline styles only: Outlook ignores flex/grid and <style> often;
 * - no external images, fonts or tracking pixels: a code email must survive
 *   blocked images and should not report anything to a third party;
 * - a real text/plain alternative next to the HTML, not a stub;
 * - the preheader carries the code, because that is the line clients show.
 */

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MONO =
  "ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace";

type LayoutInput = {
  locale: Locale;
  title: string;
  preheader: string;
  heading: string;
  lines: string[];
  code?: string;
  footnote: string;
};

function layout({
  locale,
  title,
  preheader,
  heading,
  lines,
  code,
  footnote,
}: LayoutInput): string {
  const text = lines
    .map(
      (line) =>
        `<p style="margin:0 0 10px;color:#a9b7cf;font-size:14px;line-height:1.6;font-family:${FONT}">${escapeHtml(line)}</p>`,
    )
    .join("");

  const codeBlock = code
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px">
         <tr>
           <td style="padding:14px 18px;border:1px solid #24314d;border-radius:14px;background:#0b1220">
             <span style="font-family:${MONO};font-size:32px;letter-spacing:8px;color:#87fbea">${escapeHtml(code)}</span>
           </td>
         </tr>
       </table>`
    : "";

  return `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light">
<meta name="supported-color-schemes" content="dark light">
<title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#0b1220;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0b1220">
  <tr>
    <td align="center" style="padding:32px 16px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;background:#111a2e;border:1px solid #24314d;border-radius:20px">
        <tr>
          <td style="padding:28px 28px 24px">
            <p style="margin:0 0 18px;font-family:${FONT};font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#8b9bb8">bi.ax</p>
            <h1 style="margin:0 0 16px;font-family:${FONT};font-size:22px;line-height:1.25;color:#e8eefc">${escapeHtml(heading)}</h1>
            ${codeBlock}
            ${text}
            <p style="margin:16px 0 0;padding-top:16px;border-top:1px solid #24314d;font-family:${FONT};font-size:12px;line-height:1.6;color:#8b9bb8">${escapeHtml(footnote)}</p>
          </td>
        </tr>
      </table>
      <p style="margin:14px 0 0;font-family:${FONT};font-size:11px;line-height:1.6;color:#6d7c96">bi.axven.xyz</p>
    </td>
  </tr>
</table>
</body>
</html>`;
}

const EN = {
  subject: "your bi.ax code",
  heading: "your sign-in code",
  preheader: (code: string) => `your code is ${code} — it expires in 10 minutes`,
  lines: [
    "enter it on the registration page. the code is valid for 10 minutes.",
    "don't forward it to anyone: it is the only thing needed to confirm your email.",
  ],
  footnote: "if you didn't ask for this, ignore the email — nothing will happen.",
};

const RU = {
  subject: "код bi.ax",
  heading: "код для входа",
  preheader: (code: string) => `ваш код — ${code}, действует 10 минут`,
  lines: [
    "введите его на странице регистрации. код действует 10 минут.",
    "не пересылайте его никому: без него почту не подтвердить.",
  ],
  footnote: "если вы ничего не запрашивали, просто проигнорируйте письмо.",
};

export type EmailBody = { subject: string; text: string; html: string };

export function verificationEmail(code: string, locale: Locale): EmailBody {
  const copy = locale === "ru" ? RU : EN;

  return {
    subject: copy.subject,
    text: [
      copy.heading,
      "",
      code,
      "",
      ...copy.lines,
      "",
      copy.footnote,
      "",
      "bi.axven.xyz",
    ].join("\n"),
    html: layout({
      locale,
      title: copy.subject,
      preheader: copy.preheader(code),
      heading: copy.heading,
      lines: copy.lines,
      code,
      footnote: copy.footnote,
    }),
  };
}
