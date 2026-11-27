"use client";

import { useEffect, useRef, useState } from "react";
import { AUDIO_ENTER_EVENT } from "@/lib/audio";
import type { BiaProfile } from "@/lib/profile";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Browsers block audio until the visitor interacts with the page. When
 * autoplay is on we show a full-screen gate; the click both starts the track
 * and reveals the profile, so autoplay works without muted surprises.
 */
export function PlayerGate({
  profile,
  onEnter,
}: {
  profile: BiaProfile;
  onEnter: () => void;
}) {
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<number | null>(null);
  const text = profile.gateText?.trim() || "click to enter...";
  const textSize = clamp(profile.gateTextSize ?? 30, 16, 72);
  const glow = clamp(profile.gateGlow ?? 50, 0, 100) / 100;
  const dim = clamp(profile.gateDim ?? 96, 0, 100) / 100;
  const blur = clamp(profile.gateBlur ?? 0, 0, 24);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  function enter() {
    if (leaving) return;
    window.dispatchEvent(new Event(AUDIO_ENTER_EVENT));
    setLeaving(true);
    timer.current = window.setTimeout(onEnter, 420);
  }

  return (
    <button
      type="button"
      onClick={enter}
      aria-label="Enter the profile and start the music"
      className={`fixed inset-0 z-[90] grid cursor-pointer place-items-center overflow-hidden px-6 text-center transition-opacity duration-500 ${
        leaving ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      style={{
        backgroundColor: `rgba(5,7,11,${dim.toFixed(3)})`,
        backdropFilter: blur > 0 ? `blur(${blur}px)` : undefined,
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(42% 36% at 50% 46%, oklch(0.34 0.08 ${profile.hueA} / ${(0.5 * glow).toFixed(3)}), transparent 70%)`,
        }}
      />

      <span className="relative block max-w-[90vw]">
        <span
          className="block font-sans font-semibold leading-tight tracking-[-0.01em] text-ink"
          style={{ fontSize: textSize }}
        >
          {text}
        </span>
        {profile.gateBar !== false && (
          <span
            aria-hidden="true"
            className="mx-auto mt-7 block h-0.5 w-16 overflow-hidden rounded-full bg-ink/10"
          >
            <span className="block h-full w-1/3 rounded-full bg-accent/80" />
          </span>
        )}
      </span>
    </button>
  );
}
