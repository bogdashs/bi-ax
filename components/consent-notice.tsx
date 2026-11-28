import Link from "next/link";
import { tr, type Locale } from "@/lib/i18n";

/**
 * Plain HTML + inline script on purpose: a client component in the root layout
 * took the whole page's hydration down (the landing lost its cursor glow).
 * This version never touches React, so it cannot break any page.
 */
function buildScript(locale: Locale): string {
  const status = JSON.stringify({
    all: tr(locale, "all storage"),
    essential: tr(locale, "essential only"),
    none: tr(locale, "no choice yet"),
  });

  return `(function () {
  var KEY = "biax:consent:v1";
  var STATUS = ${status};
  function read() {
    try {
      var v = localStorage.getItem(KEY);
      return v === "all" || v === "essential" ? v : null;
    } catch (e) { return null; }
  }
  function write(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
  }
  function sync() {
    var choice = read();
    var banner = document.getElementById("biax-consent");
    if (banner) {
      var hide = choice !== null || location.pathname === "/cookies";
      banner.hidden = hide;
      banner.style.display = hide ? "none" : "";
    }
    var el = document.getElementById("biax-consent-status");
    if (el) {
      el.textContent = choice === "all" ? STATUS.all
        : choice === "essential" ? STATUS.essential : STATUS.none;
    }
    var buttons = document.querySelectorAll("[data-biax-consent]");
    for (var j = 0; j < buttons.length; j++) {
      var pressed = buttons[j].getAttribute("data-biax-consent") === choice;
      buttons[j].setAttribute("aria-pressed", pressed ? "true" : "false");
    }
    var reset = document.getElementById("biax-consent-reset");
    if (reset) reset.hidden = choice === null;
  }
  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var button = target.closest("[data-biax-consent]");
    if (button) {
      var value = button.getAttribute("data-biax-consent");
      if (value === "all" || value === "essential") {
        write(value);
        sync();
      }
      return;
    }
    if (target.closest("#biax-consent-reset")) {
      try { localStorage.removeItem(KEY); } catch (e) {}
      sync();
    }
  });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", sync);
  } else { sync(); }
})();`;
}

export function ConsentNotice({ locale = "en" }: { locale?: Locale }) {
  const t = (text: string) => tr(locale, text);

  return (
    <>
      {/*
        The inline script shows this banner before React hydrates. Without
        suppressHydrationWarning React sees a different `hidden`/`style` value
        and fails the whole page hydration (which once killed the landing
        cursor glow).
      */}
      <div
        id="biax-consent"
        hidden
        suppressHydrationWarning
        className="fixed inset-x-3 bottom-3 z-[70] sm:inset-x-auto sm:left-1/2 sm:w-[min(700px,calc(100%-2rem))] sm:-translate-x-1/2"
      >
        <div className="glass rounded-[22px] p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <p className="min-w-0 flex-1 text-[12.5px] leading-relaxed text-ink/80">
              <span className="font-semibold text-ink">
                {t("cookies & local storage.")}
              </span>{" "}
              {t(
                "necessary bits keep you signed in and your edits on this device. page views are counted anonymously on the server. no ads, no third-party trackers.",
              )}{" "}
              <Link
                href="/cookies"
                className="text-accent underline-offset-2 hover:underline"
              >
                {t("what's stored")}
              </Link>
              {" · "}
              <Link
                href="/privacy"
                className="text-accent underline-offset-2 hover:underline"
              >
                {t("privacy")}
              </Link>
            </p>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                data-biax-consent="essential"
                suppressHydrationWarning
                className="rounded-full border border-line-strong px-3.5 py-2 text-[12px] font-medium text-ink/80 transition-colors duration-200 hover:border-ink/30 hover:text-ink"
              >
                {t("essential only")}
              </button>
              <button
                type="button"
                data-biax-consent="all"
                suppressHydrationWarning
                className="shine grad-brand rounded-full px-4 py-2 text-[12px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5"
              >
                {t("accept all")}
              </button>
            </div>
          </div>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: buildScript(locale) }} />
    </>
  );
}
