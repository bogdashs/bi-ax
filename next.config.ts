import type { NextConfig } from "next";

/**
 * Production-only content policy. The app ships two inline scripts (theme and
 * the cookie banner) and the SmartCaptcha widget, so scripts stay
 * `'unsafe-inline'`; everything else is pinned to this origin plus passive
 * media the owner may point at. Development keeps no CSP because the dev
 * server needs eval and websockets.
 */
const PROD_CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' 'unsafe-inline' https://smartcaptcha.yandexcloud.net https://smartcaptcha.cloud.yandex.ru",
  "style-src 'self' 'unsafe-inline' https://smartcaptcha.yandexcloud.net https://smartcaptcha.cloud.yandex.ru",
  "img-src 'self' data: blob: https: http:",
  "media-src 'self' blob: https: http:",
  "font-src 'self' data: https: http:",
  "frame-src https://smartcaptcha.yandexcloud.net https://smartcaptcha.cloud.yandex.ru",
  "connect-src 'self' https://smartcaptcha.yandexcloud.net https://smartcaptcha.cloud.yandex.ru",
].join("; ");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "standalone",
  devIndicators: false,
  poweredByHeader: false,
  // Native/DB/mail packages must stay outside the bundler.
  serverExternalPackages: ["@node-rs/argon2", "postgres", "nodemailer"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // HSTS без includeSubDomains: axven.xyz может обслуживать другие
          // поддомены, которым HTTPS ещё не настроен.
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          ...(process.env.NODE_ENV === "production"
            ? [{ key: "Content-Security-Policy", value: PROD_CSP }]
            : []),
        ],
      },
    ];
  },
};

export default nextConfig;
