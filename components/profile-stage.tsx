"use client";

import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { useState } from "react";
import { Flag } from "lucide-react";
import { ClickFxLayer } from "@/components/click-fx";
import { CopyLink } from "@/components/copy-link";
import { CursorFx } from "@/components/cursor-fx";
import { CursorDot, CursorTrailLayer } from "@/components/cursor-trail";
import { PageMeta } from "@/components/page-meta";
import { useTr } from "@/components/locale-provider";
import { ProfileBackground } from "@/components/profile-background";
import { ProfileCard } from "@/components/profile-card";
import { ProfileIntro } from "@/components/profile-intro";
import { StickerLayer } from "@/components/stickers";
import { PlayerDock } from "@/components/player-dock";
import { PlayerGate } from "@/components/player-gate";
import { PlayerGateContext } from "@/components/player-gate-context";
import { LEGAL } from "@/lib/legal";
import {
  CARD_WIDTH_MAX,
  CARD_WIDTH_MIN,
  addressText,
  isBrandingHidden,
  isSpreadLayout,
  type BiaProfile,
  type EnterEffect,
  type PlayerCorner,
} from "@/lib/profile";

const ENTER_CLASS: Record<EnterEffect, string> = {
  none: "",
  fade: "enter-fade",
  slide: "enter-slide",
  scale: "enter-scale",
  blur: "enter-blur",
};

const CORNER_CLASS: Record<
  Exclude<PlayerCorner, "none" | "free">,
  string
