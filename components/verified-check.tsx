"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check } from "lucide-react";

type Tip = { x: number; top: number; below: boolean };

/**
 * Blue check next to the profile name. It renders only when the profile holds
 * an admin-issued team tag or a special badge and the owner left the
 * (default-on) toggle on.
 *
 * The hover text is a portaled tooltip, not a `title` attribute: the card is
 * `overflow-hidden` and can be near the viewport edge, so a child bubble would
 * be clipped, and the native title bubble is slow and looks foreign.
 */
export function VerifiedCheck({
  size = 16,
  label,
}: {
  size?: number;
  label: string;
}) {
  const id = useId();
  const mark = useRef<HTMLSpanElement>(null);
  const [tip, setTip] = useState<Tip | null>(null);

  function show() {
    const node = mark.current;
    if (!node) return;

    const rect = node.getBoundingClientRect();
    const half = 115; // half of the tooltip's max width, keeps it on screen
    const x = Math.min(
      Math.max(rect.left + rect.width / 2, half + 12),
      window.innerWidth - half - 12,
    );
    const below = rect.top < 52;

    setTip({
      x,
      top: below ? rect.bottom + 7 : rect.top - 7,
      below,
    });
  }

  function hide() {
    setTip(null);
  }

  useEffect(() => {
    if (!tip) return;
    window.addEventListener("scroll", hide, { passive: true });
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", hide);
      window.removeEventListener("resize", hide);
    };
  }, [tip]);

  return (
    <>
      <span
        ref={mark}
        role="img"
        tabIndex={0}
        aria-label={label}
        aria-describedby={tip ? id : undefined}
        onPointerEnter={show}
        onPointerLeave={hide}
        onFocus={show}
        onBlur={hide}
        className="inline-grid shrink-0 place-items-center rounded-full outline-none"
        style={{ width: size, height: size }}
      >
        <span
          aria-hidden="true"
          className="grid size-full place-items-center rounded-full bg-[#1d9bf0] text-white"
        >
          <Check
            strokeWidth={3.6}
            style={{
              width: Math.round(size * 0.62),
              height: Math.round(size * 0.62),
            }}
          />
        </span>
      </span>

      {tip &&
        createPortal(
          <span
            id={id}
            role="tooltip"
            style={{
              left: tip.x,
              top: tip.top,
              transform: tip.below
                ? "translate(-50%, 0)"
                : "translate(-50%, -100%)",
            }}
            className="pointer-events-none fixed z-[100] w-max max-w-[230px] rounded-[9px] border border-line bg-[#0b1424]/95 px-2.5 py-1.5 text-center font-mono text-[10.5px] leading-snug tracking-[0.02em] text-ink/90 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.9)]"
          >
            {label}
            <span
              aria-hidden="true"
              className={`absolute left-1/2 size-2 -translate-x-1/2 rotate-45 border-line bg-[#0b1424] ${
                tip.below
                  ? "bottom-full translate-y-1/2 border-l border-t"
                  : "top-full -translate-y-1/2 border-b border-r"
              }`}
            />
          </span>,
          document.body,
        )}
    </>
  );
}
