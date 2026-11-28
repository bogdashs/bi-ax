/**
 * Cookie / local-storage consent.
 *
 * Necessary storage (session cookie, editor draft, uploaded media and the
 * consent record itself) does not depend on this. Page views are counted
 * server-side from a salted daily hash, so they store nothing on the device.
 */
export const CONSENT_KEY = "biax:consent:v1";
export const CONSENT_EVENT = "biax:consent";

export type ConsentChoice = "all" | "essential";

export function readConsent(): ConsentChoice | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    return value === "all" || value === "essential" ? value : null;
  } catch {
    return null;
  }
}

export function writeConsent(choice: ConsentChoice): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONSENT_KEY, choice);
  } catch {
    /* storage may be blocked; the banner simply shows again */
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: choice }));
}

export function clearConsent(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CONSENT_KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: null }));
}

/** Kept for future optional storage; the view counter no longer uses it. */
export function hasAnalyticsConsent(): boolean {
  return readConsent() === "all";
}
