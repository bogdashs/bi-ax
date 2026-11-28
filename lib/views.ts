import { hasAnalyticsConsent } from "@/lib/consent";

const STORAGE_KEY = "biax:views:v1";
const SESSION_PREFIX = "biax:viewed:";

type ViewMap = Record<string, number>;

function read(): ViewMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as ViewMap) : {};
  } catch {
    return {};
  }
}

function getViewBoost(handle: string): number {
  try {
    return read()[handle] ?? 0;
  } catch {
    return 0;
  }
}

/** Count one view per tab/session and return the total local boost. */
export function recordView(handle: string): number {
  // Purely optional: without consent nothing is written and no boost is shown.
  if (!hasAnalyticsConsent()) return 0;

  try {
    const sessionKey = `${SESSION_PREFIX}${handle}`;
    if (window.sessionStorage.getItem(sessionKey)) return getViewBoost(handle);

    window.sessionStorage.setItem(sessionKey, "1");
    const map = read();
    map[handle] = (map[handle] ?? 0) + 1;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    return map[handle];
  } catch {
    return 0;
  }
}

/** Wipe optional view data when consent is downgraded or withdrawn. */
export function clearViewData(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    for (let index = window.sessionStorage.length - 1; index >= 0; index -= 1) {
      const key = window.sessionStorage.key(index);
      if (key?.startsWith(SESSION_PREFIX)) window.sessionStorage.removeItem(key);
    }
  } catch {
    /* ignore */
  }
}
