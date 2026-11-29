import type { MetadataRoute } from "next";
import { LEGAL } from "@/lib/legal";

const origin = `https://${LEGAL.site}`;

/**
 * Without this file `/robots.txt` fell through to `app/[handle]` and answered
 * with a "nobody here" page. Private routes stay out of the index here; the
 * legal documents are deliberately not listed — they carry a `noindex` meta
 * tag so they remain reachable without being search results.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/dashboard",
          "/admin",
          "/login",
          "/register",
          "/me",
          "/report/",
          "/forgot",
          "/reset/",
          "/delete-account",
          "/account-deleted",
        ],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}
