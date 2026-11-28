"use client";

import { useRef, useState } from "react";
import {
  ArrowUpRight,
  Eye,
  Link2,
  Pause,
  Play,
  Sparkles,
  Volume2,
} from "lucide-react";
import { Avatar } from "@/components/avatar";
import { LinkIcon } from "@/components/link-icon";
import { useTr } from "@/components/locale-provider";
import { PALETTES } from "@/lib/profile";

const SURFACES = [
  { id: "glass", name: "glass" },
  { id: "solid", name: "solid" },
  { id: "outline", name: "outline" },
  { id: "minimal", name: "minimal" },
] as const;

type Surface = (typeof SURFACES)[number]["id"];

const SURFACE_CLASS: Record<Surface, string> = {
  glass: "border-white/12 bg-white/6 backdrop-blur-2xl",
  solid: "border-white/15 bg-[#0b1220]/92",
  outline: "border-white/30 bg-transparent",
  minimal: "border-transparent bg-[#070d18]/85",
};

const BARS = [
  0.4, 0.72, 0.55, 0.88, 0.62, 0.34, 0.78, 0.5, 0.92, 0.44, 0.66, 0.3, 0.84,
  0.58, 0.95, 0.48, 0.7, 0.38, 0.86, 0.6, 0.42, 0.76, 0.52, 0.9, 0.36, 0.64,
];

const TOGGLES = [
  { id: "border", name: "gradient border" },
  { id: "ring", name: "avatar ring" },
  { id: "halo", name: "soft halo" },
  { id: "tilt", name: "3d tilt" },
] as const;

type ToggleId = (typeof TOGGLES)[number]["id"];

