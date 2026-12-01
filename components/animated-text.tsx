"use client";

import { useEffect, useRef } from "react";
import type { TextAnim } from "@/lib/profile";

function reducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Entrance animation for a piece of card text.
 *
 * `type` writes into the DOM directly instead of through state: a 300-character
 * bio would otherwise re-render the whole card 300 times. The finished text is
 * also rendered invisibly underneath, so the line boxes never change height and
 * the card does not jump while characters land.
 */
export function AnimatedText({
  text,
  effect,
  speed = 45,
  className = "",
}: {
  text: string;
  effect: TextAnim;
  speed?: number;
  className?: string;
}) {
  const typedRef = useRef<HTMLSpanElement>(null);
  const perChar = Math.min(140, Math.max(20, speed));

  useEffect(() => {
    if (effect !== "type") return;
    const node = typedRef.current;
    if (!node) return;

    if (reducedMotion()) {
      node.textContent = text;
      return;
    }

    let index = 0;
    node.textContent = "";
    const timer = window.setInterval(() => {
      index += 1;
      node.textContent = text.slice(0, index);
      if (index >= text.length) window.clearInterval(timer);
    }, perChar);

    return () => window.clearInterval(timer);
  }, [text, effect, perChar]);

  if (effect === "none" || text.length === 0) return <>{text}</>;

  if (effect === "type") {
    return (
      <span className={`relative inline-block max-w-full align-top ${className}`}>
        <span aria-hidden="true" className="invisible whitespace-pre-wrap">
          {text}
        </span>
        <span
          ref={typedRef}
          aria-hidden="true"
          className="absolute inset-0 whitespace-pre-wrap"
        />
        <span className="sr-only">{text}</span>
      </span>
    );
  }

  const duration = Math.min(1400, Math.max(300, perChar * 9));

  if (effect === "word") {
    const tokens = text.split(/(\s+)/);
    let word = 0;
    return (
      <span className={className}>
        {tokens.map((token, index) => {
          if (!token) return null;
          if (/^\s+$/.test(token)) return token;
          const delay = word * Math.max(30, perChar);
          word += 1;
          return (
            <span
              key={`${token}-${index}`}
              className="text-anim-word"
              style={{
                animationDelay: `${delay}ms`,
                animationDuration: `${duration}ms`,
              }}
            >
              {token}
            </span>
          );
        })}
      </span>
    );
  }

  const effectClass =
    effect === "fade"
      ? "text-anim-fade"
      : effect === "rise"
        ? "text-anim-rise"
        : "text-anim-blur";

  return (
    <span
      className={`${effectClass} ${className}`}
      style={{ animationDuration: `${duration}ms` }}
    >
      {text}
    </span>
  );
}
