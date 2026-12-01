"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Moon,
  Settings,
  ShoppingBag,
  Sun,
  X,
} from "lucide-react";
import { LOCALE_AUTO, LOCALE_COOKIE, type Locale } from "@/lib/i18n";
import { useTr } from "@/components/locale-provider";
import {
  DEFAULT_THEME,
  THEME_COOKIE,
  THEME_KEY,
  normalizeTheme,
  type Theme,
} from "@/lib/theme";

type LocaleChoice = "auto" | Locale;
type Position = { top: number; left: number; width: number };

const PANEL_WIDTH = 300;
const GAP = 8;
const EDGE = 12;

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
 * One gear for every visitor preference: a small popover anchored to the
 * button, not a full-height sheet. It carries no backdrop blur and only
 * animates transform + opacity, so opening it costs a single composited
 * layer instead of re-blurring the page every frame.
 */
export function Preferences({ className = "" }: { className?: string }) {
  const t = useTr();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [position, setPosition] = useState<Position | null>(null);
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME);
  const [choice, setChoice] = useState<LocaleChoice>("auto");
  const gearRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const place = useCallback(() => {
    const gear = gearRef.current;
    if (!gear) return;

    const rect = gear.getBoundingClientRect();
    const width = Math.min(PANEL_WIDTH, window.innerWidth - EDGE * 2);
    // Align the panel's left edge with the gear, then pull it back inside the
    // viewport. A gear near the right edge therefore sits above the popover.
    const left = Math.min(
      Math.max(rect.left, EDGE),
      window.innerWidth - width - EDGE,
    );

    setPosition({
      top: Math.round(rect.bottom + GAP),
      left: Math.round(Math.max(left, EDGE)),
      width,
    });
  }, []);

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
    window.addEventListener("resize", place);
    closeRef.current?.focus();

    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", place);
      document.body.style.overflow = scroll;
      gearRef.current?.focus();
    };
  }, [open, place]);

  function toggle() {
    if (!open) place();
    setOpen((value) => !value);
  }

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
        onClick={toggle}
        aria-label={t("settings")}
        title={t("settings")}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`inline-flex size-9 items-center justify-center rounded-full border border-line bg-white/4 text-faint transition-colors hover:text-ink ${className}`}
      >
        <Settings className="size-4" strokeWidth={2} />
      </button>

      {/* Portal: the header glass uses backdrop-filter, which would otherwise
          become the containing block and trap the popover inside the header. */}
      {mounted &&
        createPortal(
          <div
            aria-hidden={!open}
            inert={!open}
            className={`fixed inset-0 z-[95] ${
              open ? "" : "pointer-events-none"
            }`}
          >
            <button
              type="button"
              tabIndex={-1}
              aria-label={t("close")}
              onClick={() => setOpen(false)}
              className={`absolute inset-0 bg-black/30 transition-opacity duration-150 ${
                open ? "opacity-100" : "opacity-0"
              }`}
            />

            <div
              role="dialog"
              aria-modal="true"
              aria-label={t("settings")}
              style={
                position
                  ? {
                      top: position.top,
                      left: position.left,
                      width: position.width,
                      maxHeight: `calc(100dvh - ${position.top + EDGE}px)`,
                    }
                  : { visibility: "hidden" }
              }
              className={`absolute origin-top-right overflow-y-auto overscroll-contain rounded-[20px] border border-line bg-bg-2 p-4 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.8)] transition-[opacity,translate,scale] duration-150 ease-out ${
                open
                  ? "translate-y-0 scale-100 opacity-100"
                  : "-translate-y-1 scale-95 opacity-0"
              } ${open ? "will-change-[opacity,translate,scale]" : ""}`}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="font-display text-[15px] font-semibold">
                  {t("settings")}
                </p>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={t("close")}
                  className="inline-flex size-8 items-center justify-center rounded-full text-faint transition-colors hover:bg-white/6 hover:text-ink"
                >
                  <X className="size-4" strokeWidth={2} />
                </button>
              </div>

              <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
                {t("language")}
              </p>
              <div
                role="radiogroup"
                aria-label={t("language")}
                className="mt-1.5 grid grid-cols-3 gap-1 rounded-full border border-line bg-white/4 p-1"
              >
                {[
                  { value: "auto" as const, label: t("auto") },
                  { value: "en" as const, label: "EN" },
                  { value: "ru" as const, label: "RU" },
                ].map((item) => (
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

              <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
                {t("theme")}
              </p>
              <div
                role="radiogroup"
                aria-label={t("theme")}
                className="mt-1.5 grid grid-cols-2 gap-1.5"
              >
                {[
                  {
                    value: "black" as const,
                    label: t("black"),
                    hint: t("pitch black, the default"),
                    Icon: Moon,
                    swatch: "bg-black",
                  },
                  {
                    value: "night" as const,
                    label: t("night"),
                    hint: t("deep blue, softer contrast"),
                    Icon: Sun,
                    swatch: "bg-[#0f1b2e]",
                  },
                ].map(({ value, label, hint, Icon, swatch }) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    title={hint}
                    aria-checked={theme === value}
                    onClick={() => chooseTheme(value)}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-colors ${
                      theme === value
                        ? "border-accent/50 bg-accent/10"
                        : "border-line bg-white/3 hover:bg-white/6"
                    }`}
                  >
                    <span
                      className={`grid size-7 shrink-0 place-items-center rounded-lg border border-white/10 text-white/80 ${swatch}`}
                    >
                      <Icon className="size-3.5" strokeWidth={2} />
                    </span>
                    <span className="min-w-0 flex-1 text-[12.5px] font-medium capitalize text-ink">
                      {label}
                    </span>
                    {theme === value && (
                      <Check
                        className="size-3.5 shrink-0 text-accent"
                        strokeWidth={2.6}
                      />
                    )}
                  </button>
                ))}
              </div>

              <p className="mt-3 text-[11px] leading-relaxed text-faint">
                {t("auto follows your browser language.")}
              </p>

              {/* A destination, not a setting — kept apart from the switches. */}
              <div className="mt-4 border-t border-line pt-3">
                <Link
                  href="/shop"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-[14px] border border-line bg-white/3 px-3 py-2.5 text-[13px] text-ink transition-colors hover:bg-white/6"
                >
                  <ShoppingBag
                    className="size-4 shrink-0 text-accent"
                    strokeWidth={2}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1 font-medium">
                    {t("shop")}
                  </span>
                  <ArrowUpRight
                    className="size-3.5 shrink-0 text-faint"
                    strokeWidth={2}
                    aria-hidden
                  />
                </Link>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
