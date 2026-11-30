import { Eye, Link2, MousePointer2, Play, Sparkles } from "lucide-react";
import { LinkIcon } from "@/components/link-icon";
import { tr, type Locale } from "@/lib/i18n";

const BARS = [
  0.35, 0.62, 0.48, 0.82, 0.55, 0.3, 0.7, 0.44, 0.9, 0.4, 0.6, 0.28, 0.76,
  0.52, 0.88, 0.42, 0.64, 0.34, 0.8, 0.56, 0.38, 0.72, 0.46, 0.84, 0.32,
];

const LINK_ICONS = [
  "tiktok",
  "youtube",
  "telegram",
  "discord",
  "spotify",
  "twitch",
  "x",
] as const;

export function LandingBento({ locale = "en" }: { locale?: Locale }) {
  const t = (text: string) => tr(locale, text);
  return (
    <div className="mt-8 grid gap-3.5 md:grid-cols-6">
      {/* media */}
      <article className="group relative min-h-[330px] overflow-hidden rounded-[30px] border border-line bg-[#08101c] md:col-span-3 md:row-span-2">
        <video
          className="absolute inset-0 size-full object-cover opacity-55 transition-transform duration-[1400ms] ease-out group-hover:scale-105"
          src="/media/bg-night.mp4"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          tabIndex={-1}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#060c16] via-[#060c16]/45 to-transparent"
        />
        <div className="relative flex h-full flex-col p-6 md:p-7">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/25 px-2.5 py-1 font-mono text-[10px] text-ink/80 backdrop-blur-md">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent/60" />
                <span className="relative inline-flex size-1.5 rounded-full bg-accent" />
              </span>
              {t("looping · muted")}
            </span>
            <span className="rounded-full border border-white/10 bg-black/25 px-2.5 py-1 font-mono text-[10px] text-ink/60 backdrop-blur-md">
              r1x.lol/you
            </span>
          </div>

          <div className="mt-auto pt-16">
            <span className="w-fit rounded-full border border-white/15 bg-black/25 px-2.5 py-1 font-mono text-[10px] text-ink/80 backdrop-blur-md">
              mp4 · webm · jpg
            </span>
            <h3 className="mt-4 font-display text-[clamp(1.5rem,2.6vw,2.1rem)] font-semibold leading-[0.98] tracking-[-0.03em]">
              {t("a whole screen,")}
              <br />
              {t("not a thumbnail.")}
            </h3>
            <p className="mt-2 max-w-[34ch] text-[13px] leading-relaxed text-ink/70">
              {t(
                "drop a clip or a still. it fills the page, loops on mute and never asks you to crop it into a square.",
              )}
            </p>
            <div className="mt-4 flex gap-3 text-[11px] text-faint">
              <span>{t("50 MB video")}</span>
              <span className="text-line-strong">/</span>
              <span>{t("15 MB photo")}</span>
            </div>
          </div>
        </div>
      </article>

      {/* music */}
      <article className="group relative overflow-hidden rounded-[30px] border border-line bg-white/3 p-6 md:col-span-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-[24px] font-semibold leading-tight tracking-[-0.02em]">
              {t("your track, on repeat")}
            </h3>
            <p className="mt-1.5 max-w-[32ch] text-[13px] leading-relaxed text-ink/70">
              {t(
                "upload audio up to 25 MB. real waveform, volume, loop and a play button that matches your palette.",
              )}
            </p>
          </div>
          <span className="grid size-10 shrink-0 place-items-center rounded-full border border-accent/35 bg-accent/10 text-accent">
            <Play className="size-4 fill-current" strokeWidth={0} />
          </span>
        </div>

        <div className="mt-5 flex h-14 items-end gap-[3px]">
          {BARS.map((height, index) => (
            <span
              key={index}
              className="lab-bar flex-1 rounded-full bg-gradient-to-t from-accent/35 to-accent"
              style={{
                height: `${Math.round(height * 100)}%`,
                animationDelay: `${(index % 7) * 90}ms`,
                animationDuration: `${850 + (index % 4) * 160}ms`,
                opacity: 0.55 + (index % 5) * 0.09,
              }}
            />
          ))}
        </div>
      </article>

      <article className="group relative overflow-hidden rounded-[30px] border border-line bg-white/3 p-5 md:col-span-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-[20px] font-semibold tracking-[-0.02em]">
              {t("50+ icons")}
            </h3>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              {t("socials, games, music and dev.")}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-ink/4 px-2 py-1 font-mono text-[9.5px] text-faint">
            <Link2 className="size-2.5" strokeWidth={2} /> {t("hover previews")}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {LINK_ICONS.map((icon, index) => (
            <span
              key={icon}
              className="grid size-9 place-items-center rounded-[10px] border border-line bg-ink/5 text-ink/75 transition-[transform,color,border-color] duration-300 hover:-translate-y-0.5 hover:border-accent/35 hover:text-accent"
              style={{ transitionDelay: `${index * 12}ms` }}
            >
              <LinkIcon name={icon} className="size-3.5" />
            </span>
          ))}
          <span className="grid h-9 place-items-center rounded-[10px] border border-dashed border-line px-2.5 font-mono text-[10px] text-faint">
            +42
          </span>
        </div>
      </article>

      {/* type */}
      <article className="group relative overflow-hidden rounded-[30px] border border-line bg-white/3 p-5 md:col-span-3">
        <h3 className="font-display text-[20px] font-semibold tracking-[-0.02em]">
          {t("type that fits")}
        </h3>
        <div className="mt-3 space-y-1">
          <p className="font-display text-[22px] leading-none tracking-[-0.02em] text-ink">
            fredoka
          </p>
          <p className="font-sans text-[16px] leading-none text-ink/70">
            nunito
          </p>
          <p className="font-mono text-[13px] leading-none text-faint">
            jetbrains
          </p>
        </div>
        <p className="mt-4 text-[11.5px] leading-relaxed text-faint">
          {t("or upload your own woff2.")}
        </p>
      </article>

      {/* effects */}
      <article className="group relative overflow-hidden rounded-[30px] border border-line bg-white/3 p-5 md:col-span-3">
        <h3 className="font-display text-[20px] font-semibold tracking-[-0.02em]">
          {t("live effects")}
        </h3>
        <div className="relative mt-3 grid h-[74px] place-items-center rounded-[14px] border border-line bg-[#0a111d]">
          <div className="relative size-11 rounded-[12px] bg-ink/5">
            <span
              className="card-border pointer-events-none absolute inset-0"
              aria-hidden="true"
              style={{
                borderRadius: "inherit",
                ["--card-border-width" as string]: "2px",
                ["--card-border-speed" as string]: "5s",
                ["--card-border-a" as string]: "oklch(0.9 0.13 180)",
                ["--card-border-b" as string]: "oklch(0.76 0.18 250)",
              }}
            />
          </div>
          <MousePointer2
            className="absolute bottom-2.5 right-3 size-3.5 text-accent/70"
            strokeWidth={2}
          />
        </div>
        <p className="mt-3 flex flex-wrap gap-1.5">
          {["border", "trail", "magnet", "click fx"].map((item) => (
            <span
              key={item}
              className="rounded-full border border-line bg-ink/4 px-2 py-0.5 font-mono text-[9.5px] text-muted"
            >
              {item}
            </span>
          ))}
        </p>
      </article>
    </div>
  );
}

export function LandingProof({ locale = "en" }: { locale?: Locale }) {
  const t = (text: string) => tr(locale, text);
  return (
    <div className="grid gap-3.5 sm:grid-cols-3">
      {[
        {
          icon: Eye,
          title: t("views that count"),
          text: t(
            "a quiet counter in the corner, or hide it completely.",
          ),
        },
        {
          icon: Sparkles,
          title: t("badges you earn"),
          text: t(
            "tuned, connected, stylist — pinned to the card, not bought.",
          ),
        },
        {
          icon: Link2,
          title: t("one clean address"),
          text: t("r1x.lol/you fits in a bio and sounds good out loud."),
        },
      ].map((item) => (
        <div
          key={item.title}
          className="glass-soft rounded-[22px] px-5 py-5 transition-colors duration-300 hover:border-line-strong"
        >
          <item.icon className="size-4 text-accent/80" strokeWidth={1.9} />
          <p className="mt-3 text-[14px] font-semibold text-ink">{item.title}</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-faint">
            {item.text}
          </p>
        </div>
      ))}
    </div>
  );
}