export function LandingPlayground() {
  const t = useTr();
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [surface, setSurface] = useState<Surface>("glass");
  const [flags, setFlags] = useState<Record<ToggleId, boolean>>({
    border: true,
    ring: false,
    halo: true,
    tilt: true,
  });
  const [playing, setPlaying] = useState(true);
  const card = useRef<HTMLDivElement>(null);
  const palette = PALETTES[paletteIndex] ?? PALETTES[0];
  const { hueA, hueB } = palette;

  function toggle(id: ToggleId) {
    setFlags((current) => ({ ...current, [id]: !current[id] }));
    if (id === "tilt" && card.current) card.current.style.transform = "";
  }

  function onMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!flags.tilt || !card.current) return;
    const box = card.current.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    card.current.style.transform = `perspective(900px) rotateX(${(
      -y * 9
    ).toFixed(2)}deg) rotateY(${(x * 11).toFixed(2)}deg)`;
  }

  function resetTilt() {
    if (card.current) card.current.style.transform = "";
  }

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)] lg:gap-16">
      <div className="relative mx-auto w-full max-w-[400px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-8 -z-10 rounded-full blur-[80px] transition-colors duration-500"
          style={{
            background: `radial-gradient(circle, oklch(0.78 0.15 ${hueA} / 0.36), transparent 70%)`,
          }}
        />

        <div
          ref={card}
          onPointerMove={onMove}
          onPointerLeave={resetTilt}
          data-live={flags.tilt}
          className={`card-shell lab-tilt relative overflow-hidden rounded-[30px] border p-5 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.7)] ${SURFACE_CLASS[surface]}`}
          style={{
            ["--lab-a" as string]: `oklch(0.86 0.14 ${hueA})`,
            ["--lab-b" as string]: `oklch(0.74 0.17 ${hueB})`,
          }}
        >
          {flags.border && (
            <div
              className="card-border pointer-events-none absolute inset-0 z-30"
              aria-hidden="true"
              style={{
                borderRadius: "inherit",
                ["--card-border-width" as string]: "2px",
                ["--card-border-speed" as string]: "6s",
                ["--card-border-opacity" as string]: "0.9",
                ["--card-border-a" as string]: `oklch(0.9 0.13 ${hueA})`,
                ["--card-border-b" as string]: `oklch(0.76 0.18 ${hueB})`,
              }}
            />
          )}

          <div className="relative z-10">
            <div className="flex items-start gap-3">
              <Avatar
                name="you"
                hueA={hueA}
                hueB={hueB}
                size={56}
                src="/media/avatars/dog.webp"
                ring={flags.ring ? "dashed" : "none"}
                ringSpeed={8}
                halo={flags.halo}
                online
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-[26px] font-semibold leading-none tracking-[-0.02em]">
                    {t("your name")}
                  </p>
                  <span className="rounded-full border border-line bg-ink/5 px-2 py-0.5 font-mono text-[10px] text-muted">
                    @you
                  </span>
                </div>
                <p className="mt-1.5 text-[12.5px] text-muted">
                  {t("creator · somewhere online")}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {["tuned", "stylist"].map((badge) => (
                    <span
                      key={badge}
                      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] leading-none"
                      style={{
                        borderColor: `oklch(0.86 0.12 ${hueA} / 0.35)`,
                        background: `oklch(0.86 0.12 ${hueA} / 0.1)`,
                        color: `oklch(0.92 0.06 ${hueA})`,
                      }}
                    >
                      <Sparkles className="size-2.5" strokeWidth={2} />
                      {badge}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-[18px] border border-line bg-ink/4 p-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPlaying((current) => !current)}
                  aria-label={t(playing ? "Pause preview" : "Play preview")}
                  className="grid size-9 shrink-0 place-items-center rounded-full text-[#06101c] transition-transform duration-200 hover:scale-105"
                  style={{
                    background: `linear-gradient(135deg, var(--lab-a), var(--lab-b))`,
                  }}
                >
                  {playing ? (
                    <Pause className="size-3.5" fill="currentColor" strokeWidth={0} />
                  ) : (
                    <Play className="size-3.5" fill="currentColor" strokeWidth={0} />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-ink">
                    {t("night drive — demo loop")}
                  </p>
                  <p className="text-[10.5px] text-faint">
                    {t("your own track")}
                  </p>
                </div>
                <Volume2 className="size-4 text-muted" strokeWidth={1.8} />
              </div>

              <div className="mt-3 flex h-7 items-end gap-[3px]">
                {BARS.map((height, index) => (
                  <span
                    key={index}
                    data-paused={!playing}
                    className="lab-bar flex-1 rounded-full"
                    style={{
                      height: `${Math.round(height * 100)}%`,
                      background: `linear-gradient(180deg, var(--lab-a), var(--lab-b))`,
                      animationDelay: `${(index % 9) * 80}ms`,
                      animationDuration: `${900 + (index % 5) * 130}ms`,
                      opacity: 0.55 + (index % 4) * 0.12,
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="mt-3 space-y-2">
              {[
                { icon: "telegram", label: "telegram", href: "t.me" },
                { icon: "tiktok", label: "tiktok", href: "tiktok.com" },
              ].map((link) => (
                <div
                  key={link.label}
                  className="flex items-center gap-3 rounded-[14px] border border-line bg-ink/4 px-3 py-2.5"
                >
                  <span className="grid size-7 place-items-center rounded-full bg-ink/8 text-ink/85">
                    <LinkIcon
                      name={link.icon as "telegram" | "tiktok"}
                      className="size-3.5"
                    />
                  </span>
                  <span className="flex-1 text-[12.5px] font-semibold text-ink">
                    {link.label}
                  </span>
                  <span className="font-mono text-[10px] text-faint">
                    {link.href}
                  </span>
                  <ArrowUpRight className="size-3.5 text-muted" strokeWidth={2} />
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[10.5px] text-faint">
              <span className="inline-flex items-center gap-1.5">
                <Eye className="size-3" strokeWidth={2} /> 1.2K {t("views")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Link2 className="size-3" strokeWidth={2} /> 2 {t("links")}
              </span>
              <span className="font-mono">bi.ax/you</span>
            </div>
          </div>
        </div>
      </div>

      <div>
        <p className="font-mono text-[11.5px] uppercase tracking-[0.18em] text-faint">
          {t("try it right here")}
        </p>
        <h3 className="mt-3 font-display text-[clamp(1.7rem,3.4vw,2.5rem)] font-semibold leading-[0.95] tracking-[-0.03em]">
          {t("flip a few switches.")}
        </h3>
        <p className="mt-2 max-w-[42ch] text-[14px] leading-relaxed text-ink/70">
          {t(
            "this is the real card, not a screenshot. change the palette, surface and effects — the same controls live in the builder.",
          )}
        </p>

        <div className="mt-7">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-faint">
            {t("palette")}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {PALETTES.map((item, index) => {
              const active = index === paletteIndex;
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => setPaletteIndex(index)}
                  aria-pressed={active}
                  title={item.name}
                  className={`size-8 rounded-full border-2 transition-transform duration-200 hover:scale-110 ${
                    active
                      ? "border-white/80 scale-110"
                      : "border-white/10"
                  }`}
                  style={{
                    background: `linear-gradient(135deg, oklch(0.84 0.15 ${item.hueA}), oklch(0.68 0.17 ${item.hueB}))`,
                  }}
                >
                  <span className="sr-only">{item.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-faint">
            {t("surface")}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {SURFACES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSurface(item.id)}
                aria-pressed={surface === item.id}
                className={`rounded-full border px-3.5 py-1.5 text-[12px] transition-colors duration-200 ${
                  surface === item.id
                    ? "border-white/25 bg-white/10 text-white"
                    : "border-line bg-transparent text-muted hover:text-white"
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-faint">
            {t("effects")}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {TOGGLES.map((item) => {
              const on = flags[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggle(item.id)}
                  aria-pressed={on}
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12px] transition-colors duration-200 ${
                    on
                      ? "border-accent/45 bg-accent/10 text-accent"
                      : "border-line text-muted hover:text-white"
                  }`}
                >
                  <span
                    className={`size-1.5 rounded-full transition-colors ${
                      on ? "bg-accent" : "bg-ink/20"
                    }`}
                  />
                  {t(item.name)}
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-7 font-mono text-[11px] text-faint">
          {t("and this is maybe 10% of the editor.")}
        </p>
      </div>
    </div>
  );
}
