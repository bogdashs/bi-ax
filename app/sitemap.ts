import type { MetadataRoute } from "next";
import { DEMOS } from "@/lib/demos";
import { LEGAL } from "@/lib/legal";

const origin = `https://${LEGAL.site}`;

/**
 * Only pages the product itself owns. Legal documents are omitted on purpose
 * (they carry `noindex`), and user pages are not ours to advertise.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: origin, changeFrequency: "weekly", priority: 1 },
    { url: `${origin}/pricing`, changeFrequency: "monthly", priority: 0.8 },
    ...DEMOS.map((demo) => ({
      url: `${origin}/demo/${demo.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
  ];
}
