#!/usr/bin/env node
/**
 * Tiny SMTP sink for local development and the closed beta.
 *
 *   pnpm mail:dev
 *
 * It listens on 127.0.0.1:1025 (SMTP) and 127.0.0.1:8025 (web viewer), accepts
 * any sender/recipient, stores messages as .eml files under .data/mail and
 * prints the six-digit code it finds. Point the app at it with:
 *
 *   EMAIL_MODE=smtp
 *   SMTP_HOST=127.0.0.1
 *   SMTP_PORT=1025
 *   SMTP_FROM="r1x.lol <no-reply@r1x.lolven.xyz>"
 *
 * This is deliberately not a production MTA: it has no TLS, no auth, no
 * delivery and no queue. Production should send through a real relay (Yandex
 * 360, Mail.ru for business, etc.) and keep this only for development.
 */
import { randomBytes } from "node:crypto";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import http from "node:http";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mailDir = path.resolve(
  root,
  process.env.MAIL_DEV_DIR ?? path.join(".data", "mail"),
);
const smtpHost = process.env.MAIL_DEV_HOST ?? "127.0.0.1";
const smtpPort = Number(process.env.MAIL_DEV_PORT ?? 1025);
const httpPort = Number(process.env.MAIL_DEV_HTTP_PORT ?? 8025);
const maxBytes = Number(process.env.MAIL_DEV_MAX_BYTES ?? 5 * 1024 * 1024);

await mkdir(mailDir, { recursive: true });

function decodeWords(value) {
  return value.replace(
    /=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g,
    (_match, _charset, encoding, data) => {
      try {
        if (encoding.toUpperCase() === "B") {
          return Buffer.from(data, "base64").toString("utf8");
        }
        const bytes = data
          .replace(/_/g, " ")
          .replace(/=([0-9A-Fa-f]{2})/g, (_m, hex) =>
            String.fromCharCode(parseInt(hex, 16)),
          );
        return Buffer.from(bytes, "binary").toString("utf8");
      } catch {
        return data;
      }
    },
  );
}

function decodeBody(body, encoding) {
  const kind = encoding.trim().toLowerCase();
  if (kind === "base64") {
    try {
      return Buffer.from(body.replace(/\s+/g, ""), "base64").toString("utf8");
    } catch {
      return body;
    }
  }
  if (kind === "quoted-printable") {
    try {
      return Buffer.from(
        body
          .replace(/=\r?\n/g, "")
          .replace(/=([0-9A-Fa-f]{2})/g, (_m, hex) =>
            String.fromCharCode(parseInt(hex, 16)),
          ),
        "binary",
      ).toString("utf8");
    } catch {
      return body;
    }
  }
  return body;
}

function parseMessage(raw) {
  const split = raw.indexOf("\r\n\r\n");
  const head = split === -1 ? raw : raw.slice(0, split);
  const body = split === -1 ? "" : raw.slice(split + 4);

  const headers = new Map();
  let last = "";
  for (const line of head.split("\r\n")) {
    if ((line.startsWith(" ") || line.startsWith("\t")) && last) {
      headers.set(last, `${headers.get(last)} ${line.trim()}`);
      continue;
    }
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    last = line.slice(0, colon).toLowerCase();
    headers.set(last, line.slice(colon + 1).trim());
  }

  const subject = decodeWords(headers.get("subject") ?? "");
  const from = decodeWords(headers.get("from") ?? "");
  const to = decodeWords(headers.get("to") ?? "");
  const text = decodeBody(
    body,
    headers.get("content-transfer-encoding") ?? "",
  );

  const code =
    text.match(/\b(\d{6})\b/)?.[1] ??
    subject.match(/\b(\d{6})\b/)?.[1] ??
    "";

  return { subject, from, to, text, code };
}

