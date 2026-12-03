"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { useTr } from "@/components/locale-provider";
import { SITE } from "@/lib/site";

export function CopyLink({
  handle,
  label,
}: {
  handle: string;
  /** What the pill shows: the first card address, prefix included. */
  label?: string;
}) {
  const t = useTr();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${SITE.url}/${handle}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={t("Copy page link")}
      className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-2 font-mono text-[11px] text-ink/80 transition-colors duration-200 hover:bg-ink/6 hover:text-white"
    >
      <span className="max-w-[60vw] truncate">
        {copied ? t("copied") : label || `${SITE.host}/${handle}`}
      </span>
      {copied ? (
        <Check className="size-3.5 text-ok" strokeWidth={2.4} />
      ) : (
        <Share2 className="size-3.5" strokeWidth={2} />
      )}
    </button>
  );
}
