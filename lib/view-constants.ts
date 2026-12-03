/**
 * Shared by the server render, the API route and the client counter. Keep this
 * file free of Node imports so the client component can use the same values.
 */
export const VIEW_TOKEN_TTL_MS = 30 * 60 * 1000;

/** The client waits this long with the tab visible before reporting. */
export const VIEW_DWELL_MS = 2000;

/** The server refuses a POST that arrives sooner than this after the render. */
export const VIEW_MIN_AGE_MS = 1500;

/** One counted view per client per profile per rolling 24 hours. */
export const VIEW_DEDUPE_MS = 24 * 60 * 60 * 1000;

/** Buffered view events are flushed to Postgres on this interval. */
export const VIEW_FLUSH_MS = 15_000;
