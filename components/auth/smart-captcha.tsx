"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";

type SmartCaptchaApi = {
  render: (
    container: HTMLElement,
    options: { sitekey: string; hl?: string },
  ) => number;
};

/**
 * Yandex SmartCaptcha. The widget is mounted only when the form step that
 * contains it is visible: SmartCaptcha does not render inside a `display:none`
 * container. The explicit `render()` call also survives late mounts and cached
 * scripts, where `onLoad` would never fire again.
 */
export function SmartCaptcha() {
  const sitekey = process.env.NEXT_PUBLIC_SMARTCAPTCHA_SITEKEY;
  const container = useRef<HTMLDivElement>(null);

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
        api.render(container.current, { sitekey, hl: "ru" });
        rendered = true;
        return;
      }

      if (attempts++ < 40) window.setTimeout(tryRender, 250);
    };

    tryRender();
    return () => {
      cancelled = true;
    };
  }, [sitekey]);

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
