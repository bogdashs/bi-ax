"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BadgeIcon } from "@/components/badge-icon";
import { useTr } from "@/components/locale-provider";
import {
  displayBadges,
  type BadgeDef,
  type BadgeTier,
} from "@/lib/badges";
import type { BiaProfile } from "@/lib/profile";

const TIER_CLASS: Record<BadgeTier, string> = {
  common: "border-line bg-ink/5 text-ink/65",
  rare: "border-cyan/35 bg-cyan/10 text-cyan",
  epic: "border-accent/40 bg-accent/10 text-accent",
  legendary: "border-amber-300/40 bg-amber-300/10 text-amber-200",
  special: "border-violet-300/40 bg-violet-300/10 text-violet-200",
};

const TIER_GLOW: Record<BadgeTier, string> = {
  common: "hover:shadow-[0_0_16px_-6px_oklch(1_0_0/0.35)]",
  rare: "hover:shadow-[0_0_18px_-6px_oklch(0.82_0.14_200/0.6)]",
  epic: "hover:shadow-[0_0_18px_-6px_oklch(0.72_0.17_250/0.65)]",
  legendary: "hover:shadow-[0_0_18px_-6px_oklch(0.86_0.15_85/0.65)]",
  special: "hover:shadow-[0_0_18px_-6px_oklch(0.8_0.14_300/0.65)]",
};

const TIER_TEXT: Record<BadgeTier, string> = {
  common: "common",
  rare: "rare",
  epic: "epic",
  legendary: "legendary",
  special: "special",
};

type Tip = {
  badge: BadgeDef;
  x: number;
  top: number;
  below: boolean;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Earned badges on the card. Hovering (or focusing) a chip lifts it slightly
 * and opens a small card explaining what the badge is for — the `title`
 * attribute this used to carry was invisible on phones and too slow on
 * desktop. The bubble is portaled to `document.body` because the card is
 * `overflow-hidden` and tilts with a transform, which would clip a child.
 */
export function BadgeRow({
  profile,
  limit = 4,
  className = "",
}: {
  profile: BiaProfile;
  limit?: number;
  className?: string;
}) {
  const t = useTr();
  const tipId = useId();
  const [mounted, setMounted] = useState(false);
  const [tip, setTip] = useState<Tip | null>(null);
  const hideTimer = useRef<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!tip) return;
    const hide = () => setTip(null);
    window.addEventListener("scroll", hide, { passive: true });
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", hide);
      window.removeEventListener("resize", hide);
    };
  }, [tip]);

  useEffect(
    () => () => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    },
    [],
  );

  if (!profile.showBadges) return null;

  const badges = displayBadges(profile).slice(0, limit);
  if (badges.length === 0) return null;

  const labels = profile.badgeLabels !== false;

  function show(node: HTMLElement, badge: BadgeDef) {
    if (hideTimer.current) {
      window.clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
    const rect = node.getBoundingClientRect();
    const half = 118;
    setTip({
      badge,
      x: clamp(rect.left + rect.width / 2, half + 10, window.innerWidth - half - 10),
      top: rect.top < 96 ? rect.bottom + 9 : rect.top - 9,
      below: rect.top < 96,
    });
  }

  function scheduleHide() {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setTip(null), 80);
  }

  return (
    <div
      aria-label="Achievements"
      className={`flex flex-wrap items-center gap-1.5 ${className}`}
    >
      {badges.map((badge) => (
        <span
          key={badge.id}
          tabIndex={0}
          role="img"
          aria-label={`${badge.label} — ${t(badge.description)}`}
          aria-describedby={tip?.badge.id === badge.id ? tipId : undefined}
          onPointerEnter={(event) => show(event.currentTarget, badge)}
          onPointerLeave={scheduleHide}
          onFocus={(event) => show(event.currentTarget, badge)}
          onBlur={scheduleHide}
          className={`group inline-flex cursor-help items-center rounded-full border text-[10px] font-medium leading-none outline-none transition-[transform,box-shadow,background-color,border-color] duration-200 will-change-transform hover:-translate-y-0.5 hover:scale-[1.06] focus-visible:border-ink/40 focus-visible:-translate-y-0.5 ${
            TIER_CLASS[badge.tier]
          } ${TIER_GLOW[badge.tier]} ${labels ? "gap-1 px-2 py-1" : "p-1.5"}`}
        >
          <BadgeIcon
            name={badge.icon}
            className="size-3 transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110"
          />
          {labels && badge.label}
        </span>
      ))}

      {mounted &&
        tip &&
        createPortal(
          <div
            id={tipId}
            role="tooltip"
            className="pointer-events-none fixed z-[90] w-max max-w-[240px]"
            style={{
              left: tip.x,
              top: tip.top,
              transform: `translate(-50%, ${tip.below ? "0" : "-100%"})`,
            }}
          >
            <div className="rounded-[14px] border border-white/15 bg-[#0b1220]/95 px-3 py-2 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl">
              <div className="flex items-center gap-1.5">
                <BadgeIcon
                  name={tip.badge.icon}
                  className="size-3.5 shrink-0 text-ink/80"
                />
                <span className="text-[12px] font-semibold text-ink">
                  {tip.badge.label}
                </span>
                <span
                  className={`ml-auto rounded-full border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] ${TIER_CLASS[tip.badge.tier]}`}
                >
                  {t(TIER_TEXT[tip.badge.tier])}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-ink/70">
                {t(tip.badge.description)}
              </p>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
