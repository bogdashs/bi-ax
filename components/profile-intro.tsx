"use client";

import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatar";
import { useTr } from "@/components/locale-provider";
import { VerifiedCheck } from "@/components/verified-check";
import { hasVerification } from "@/lib/badges";
import { addressText, type BiaProfile } from "@/lib/profile";

/**
 * Short loading curtain shown before the card. Purely decorative: it never
 * blocks the page for long and is skipped for reduced-motion visitors.
 */
export function ProfileIntro({ profile }: { profile: BiaProfile }) {
  const t = useTr();
  const [phase, setPhase] = useState<"in" | "out" | "done">("in");
  const addresses = Array.isArray(profile.cardHandles)
    ? profile.cardHandles.filter(Boolean)
    : [profile.handle];
  const verified = hasVerification(profile) && !profile.hideVerified;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("done");
      return;
    }

    const fade = window.setTimeout(() => setPhase("out"), 1150);
    const end = window.setTimeout(() => setPhase("done"), 1600);

    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(end);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[80] grid place-items-center overflow-hidden bg-[#070d18] transition-opacity duration-500 ${
        phase === "out" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(42% 38% at 50% 42%, oklch(0.4 0.1 ${profile.hueA} / 0.55), transparent 70%)`,
        }}
      />

      <div className="relative flex flex-col items-center px-6 text-center">
        <Avatar
          name={profile.name}
          hueA={profile.hueA}
          hueB={profile.hueB}
          size={64}
          src={profile.avatar}
          shape={profile.avatarShape}
          zoom={profile.avatarZoom}
          focusX={profile.avatarX}
          focusY={profile.avatarY}
          ring={profile.avatarRing}
          ringSpeed={profile.avatarRingSpeed}
          ringHue={profile.avatarRingHue}
          halo={profile.avatarHalo}
          online={profile.avatarOnline}
          reactive={profile.audioReact}
          reactStrength={profile.audioReactStrength}
        />
        <p className="mt-4 flex items-center gap-1.5 font-display text-[24px] font-semibold leading-none tracking-[-0.02em]">
          <span className="max-w-[70vw] truncate">{profile.name}</span>
          {verified && (
            <VerifiedCheck
              size={14}
              label={t("official r1x.lol representative")}
            />
          )}
        </p>
        {addresses.length > 0 && (
          <p className="mt-2 font-mono text-[10.5px] uppercase tracking-[0.24em] text-faint">
            {addresses.map((handle) => addressText(profile, handle)).join(" · ")}
          </p>
        )}

        <span className="mt-6 block h-0.5 w-28 overflow-hidden rounded-full bg-ink/10">
          <span
            className="block h-full rounded-full bg-accent"
            style={{ animation: "intro-bar 1150ms linear forwards" }}
          />
        </span>
      </div>
    </div>
  );
}
