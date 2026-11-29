"use client";

import { useEffect, useRef, useState } from "react";

const LENGTH = 6;

/**
 * Six one-digit boxes behave like one field: typing advances, backspace goes
 * back, arrows move, a pasted code fills everything at once. The joined value
 * is submitted through a hidden input, so the server action keeps the same
 * `code` field it always had.
 *
 * The only motion is a short pop on a filled box and a shake when the server
 * rejects the code; the global `prefers-reduced-motion` rule in globals.css
 * turns both off for visitors who ask for that.
 */
export function CodeInput({
  id,
  name,
  error,
  ariaLabel,
}: {
  id: string;
  name: string;
  error?: string;
  ariaLabel: string;
}) {
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const [digits, setDigits] = useState<string[]>(() =>
    Array.from({ length: LENGTH }, () => ""),
  );
  const [focused, setFocused] = useState<number | null>(null);
  const [shaking, setShaking] = useState(false);
  const lastError = useRef("");

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (!error) {
      lastError.current = "";
      return;
    }
    if (error === lastError.current) return;

    lastError.current = error;
    setShaking(true);
    const timer = window.setTimeout(() => setShaking(false), 480);
    return () => window.clearTimeout(timer);
  }, [error]);

  const code = digits.join("");

  function focusAt(index: number) {
    const target = inputs.current[Math.max(0, Math.min(LENGTH - 1, index))];
    target?.focus();
    target?.select();
  }

  function write(start: number, text: string) {
    const chars = text
      .replace(/\D/g, "")
      .slice(0, LENGTH - start)
      .split("");
    if (!chars.length) return;

    setDigits((prev) => {
      const next = [...prev];
      chars.forEach((char, offset) => {
        next[start + offset] = char;
      });
      return next;
    });
    focusAt(Math.min(start + chars.length, LENGTH - 1));
  }

  return (
    <div>
      <input type="hidden" name={name} value={code} />

      <div
        role="group"
        aria-label={ariaLabel}
        className={`flex items-center gap-2 ${shaking ? "code-shake" : ""}`}
      >
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(node) => {
              inputs.current[index] = node;
            }}
            id={index === 0 ? id : `${id}-${index + 1}`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            maxLength={1}
            value={digit}
            aria-label={`${ariaLabel}: ${index + 1}`}
            aria-invalid={error ? true : undefined}
            spellCheck={false}
            onChange={(event) => {
              const raw = event.target.value;
              if (!raw) {
                setDigits((prev) => {
                  const next = [...prev];
                  next[index] = "";
                  return next;
                });
                return;
              }
              if (/^\d$/.test(raw)) {
                setDigits((prev) => {
                  const next = [...prev];
                  next[index] = raw;
                  return next;
                });
                focusAt(index + 1);
                return;
              }
              write(index, raw);
            }}
            onKeyDown={(event) => {
              if (event.key === "Backspace") {
                event.preventDefault();
                if (digits[index]) {
                  setDigits((prev) => {
                    const next = [...prev];
                    next[index] = "";
                    return next;
                  });
                } else if (index > 0) {
                  setDigits((prev) => {
                    const next = [...prev];
                    next[index - 1] = "";
                    return next;
                  });
                  focusAt(index - 1);
                }
                return;
              }
              if (event.key === "ArrowLeft") {
                event.preventDefault();
                focusAt(index - 1);
              } else if (event.key === "ArrowRight") {
                event.preventDefault();
                focusAt(index + 1);
              } else if (event.key === "Home") {
                event.preventDefault();
                focusAt(0);
              } else if (event.key === "End") {
                event.preventDefault();
                focusAt(LENGTH - 1);
              }
            }}
            onFocus={(event) => {
              setFocused(index);
              event.currentTarget.select();
            }}
            onBlur={() => {
              setFocused((current) => (current === index ? null : current));
            }}
            onPaste={(event) => {
              const text = event.clipboardData.getData("text");
              if (!/\d/.test(text)) return;
              event.preventDefault();
              write(index, text);
            }}
            className={[
              "size-11 rounded-[14px] border bg-white/5 text-center font-mono text-[20px] font-semibold text-ink caret-accent outline-none transition-[transform,border-color,background-color,box-shadow] duration-200 selection:bg-accent/30 sm:size-12",
              digit
                ? "code-pop border-accent/45 bg-accent/10"
                : "border-line",
              focused === index
                ? "-translate-y-0.5 border-accent/70 bg-white/10 shadow-[0_10px_28px_-18px_var(--color-accent)]"
                : "",
            ].join(" ")}
          />
        ))}
      </div>
    </div>
  );
}
