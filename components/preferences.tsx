"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { LOCALE_COOKIE, type Locale } from "@/lib/i18n";
import { useTr } from "@/components/locale-provider";
import { THEME_COOKIE, THEME_KEY, type Theme, normalizeTheme } from "@/lib/theme";

export function LanguageSwitch({ locale }: { locale: Locale }) {
  function choose(next: Locale) {
    if (next === locale) return;
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
    // Server components carry the copy, so a reload is the honest switch.
    window.location.reload();
  }

  return (
    <div
      role="group"
      aria-label="Language"
      className="inline-flex items-center rounded-full border border-line bg-white/4 p-0.5"
    >
      {(["en", "ru"] as const).map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => choose(code)}
          aria-pressed={locale === code}
          className={`rounded-full px-2 py-0.5 font-mono text-[10.5px] uppercase transition-colors ${
            locale === code
              ? "bg-accent text-[#08121f]"
              : "text-faint hover:text-ink"
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  );
}

export function ThemeSwitch({ wide = false }: { wide?: boolean }) {
  const t = useTr();
  const [theme, setTheme] = useState<Theme>("night");

  useEffect(() => {
    setTheme(normalizeTheme(document.documentElement.dataset.theme));
  }, []);

  function toggle() {
    const next: Theme = theme === "black" ? "night" : "black";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      /* private mode — the cookie below still applies for this session */
    }
    document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }

  const Icon = theme === "black" ? Moon : Sun;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={theme === "black"}
      title={
        theme === "black"
          ? t("switch to night theme")
          : t("switch to black theme")
      }
      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/4 px-2 py-1 font-mono text-[10.5px] uppercase text-faint transition-colors hover:text-ink"
    >
      <Icon className="size-3" strokeWidth={2} />
      {wide ? t(theme === "black" ? "black" : "night") : null}
    </button>
  );
}

export function Preferences({
  locale,
  wide = false,
  className = "",
}: {
  locale: Locale;
  wide?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <LanguageSwitch locale={locale} />
      <ThemeSwitch wide={wide} />
    </div>
  );
}
