import { cookies, headers } from "next/headers";
import {
  DEFAULT_LOCALE,
  LOCALE_AUTO,
  LOCALE_COOKIE,
  localeFromAcceptLanguage,
  normalizeLocale,
  tr,
  type Locale,
} from "./i18n";

/**
 * Request-scoped locale. An explicit cookie (`en` or `ru`) always wins; the
 * default cookie value `auto` follows the browser's Accept-Language header.
 */
export async function getLocale(): Promise<Locale> {
  let stored: string | undefined;
  try {
    const store = await cookies();
    stored = store.get(LOCALE_COOKIE)?.value;
  } catch {
    /* no request context — fall through to the header */
  }

  if (stored && stored !== LOCALE_AUTO) return normalizeLocale(stored);

  try {
    const requestHeaders = await headers();
    return localeFromAcceptLanguage(requestHeaders.get("accept-language"));
  } catch {
    return DEFAULT_LOCALE;
  }
}

/** Convenience for server components and actions: `const t = await getTr()`. */
export async function getTr() {
  const locale = await getLocale();
  return (text: string, vars?: Record<string, string | number>) =>
    tr(locale, text, vars);
}
