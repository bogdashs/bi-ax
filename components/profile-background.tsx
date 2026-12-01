"use client";

import { useEffect, useRef, useState } from "react";
import { BackgroundFx } from "@/components/background-fx";
import { ProfileAura } from "@/components/profile-aura";
import { useMediaSrc } from "@/components/use-media-src";
import type { BiaProfile } from "@/lib/profile";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function ProfileBackground({ profile }: { profile: BiaProfile }) {
  const src = useMediaSrc(profile.background);
  const [failed, setFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  // The editor renders this behind the live preview, which on a phone sits
  // below the whole form. A looping upload must not decode while nobody is
  // looking at it.
  const onScreen = useRef(true);

  const dim = clamp(profile.bgDim ?? 45, 0, 90) / 100;
  const blur = clamp(profile.bgBlur ?? 0, 0, 24);
  const saturation = clamp(profile.bgSaturation ?? 100, 40, 160);
  const speed = clamp(profile.bgSpeed ?? 1, 0.25, 2);
  const chroma = 0.4 + clamp(profile.colorIntensity ?? 70, 0, 100) / 100 * 0.85;

  useEffect(() => {
    setFailed(false);
  }, [src]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        onScreen.current = visible;

        const video = videoRef.current;
        if (!video) return;
        if (visible && !profile.bgPaused) {
          void video.play().catch(() => {
            /* autoplay may be blocked; the frame still shows */
          });
        } else {
          video.pause();
        }
      },
      { rootMargin: "200px 0px 200px 0px" },
    );

    observer.observe(host);
    return () => observer.disconnect();
  }, [profile.bgPaused, src]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = speed;
    if (profile.bgPaused || !onScreen.current) {
      video.pause();
    } else {
      video.play().catch(() => {
        /* autoplay may be blocked; the frame still shows */
      });
    }
  }, [speed, profile.bgPaused, src]);

  const showMedia = Boolean(src) && !failed;

  return (
    <div ref={hostRef} className="absolute inset-0 overflow-hidden">
      {showMedia ? (
        <>
          {profile.mediaType === "video" ? (
            <video
              ref={videoRef}
              className="absolute inset-0 h-full w-full object-cover"
              src={src!}
              autoPlay
              muted
              loop
              playsInline
              onError={() => setFailed(true)}
              style={{
                filter: `blur(${blur}px) saturate(${saturation}%)`,
                transform: `scale(${(1 + blur / 120).toFixed(3)})`,
              }}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="absolute inset-0 h-full w-full object-cover"
              src={src!}
              alt=""
              onError={() => setFailed(true)}
              style={{
                filter: `blur(${blur}px) saturate(${saturation}%)`,
                transform: `scale(${(1 + blur / 120).toFixed(3)})`,
              }}
            />
          )}

          {/* palette still tints uploaded media, so color switches always do something */}
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(150deg, oklch(0.62 ${(0.18 * chroma).toFixed(3)} ${profile.hueA} / 0.4) 0%, transparent 55%, oklch(0.55 ${(0.16 * chroma).toFixed(3)} ${profile.hueB} / 0.35) 100%)`,
            }}
          />
        </>
      ) : (
        <ProfileAura
          hueA={profile.hueA}
          hueB={profile.hueB}
          intensity={profile.colorIntensity}
          motion={profile.gradientMotion}
        />
      )}

      {dim > 0 && (
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, rgba(8,14,26,${(dim * 0.5).toFixed(3)}) 0%, rgba(8,14,26,${(dim * 0.85).toFixed(3)}) 55%, rgba(8,14,26,${Math.min(1, dim + 0.4).toFixed(3)}) 100%)`,
          }}
        />
      )}

      {profile.vignette && (
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(120% 100% at 50% 45%, transparent 42%, rgba(2,6,14,0.6) 100%)",
          }}
        />
      )}

      <BackgroundFx
        effect={profile.bgEffect}
        intensity={profile.fxIntensity}
      />
    </div>
  );
}
