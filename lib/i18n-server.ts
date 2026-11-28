import { cookies } from "next/headers";
import { LOCALE_COOKIE, normalizeLocale, tr, type Locale } from "./i18n";

/** Request-scoped locale from the cookie set by the language switch. */
export async function getLocale(): Promise<Locale> {
  try {
    const store = await cookies();
    return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
  } catch {
    return "en";
  }
}

/** Convenience for server components and actions: `const t = await getTr()`. */
export async function getTr() {
  const locale = await getLocale();
  return (text: string, vars?: Record<string, string | number>) =>
    tr(locale, text, vars);
}
