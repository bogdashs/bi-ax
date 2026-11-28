"use client";

import { useMemo, useState } from "react";
import { ProfileCard } from "@/components/profile-card";
import { useTr } from "@/components/locale-provider";
import { DEMOS } from "@/lib/demos";
import { toBiaProfile, TRACK_PRESET } from "@/lib/profile";

export function HeroShowcase({
  demoViews = {},
}: {
  demoViews?: Record<string, number>;
}) {
  const t = useTr();
  const [index, setIndex] = useState(0);
  const demo = DEMOS[index] ?? DEMOS[0];
  const profile = useMemo(
    () => ({
      ...toBiaProfile(demo),
      trackUrl: TRACK_PRESET,
      trackTitle: t("night drive — demo loop"),
      views: demoViews[demo.slug] ?? 0,
    }),
    [demo, demoViews, t],
  );

  return (
    <div className="relative mx-auto w-full max-w-[430px]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-10 -z-10 rounded-full bg-accent/20 blur-[90px]"
      />

      <div key={demo.slug} className="enter-blur">
        <ProfileCard profile={profile} />
      </div>

      <div className="relative z-20 mt-5 flex flex-wrap justify-center gap-1.5">
        {DEMOS.map((item, itemIndex) => {
          const active = itemIndex === index;
          return (
            <button
              key={item.slug}
              type="button"
              onClick={() => setIndex(itemIndex)}
              aria-pressed={active}
              className={`rounded-full border px-2.5 py-1 font-mono text-[11px] transition-colors duration-200 ${
                active
                  ? "border-ink/25 bg-ink/10 text-ink"
                  : "border-transparent text-faint hover:border-line hover:text-muted"
              }`}
            >
              @{item.slug}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-center gap-2 text-[11.5px] text-faint">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent/60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-accent" />
        </span>
        {t("live demo · click a handle to switch")}
      </div>
    </div>
  );
}