> = {
  "top-left": "left-4 top-16 sm:left-6 sm:top-20",
  "top-right": "right-4 top-16 sm:right-6 sm:top-20",
  "bottom-left": "bottom-4 left-4 sm:bottom-6 sm:left-6",
  "bottom-right": "right-4 bottom-4 sm:right-6 sm:bottom-6",
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function ProfileStage({
  profile,
  reportable = false,
}: {
  profile: BiaProfile;
  /** Public pages of real accounts can be reported; demos and previews can't. */
  reportable?: boolean;
}) {
  const t = useTr();
  const [entered, setEntered] = useState(false);
  const cardWidth = clamp(
    profile.cardWidth ?? 600,
    CARD_WIDTH_MIN,
    CARD_WIDTH_MAX,
  );
  // The spread layouts are built from panels across the page, so they keep the
  // room to lay them out side by side even when the card width is small.
  const layoutWidth = isSpreadLayout(profile.layout)
    ? Math.max(cardWidth, 1000)
    : cardWidth;
  const enterDuration = clamp(profile.enterDuration ?? 700, 120, 2000);
  const enterClass = ENTER_CLASS[profile.enterEffect] ?? "";
  const needsGate = Boolean(
    profile.playerAutoplay && profile.showPlayer && profile.trackUrl,
  );
  const gated = needsGate && !entered;
  const corner =
    profile.playerCorner && profile.playerCorner !== "none"
      ? (profile.playerCorner as Exclude<PlayerCorner, "none">)
      : null;
  const floatPlayer = Boolean(
    corner && profile.showPlayer && !profile.playerHidden,
  );

  return (
    <PlayerGateContext.Provider value={gated}>
      <main
        className={`relative min-h-dvh overflow-hidden ${
          profile.cursorDot ? "cursor-hidden" : ""
        }`}
      >
        <PageMeta title={profile.pageTitle} emoji={profile.faviconEmoji} />
        <ProfileBackground profile={profile} />
        <StickerLayer stickers={profile.stickers ?? []} />

        <CursorFx
          mode={profile.cursor}
          hue={profile.cursorHue >= 0 ? profile.cursorHue : profile.hueA}
          opacity={profile.cursorOpacity}
          scale={profile.cursorSize}
          blur={profile.cursorBlur}
          reactive={profile.audioReact}
          reactStrength={profile.audioReactStrength}
        />
        <CursorTrailLayer
          mode={profile.cursorTrail}
          hue={
            profile.cursorTrailHue >= 0
              ? profile.cursorTrailHue
              : profile.hueA
          }
          size={profile.cursorTrailSize}
        />
        {profile.cursorDot && (
          <CursorDot
            hue={profile.cursorHue >= 0 ? profile.cursorHue : profile.hueA}
          />
        )}
        <ClickFxLayer mode={profile.clickFx} hueA={profile.hueA} />

        <div
          className="relative mx-auto flex min-h-dvh w-full flex-col px-5 py-5 sm:px-8 sm:py-7"
          // The frame only grows for a card that needs the room; every page at
          // the default width keeps the familiar 1100px column.
          style={{ maxWidth: Math.max(1100, layoutWidth + 64) }}
        >
          <header className="flex items-center justify-between">
            <Link
              href="/"
              className="font-display text-[18px] font-semibold tracking-[-0.02em] text-ink/90"
            >
              <BrandMark />
            </Link>
            <div className="flex items-center gap-1">
              {reportable && (
                <Link
                  href={`/report/${profile.handle}`}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] text-faint transition-colors duration-200 hover:bg-white/5 hover:text-ink"
                  title={t("report this page")}
                >
                  <Flag className="size-3.5" strokeWidth={2} />
                  {t("report")}
                </Link>
              )}
              <CopyLink
                handle={profile.handle}
                label={addressText(
                  profile,
                  // A custom label wins; otherwise the first chosen address,
                  // and the primary one when the owner picked none.
                  profile.headerNick?.trim() ||
                    (Array.isArray(profile.cardHandles) &&
                    profile.cardHandles[0]
                      ? profile.cardHandles[0]
                      : profile.handle),
                )}
              />
            </div>
          </header>

          <div className="flex flex-1 flex-col items-center justify-center gap-5 py-10">
            <div
              key={`${profile.enterEffect}-${enterDuration}`}
              className={`w-full ${enterClass}`}
              style={{
                maxWidth: layoutWidth,
                animationDuration: `${enterDuration}ms`,
              }}
            >
              <ProfileCard profile={profile} />
            </div>

            {!isBrandingHidden(profile) && (
              <Link
                href="/"
                className="group inline-flex items-center gap-2 text-[11.5px] text-faint transition-colors duration-200 hover:text-ink"
              >
                <span className="size-1.5 rounded-full bg-accent/70 transition-transform duration-200 group-hover:scale-125" />
                {t("made with r1x.lol")}
              </Link>
            )}
          </div>

          {/* The age mark and the report route stay at the page edge. The terms
              apply to signed-in owners (accepted at registration) and the
              privacy policy lives on the operator's own pages, so neither has
              to compete with somebody's card. */}
          <footer className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-faint/70 sm:justify-between">
            <span
              className="rounded border border-line px-1.5 py-0.5 font-mono text-[9px]"
              title="возрастная маркировка по 436-ФЗ"
            >
              {LEGAL.contentRating}
            </span>
            <nav className="flex items-center gap-3">
              <Link
                href="/abuse"
                className="transition-colors duration-200 hover:text-ink"
              >
                {t("abuse")}
              </Link>
            </nav>
          </footer>
        </div>

        {floatPlayer && corner && (
          <div
            className={`fixed z-40 w-[min(340px,calc(100vw-2rem))] ${
              corner === "free" ? "" : CORNER_CLASS[corner]
            }`}
            style={
              corner === "free"
                ? {
                    left: `clamp(10.5rem, ${clamp(profile.playerX ?? 82, 5, 95)}%, calc(100% - 10.5rem))`,
                    top: `clamp(3rem, ${clamp(profile.playerY ?? 84, 5, 95)}%, calc(100% - 5rem))`,
                    transform: "translate(-50%, -50%)",
                  }
                : undefined
            }
          >
            <PlayerDock profile={profile} />
          </div>
        )}

        {profile.intro && !gated && <ProfileIntro profile={profile} />}

        {gated && (
          <PlayerGate profile={profile} onEnter={() => setEntered(true)} />
        )}
      </main>
    </PlayerGateContext.Provider>
  );
}
