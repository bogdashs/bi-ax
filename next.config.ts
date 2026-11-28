import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "standalone",
  devIndicators: false,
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
        ],
      },
    ];
  },
};

export default nextConfig;
