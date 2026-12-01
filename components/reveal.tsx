"use client";

import { useEffect, useRef, useState } from "react";

export function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Start visible. Hiding only happens after mount, and only for blocks that
  // are still below the fold — a slow or failed hydration must never leave the
  // page looking empty.
  const [shown, setShown] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    /*
     * Decorative loops (marquee, waveform bars, spinning card borders) are
     * invisible while their section is off-screen, but a CSS animation keeps
     * costing a compositor tick and — for `@property` animations — a style
     * recalc on every frame. A weak phone then sits at ~80% main-thread load
     * doing nothing. Marking the far-away wrapper lets globals.css pause the
     * animations inside it; they resume before the section scrolls back in.
     * The attribute is written straight to the DOM so scrolling never causes
     * a React render.
     */
    const pauser = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        if (visible) delete el.dataset.animPaused;
        else el.dataset.animPaused = "";
      },
      { rootMargin: "300px 0px 300px 0px" },
    );
    pauser.observe(el);

    let reveal: IntersectionObserver | null = null;
    let fallback = 0;

    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const top = el.getBoundingClientRect().top;
      if (top >= window.innerHeight * 0.94) {
        setShown(false);

        reveal = new IntersectionObserver(
          (entries) => {
            if (entries[0]?.isIntersecting) {
              setShown(true);
              reveal?.disconnect();
            }
          },
          { threshold: 0.05, rootMargin: "0px 0px -4% 0px" },
        );
        reveal.observe(el);

        // Safety net: never leave content invisible if the observer misses it.
        fallback = window.setTimeout(() => setShown(true), 1600);
      }
    }

    return () => {
      pauser.disconnect();
      reveal?.disconnect();
      window.clearTimeout(fallback);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={`reveal ${shown ? "is-in" : ""} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}
