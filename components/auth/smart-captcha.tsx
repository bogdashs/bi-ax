"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";
import { useLocale } from "@/components/locale-provider";

type SmartCaptchaApi = {
  render: (
    container: HTMLElement,
    options: { sitekey: string; hl?: string },
  ) => number;
  reset?: (widgetId?: number) => void;
  destroy?: (widgetId?: number) => void;
  subscribe?: (
    widgetId: number,
    event: "token-expired" | "success" | "challenge-visible" | "challenge-hidden",
    callback: () => void,
  ) => () => void;
};

/**
 * Yandex SmartCaptcha. The widget is mounted only when the form step that
 * contains it is visible: SmartCaptcha does not render inside a `display:none`
 * container. The explicit `render()` call also survives late mounts and cached
 * scripts, where `onLoad` would never fire again.
 *
 * The server consumes the token once, so a failed submit leaves the widget
 * "solved" with a dead token. `resetSignal` is the form telling the widget to
 * ask again — without it the visitor has to reload the page to retry.
 */
export function SmartCaptcha({ resetSignal = 0 }: { resetSignal?: number }) {
  const sitekey = process.env.NEXT_PUBLIC_SMARTCAPTCHA_SITEKEY;
  const locale = useLocale();
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<number | null>(null);

  useEffect(() => {
    if (!sitekey) return;

    let cancelled = false;
    let rendered = false;
    let attempts = 0;

    const tryRender = () => {
      if (cancelled || rendered) return;

      const api = (
        window as unknown as { smartCaptcha?: SmartCaptchaApi }
      ).smartCaptcha;
      if (api && container.current) {
        // A re-run (strict mode, language flip) must not stack two widgets.
        if (widgetId.current !== null) {
          api.destroy?.(widgetId.current);
          container.current.replaceChildren();
        }
        widgetId.current = api.render(container.current, {
          sitekey,
          hl: locale,
        });
        rendered = true;
        // A stale token would fail the next submit; get a fresh challenge.
        api.subscribe?.(widgetId.current, "token-expired", () => {
          api.reset?.(widgetId.current ?? undefined);
        });
        return;
      }

      if (attempts++ < 40) window.setTimeout(tryRender, 250);
    };

    tryRender();
    return () => {
      cancelled = true;
      const api = (
        window as unknown as { smartCaptcha?: SmartCaptchaApi }
      ).smartCaptcha;
      if (widgetId.current !== null) {
        api?.destroy?.(widgetId.current);
        widgetId.current = null;
      }
    };
  }, [sitekey, locale]);

  useEffect(() => {
    if (resetSignal === 0) return;

    const api = (window as unknown as { smartCaptcha?: SmartCaptchaApi })
      .smartCaptcha;
    if (api?.reset && widgetId.current !== null) {
      api.reset(widgetId.current);
    }
  }, [resetSignal]);

  if (!sitekey) return null;

  return (
    <div className="mt-4">
      <Script
        src="https://smartcaptcha.yandexcloud.net/captcha.js"
        strategy="afterInteractive"
      />
      <div ref={container} />
    </div>
  );
}
