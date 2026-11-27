"use client";

import { useEffect } from "react";

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Per-profile tab title and emoji favicon. Both are local-only settings, so
 * they are applied on the client right after the saved profile loads.
 */
export function PageMeta({ title, emoji }: { title: string; emoji: string }) {
  const safeTitle = typeof title === "string" ? title : "";
  const safeEmoji = typeof emoji === "string" ? emoji : "";

  useEffect(() => {
    const desired = safeTitle.trim();
    if (!desired) return;

    document.title = desired;

    // Next's metadata manager may re-apply the route title after hydration,
    // so keep the custom one in place until this profile unmounts.
    const apply = () => {
      if (document.title !== desired) document.title = desired;
    };
    const observer = new MutationObserver(apply);
    observer.observe(document.head, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    const timer = window.setTimeout(apply, 400);

    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [safeTitle]);

  useEffect(() => {
    const trimmed = safeEmoji.trim().slice(0, 4);
    if (!trimmed) return;

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text x="50" y="50" dominant-baseline="central" text-anchor="middle" font-size="82" font-family="Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif">${escapeXml(trimmed)}</text></svg>`;
    const href = `data:image/svg+xml,${encodeURIComponent(svg)}`;

    const links = Array.from(
      document.head.querySelectorAll<HTMLLinkElement>("link[rel~='icon']"),
    );
    const previous = links.map((link) => ({ link, href: link.href }));

    const icon = links[0] ?? document.createElement("link");
    if (!links[0]) {
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.href = href;

    return () => {
      if (previous.length === 0) {
        icon.remove();
        return;
      }
      previous.forEach((item) => {
        item.link.href = item.href;
      });
    };
  }, [safeEmoji]);

  return null;
}