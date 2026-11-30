/**
 * One source of truth for the public address.
 *
 * The product moved to r1x.lol; mail still leaves from the axven.xyz sender
 * (SMTP_FROM / reply-to), so the mail host deliberately is not derived from
 * this file. Sitemap, robots, metadata and copied links all read from here —
 * a future move is a one-line change plus DNS.
 */
export const SITE = {
  host: "r1x.lol",
  url: "https://r1x.lol",
  brand: "r1x.lol",
  /** The one mailbox that must stay alive; it forwards to a human inbox. */
  contactEmail: "abuse@r1x.lol",
} as const;
