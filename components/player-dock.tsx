"use client";

import { Player } from "@/components/player";
import type { BiaProfile } from "@/lib/profile";

/** Floating player shell used when the owner pins the player to a corner. */
export function PlayerDock({
  profile,
  className = "",
}: {
  profile: BiaProfile;
  className?: string;
}) {
  // Hidden chrome: the card mounts the audio element on its own, so an empty
  // glass shell here would be a stray box on the page.
  if (profile.playerHidden) return null;

  return (
    <div
      className={`glass rounded-[20px] p-3 shadow-[0_18px_45px_-18px_rgba(0,0,0,0.7)] ${className}`}
    >
      <Player
        profile={profile}
        title={profile.trackTitle}
        src={profile.trackUrl}
        hueA={profile.hueA}
        hueB={profile.hueB}
      />
    </div>
  );
}