function addressOf(value) {
  return value.match(/<([^>]*)>/)?.[1] ?? value.trim();
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function saveMessage(raw, from, recipients) {
  const name = `${new Date()
    .toISOString()
    .replace(/[:.]/g, "-")}-${randomBytes(4).toString("hex")}.eml`;
  const file = path.join(mailDir, name);
  await writeFile(file, raw, "utf8");

  const parsed = parseMessage(raw);
  const who = recipients.join(", ") || parsed.to || from;
  console.log(
    `[mail] ${parsed.code ? `code ${parsed.code} ` : ""}for ${who} — ${parsed.subject || "(no subject)"}`,
  );
  console.log(`[mail] viewer: http://${smtpHost}:${httpPort}`);
  return name;
}

const smtp = net.createServer((socket) => {
  socket.setEncoding("utf8");

  let buffer = "";
  let dataMode = false;
  let dataLines = [];
  let dataBytes = 0;
  let from = "";
  let recipients = [];
  let authStep = null;

  const send = (line) => socket.write(`${line}\r\n`);
  const resetEnvelope = () => {
    from = "";
    recipients = [];
    dataMode = false;
    dataLines = [];
    dataBytes = 0;
    authStep = null;
  };

  const handleCommand = (line) => {
    if (authStep === "plain") {
      authStep = null;
      send("235 2.7.0 authenticated");
      return;
    }
    if (authStep === "user") {
      authStep = "pass";
      send("334 UGFzc3dvcmQ6");
      return;
    }
    if (authStep === "pass") {
      authStep = null;
      send("235 2.7.0 authenticated");
      return;
    }

    const command = line.trim();
    if (!command) {
      send("500 5.5.2 empty command");
      return;
    }

    const upper = command.toUpperCase();

    if (upper.startsWith("EHLO") || upper.startsWith("HELO")) {
      send("250-r1x.lol dev mail");
      send(`250-SIZE ${maxBytes}`);
      send("250-8BITMIME");
      send("250-AUTH PLAIN LOGIN");
      send("250 OK");
      return;
    }

    if (upper.startsWith("AUTH ")) {
      const parts = command.split(/\s+/);
      if (parts[1]?.toUpperCase() === "LOGIN") {
        authStep = "user";
        send("334 VXNlcm5hbWU6");
        return;
      }
      if (parts[1]?.toUpperCase() === "PLAIN") {
        // Either the initial response is on this line, or the client sends it
        // after the empty 334 challenge.
        if (parts[2]) send("235 2.7.0 authenticated");
        else {
          authStep = "plain";
          send("334 ");
        }
        return;
      }
      send("504 5.5.4 unsupported auth mechanism");
      return;
    }

    if (upper.startsWith("MAIL FROM:")) {
      from = addressOf(command.slice("MAIL FROM:".length));
      send("250 2.1.0 OK");
      return;
    }

    if (upper.startsWith("RCPT TO:")) {
      const to = addressOf(command.slice("RCPT TO:".length));
      if (!to) {
        send("501 5.1.3 bad recipient");
        return;
      }
      recipients.push(to);
      send("250 2.1.5 OK");
      return;
    }

    if (upper === "DATA") {
      if (!from || recipients.length === 0) {
        send("503 5.5.1 need MAIL FROM and RCPT TO first");
        return;
      }
      dataMode = true;
      dataLines = [];
      dataBytes = 0;
      send("354 end with <CRLF>.<CRLF>");
      return;
    }

    if (upper === "RSET") {
      resetEnvelope();
      send("250 2.0.0 OK");
      return;
    }

    if (upper === "NOOP") {
      send("250 2.0.0 OK");
      return;
    }

    if (upper === "QUIT") {
      send("221 2.0.0 bye");
      socket.end();
      return;
    }

    if (upper === "STARTTLS") {
      send("502 5.5.1 STARTTLS is not supported by the dev sink");
      return;
    }

    if (upper === "VRFY") {
      send("252 2.0.0 cannot verify");
      return;
    }

    send("502 5.5.2 command not implemented");
  };

  const drain = () => {
    for (;;) {
      if (dataMode) {
        const newline = buffer.indexOf("\r\n");
        if (newline === -1) return;
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 2);

        if (line === ".") {
          const raw = dataLines.join("\r\n");
          const envelopeFrom = from;
          const envelopeTo = [...recipients];
          dataMode = false;
          dataLines = [];
          dataBytes = 0;
          from = "";
          recipients = [];

          void saveMessage(raw, envelopeFrom, envelopeTo)
            .then(() => send("250 2.0.0 queued as dev"))
            .catch((error) => {
              console.error("[mail] could not store message", error);
              send("451 4.3.0 local storage failed");
            });
          continue;
        }

        dataBytes += Buffer.byteLength(line, "utf8") + 2;
        if (dataBytes > maxBytes) {
          dataMode = false;
          dataLines = [];
          dataBytes = 0;
          send("552 5.3.4 message too big");
          continue;
        }

        // SMTP dot-stuffing: a line starting with ".." becomes ".".
        dataLines.push(line.startsWith("..") ? line.slice(1) : line);
        continue;
      }

      const newline = buffer.indexOf("\r\n");
      if (newline === -1) return;
      const line = buffer.slice(0, newline);
      buffer = buffer.slice(newline + 2);
      handleCommand(line);
    }
  };

  socket.on("data", (chunk) => {
    buffer += chunk;
    drain();
  });
  socket.on("error", (error) => {
    console.error("[mail] smtp socket error", error.message);
  });
  socket.on("close", () => {
    buffer = "";
  });

  send("220 r1x.lol dev mail ready");
});

