"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Moon, Settings, Sun, X } from "lucide-react";
import {
  LOCALE_AUTO,
  LOCALE_COOKIE,
  type Locale,
} from "@/lib/i18n";
import { useTr } from "@/components/locale-provider";
import { THEME_COOKIE, THEME_KEY, normalizeTheme, type Theme } from "@/lib/theme";

type LocaleChoice = "auto" | Locale;

function readLocaleChoice(): LocaleChoice {
  try {
    const match = document.cookie.match(
      new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=([^;]*)`),
    );
    const value = match?.[1];
    if (value === "en" || value === "ru" || value === LOCALE_AUTO) return value;
  } catch {
    /* cookies blocked — treat as auto */
  }
  return "auto";
}

/**
 * One gear for every visitor preference. Replaces the old inline “en · ru ·
 * black” row: the panel slides over the page so the header stays calm, and it
 * works as a full-height sheet on a phone.
 */
export function Preferences({ className = "" }: { className?: string }) {
  const t = useTr();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const gearRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [theme, setTheme] = useState<Theme>("night");
  const [choice, setChoice] = useState<LocaleChoice>("auto");

  useEffect(() => {
    setMounted(true);
    setTheme(normalizeTheme(document.documentElement.dataset.theme));
    setChoice(readLocaleChoice());
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = scroll;
      gearRef.current?.focus();
    };
  }, [open]);

  function chooseLocale(next: LocaleChoice) {
    setChoice(next);
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    // Server components carry the copy, so a reload is the honest switch.
    window.location.reload();
  }

  function chooseTheme(next: Theme) {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      /* private mode — the cookie below still applies for this session */
    }
    document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <>
      <button
        ref={gearRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("settings")}
        title={t("settings")}
        aria-expanded={open}
        className={`inline-flex size-9 items-center justify-center rounded-full border border-line bg-white/4 text-faint transition-colors hover:text-ink ${className}`}
      >
        <Settings className="size-4" strokeWidth={2} />
      </button>

      {/* Portal: the header glass uses backdrop-filter, which would otherwise
          become the containing block and shrink the drawer to the header. */}
      {mounted &&
        createPortal(
          <div
            aria-hidden={!open}
            inert={!open}
            className={`fixed inset-0 z-[95] overflow-hidden ${
              open ? "" : "pointer-events-none"
            }`}
          >
        <button
          type="button"
          tabIndex={-1}
          aria-label={t("close")}
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-black/55 transition-opacity duration-300 ${
            open ? "opacity-100" : "opacity-0"
          }`}
        />

        <aside
          role="dialog"
          aria-modal="true"
          aria-label={t("settings")}
          className={`glass absolute inset-y-0 right-0 flex w-[min(92vw,340px)] flex-col gap-5 overflow-y-auto rounded-l-[24px] border-l border-line p-5 transition-transform duration-300 ease-out ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <p className="font-display text-[17px] font-semibold">
              {t("settings")}
            </p>
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("close")}
              className="inline-flex size-9 items-center justify-center rounded-full text-faint transition-colors hover:bg-white/6 hover:text-ink"
            >
              <X className="size-4" strokeWidth={2} />
            </button>
          </div>

          <section className="flex flex-col gap-2">
            <p className="font-mono text-[10.5px] uppercase tracking-wide text-faint">
              {t("language")}
            </p>
            <div
              role="radiogroup"
              aria-label={t("language")}
              className="grid grid-cols-3 gap-1 rounded-full border border-line bg-white/4 p-1"
            >
              {(
                [
                  { value: "auto" as const, label: t("auto") },
                  { value: "en" as const, label: "EN" },
                  { value: "ru" as const, label: "RU" },
                ]
              ).map((item) => (
                <button
                  key={item.value}
                  type="button"
                  role="radio"
                  aria-checked={choice === item.value}
                  onClick={() => chooseLocale(item.value)}
                  className={`rounded-full px-2 py-1.5 font-mono text-[11px] uppercase transition-colors ${
                    choice === item.value
                      ? "bg-accent text-[#08121f]"
                      : "text-faint hover:text-ink"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="px-1 text-[11.5px] leading-relaxed text-faint">
              {t("auto follows your browser language.")}
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <p className="font-mono text-[10.5px] uppercase tracking-wide text-faint">
              {t("theme")}
            </p>
            <div role="radiogroup" aria-label={t("theme")} className="grid gap-1.5">
              {(
                [
                  {
                    value: "night" as const,
                    label: t("night theme"),
                    hint: t("deep blue, the default"),
                    Icon: Sun,
                  },
                  {
                    value: "black" as const,
                    label: t("black theme"),
                    hint: t("pitch black, easier on oled"),
                    Icon: Moon,
                  },
                ]
              ).map(({ value, label, hint, Icon }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={theme === value}
                  onClick={() => chooseTheme(value)}
                  className={`flex items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-colors ${
                    theme === value
                      ? "border-accent/50 bg-accent/10"
                      : "border-line bg-white/3 hover:bg-white/6"
                  }`}
                >
                  <span
                    className={`grid size-9 shrink-0 place-items-center rounded-xl ${
                      value === "black" ? "bg-black text-white/80" : "bg-[#0f1b2e] text-white/80"
                    }`}
                  >
                    <Icon className="size-4" strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-medium text-ink">
                      {label}
                    </span>
                    <span className="block text-[11.5px] text-faint">{hint}</span>
                  </span>
                  {theme === value && (
                    <Check className="size-4 shrink-0 text-accent" strokeWidth={2.6} />
                  )}
                </button>
              ))}
            </div>
          </section>
        </aside>
          </div>,
          document.body,
        )}
    </>
  );
}
