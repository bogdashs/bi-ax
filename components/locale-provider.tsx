"use client";

import { createContext, useContext, type ReactNode } from "react";
import { tr, type Locale } from "@/lib/i18n";

const LocaleContext = createContext<Locale>("en");

export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  return (
    <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

/** `const t = useTr(); t("log in")` — missing keys fall back to English. */
export function useTr() {
  const locale = useLocale();
  return (text: string, vars?: Record<string, string | number>) =>
    tr(locale, text, vars);
}