const web = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? "/", `http://${request.headers.host}`);
    const name = decodeURIComponent(url.pathname.split("/").pop() ?? "");
    const safeName = /^[0-9TZ.\-]+-[a-f0-9]+\.eml$/.test(name) ? name : "";

    if (url.pathname === "/api/messages") {
      const messages = await listMessages();
      response.writeHead(200, { "content-type": "application/json; charset=utf-8" });
      response.end(JSON.stringify(messages, null, 2));
      return;
    }

    if (url.pathname.startsWith("/raw/") && safeName) {
      const raw = await readFile(path.join(mailDir, safeName), "utf8");
      response.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
      response.end(raw);
      return;
    }

    if (url.pathname.startsWith("/m/") && safeName) {
      const raw = await readFile(path.join(mailDir, safeName), "utf8");
      const parsed = parseMessage(raw);
      response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      response.end(page(
        `${parsed.code || "message"} — ${parsed.subject || safeName}`,
        `<p><a href="/">← all messages</a> · <a href="/raw/${safeName}">raw</a></p>
         ${parsed.code ? `<div class="code">${escapeHtml(parsed.code)}</div>` : ""}
         <dl>
           <dt>from</dt><dd>${escapeHtml(parsed.from)}</dd>
           <dt>to</dt><dd>${escapeHtml(parsed.to)}</dd>
           <dt>subject</dt><dd>${escapeHtml(parsed.subject)}</dd>
         </dl>
         <pre>${escapeHtml(parsed.text)}</pre>`,
      ));
      return;
    }

    const messages = await listMessages();
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end(page(
      "r1x.lol dev mail",
      `<p class="hint">captured locally — nothing leaves this machine. refresh after requesting a code.</p>
       ${messages.length === 0 ? "<p>no messages yet.</p>" : ""}
       <table>
         <thead><tr><th>time</th><th>to</th><th>subject</th><th>code</th></tr></thead>
         <tbody>${messages
           .map(
             (message) =>
               `<tr><td>${escapeHtml(message.at)}</td><td>${escapeHtml(message.to)}</td><td><a href="/m/${message.file}">${escapeHtml(message.subject || "(no subject)")}</a></td><td class="code-cell">${escapeHtml(message.code)}</td></tr>`,
           )
           .join("")}</tbody>
       </table>`,
    ));
  } catch (error) {
    console.error("[mail] http error", error);
    response.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
    response.end("internal error\n");
  }
});

function page(title, body) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  :root { color-scheme: dark; }
  body { margin: 0; padding: 32px; background: #0b1220; color: #e8eefc; font: 14px/1.6 ui-sans-serif, system-ui, sans-serif; }
  a { color: #87fbea; }
  table { width: 100%; border-collapse: collapse; margin-top: 18px; }
  th, td { text-align: left; padding: 9px 10px; border-bottom: 1px solid #24314d; vertical-align: top; }
  th { color: #8b9bb8; font-weight: 500; font-size: 12px; text-transform: uppercase; letter-spacing: .08em; }
  .code { margin: 18px 0; font: 700 38px/1 ui-monospace, monospace; letter-spacing: 9px; color: #87fbea; }
  .code-cell { font-family: ui-monospace, monospace; color: #87fbea; }
  .hint { color: #8b9bb8; }
  dl { display: grid; grid-template-columns: 80px 1fr; gap: 4px 12px; }
  dt { color: #8b9bb8; }
  dd { margin: 0; }
  pre { white-space: pre-wrap; overflow-wrap: anywhere; background: #111a2e; border: 1px solid #24314d; border-radius: 12px; padding: 16px; }
</style>
</head>
<body>
<h1>${escapeHtml(title)}</h1>
${body}
</body>
</html>`;
}

async function listMessages() {
  const files = (await readdir(mailDir))
    .filter((file) => file.endsWith(".eml"))
    .sort()
    .reverse()
    .slice(0, 200);

  const messages = [];
  for (const file of files) {
    const full = path.join(mailDir, file);
    const [raw, info] = await Promise.all([
      readFile(full, "utf8"),
      stat(full),
    ]);
    const parsed = parseMessage(raw);
    messages.push({
      file,
      at: info.mtime.toISOString(),
      to: parsed.to,
      from: parsed.from,
      subject: parsed.subject,
      code: parsed.code,
    });
  }
  return messages;
}

smtp.listen(smtpPort, smtpHost, () => {
  console.log(`[mail] smtp    ${smtpHost}:${smtpPort}`);
  console.log(`[mail] viewer  http://${smtpHost}:${httpPort}`);
  console.log(`[mail] storage ${mailDir}`);
});

web.listen(httpPort, smtpHost, () => {
  console.log(`[mail] ready — register, then open the viewer`);
});

smtp.on("error", (error) => {
  console.error("[mail] smtp server error", error);
  process.exitCode = 1;
});
web.on("error", (error) => {
  console.error("[mail] http server error", error);
  process.exitCode = 1;
});

function shutdown(signal) {
  console.log(`\n[mail] ${signal}, closing…`);
  smtp.close();
  web.close(() => process.exit(0));
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
