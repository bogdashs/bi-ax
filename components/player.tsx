"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume1, Volume2, VolumeX } from "lucide-react";
import { useMediaSrc } from "@/components/use-media-src";
import { AUDIO_ENTER_EVENT } from "@/lib/audio";
import {
  attachAudioLevel,
  canAnalyzeAudio,
  readSpectrum,
  resumeAudioLevel,
} from "@/lib/audio-level";
import { usePlayerGate } from "@/components/player-gate-context";
import type { BiaProfile } from "@/lib/profile";

const BARS = Array.from({ length: 44 }, (_, index) => {
  const base = Math.abs(Math.sin(index * 0.62)) * 0.62 + 0.22;
  const accent = index % 7 === 0 ? 0.28 : 0;
  return Math.min(1, base + accent);
});

function clock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/**
 * The track name. In scroll mode a name that does not fit slides forward on a
 * loop; short names stay still so the player does not look restless.
 */
function TrackTitle({
  title,
  scroll,
  className = "",
}: {
  title: string;
  scroll: boolean;
  className?: string;
}) {
  const text = title || "no track yet";
  const boxRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [overflow, setOverflow] = useState(false);

  useEffect(() => {
    if (!scroll) {
      setOverflow(false);
      return;
    }

    const box = boxRef.current;
    const node = textRef.current;
    if (!box || !node) return;

    const measure = () => setOverflow(node.scrollWidth > box.clientWidth + 1);
    measure();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [scroll, text]);

  if (!scroll) {
    return <p className={`truncate ${className}`}>{text}</p>;
  }

  return (
    <div
      ref={boxRef}
      title={text}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        className={`flex w-max ${overflow ? "track-marquee" : ""}`}
        style={{
          animationDuration: overflow
            ? `${Math.min(22, Math.max(7, text.length * 0.38))}s`
            : undefined,
        }}
      >
        <span ref={textRef} className="whitespace-nowrap pr-8">
          {text}
        </span>
        {overflow && (
          <span aria-hidden="true" className="whitespace-nowrap pr-8">
            {text}
          </span>
        )}
      </div>
    </div>
  );
}

export function Player({
  profile,
  title,
  src,
  hueA,
  hueB,
  chrome = "full",
}: {
  profile: BiaProfile;
  title: string;
  src: string;
  hueA: number;
  hueB: number;
  /**
   * "hidden" keeps the audio element and every hook (autoplay, gate, loop,
   * volume, audio-level analysis) but renders no markup at all.
   */
  chrome?: "full" | "hidden";
}) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const enterRequested = useRef(false);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const audioSrc = useMediaSrc(src);
  const gated = usePlayerGate();
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volumeOpen, setVolumeOpen] = useState(false);
  const [volume, setVolume] = useState(() =>
    clamp((profile.playerVolume ?? 70) / 100, 0, 1),
  );

  useEffect(() => {
    setVolume(clamp((profile.playerVolume ?? 70) / 100, 0, 1));
  }, [profile.playerVolume]);

  useEffect(() => {
    if (audio.current) audio.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    if (!audioSrc) return;

    const element = new Audio(audioSrc);
    element.preload = "metadata";
    element.loop = profile.playerLoop;
    element.volume = clamp((profile.playerVolume ?? 70) / 100, 0, 1);

    const onMeta = () => setDuration(element.duration);
    const onTime = () => setCurrent(element.currentTime);
    const onPause = () => setPlaying(false);
    const onPlay = () => setPlaying(true);

    element.addEventListener("loadedmetadata", onMeta);
    element.addEventListener("timeupdate", onTime);
    element.addEventListener("pause", onPause);
    element.addEventListener("play", onPlay);
    audio.current = element;

    return () => {
      element.pause();
      element.removeEventListener("loadedmetadata", onMeta);
      element.removeEventListener("timeupdate", onTime);
      element.removeEventListener("pause", onPause);
      element.removeEventListener("play", onPlay);
      audio.current = null;
    };
  }, [audioSrc]);

  // Settings that should not recreate the element (and lose the position).
  useEffect(() => {
    if (audio.current) audio.current.loop = profile.playerLoop;
  }, [profile.playerLoop]);

  useEffect(() => {
    const element = audio.current;
    if (!element || !profile.audioReact || !audioSrc || !canAnalyzeAudio(audioSrc)) {
      return;
    }
    return attachAudioLevel(element);
  }, [audioSrc, profile.audioReact]);

  useEffect(() => {
    const element = audio.current;
    if (!element || !profile.playerAutoplay) return;
    if (gated && !enterRequested.current) return;

    resumeAudioLevel();
    element.play().catch(() => setPlaying(false));
  }, [audioSrc, profile.playerAutoplay, gated]);

  useEffect(() => {
    if (!profile.playerAutoplay) return;

    const unlock = () => {
      enterRequested.current = true;
      const element = audio.current;
      if (!element) return;
      resumeAudioLevel();
      element
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    };

    window.addEventListener(AUDIO_ENTER_EVENT, unlock);
    return () => window.removeEventListener(AUDIO_ENTER_EVENT, unlock);
  }, [profile.playerAutoplay, src]);

  // Drive the waveform bars from the real frequency spectrum when the
  // audio-reactive switch is on. Writes transforms directly to avoid a
  // React render on every animation frame.
  useEffect(() => {
    if (!profile.audioReact || !playing) return;

    const style = profile.playerStyle ?? "full";
    const count =
      style === "vinyl" ? 28 : style === "full" ? BARS.length : 0;
    if (!count) return;

    const bars = barRefs.current
      .slice(0, count)
      .filter((node): node is HTMLSpanElement => Boolean(node));
    if (!bars.length) return;

    let raf = 0;
    const tick = () => {
      const spectrum = readSpectrum(bars.length);
      if (spectrum) {
        bars.forEach((node, index) => {
          const value =
            0.28 +
            Math.min(1, Math.pow(spectrum[index], 3) * 2.6) * 1.05;
          node.style.transform = `scaleY(${value.toFixed(3)})`;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      bars.forEach((node) => {
        node.style.transform = "";
      });
    };
  }, [profile.audioReact, playing, profile.playerStyle]);

  // The hidden variant keeps the <audio> element and every hook above alive;
  // only the markup goes away, so the page plays with nothing on screen.
  if (chrome === "hidden") return null;

  async function toggle() {
    const element = audio.current;
    if (!element) return;

    if (playing) {
      element.pause();
      setPlaying(false);
      return;
    }

    try {
      resumeAudioLevel();
      await element.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
  }

  function seek(event: React.MouseEvent<HTMLElement>) {
    const element = audio.current;
    if (!element || !duration) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(
      1,
      Math.max(0, (event.clientX - rect.left) / rect.width),
    );
    element.currentTime = ratio * duration;
    setCurrent(ratio * duration);
  }

  const progress = duration ? current / duration : 0;
  const disabled = !audioSrc;
  const style = profile.playerStyle ?? "full";
  const showBars = profile.playerBars !== false;
  const showTime = profile.playerTime !== false;
  const playHue = (profile.playHue ?? -1) >= 0 ? profile.playHue : null;
  const playOpacity = clamp((profile.playOpacity ?? 100) / 100, 0, 1);
  const playBlur = clamp(profile.playBlur ?? 0, 0, 20);
  const playGradient =
    playHue === null
      ? `linear-gradient(135deg, oklch(0.92 0.13 ${hueA}), oklch(0.8 0.17 ${hueB}))`
      : `linear-gradient(135deg, oklch(0.92 0.13 ${playHue}), oklch(0.8 0.17 ${(playHue + 20) % 360}))`;

  const playButton = (size: string) => (
    <button
      type="button"
      onClick={toggle}
      disabled={disabled}
      aria-label={playing ? "Pause track" : "Play track"}
      className={`grid shrink-0 place-items-center rounded-full text-[#06121c] transition-transform duration-200 hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 ${size}`}
      style={{
        backgroundImage: playGradient,
        opacity: disabled ? undefined : playOpacity,
        filter: playBlur > 0 ? `blur(${playBlur}px)` : undefined,
      }}
    >
      {playing ? (
        <Pause className="size-4" fill="currentColor" strokeWidth={0} />
      ) : (
        <Play className="size-4 translate-x-px" fill="currentColor" strokeWidth={0} />
      )}
    </button>
  );

  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  const volumeButton = (
    <button
      type="button"
      onClick={() => setVolumeOpen((open) => !open)}
      aria-label={volumeOpen ? "Hide volume" : "Volume"}
      aria-expanded={volumeOpen}
      className={`grid size-8 shrink-0 place-items-center rounded-full transition-colors hover:bg-ink/10 hover:text-ink ${
        volumeOpen ? "text-ink" : "text-faint"
      }`}
    >
      <VolumeIcon className="size-3.5" strokeWidth={2} />
    </button>
  );

  const volumePanel = (
    <div
      inert={!volumeOpen}
      className={`overflow-hidden transition-all duration-300 ${
        volumeOpen ? "mt-2 max-h-12 opacity-100" : "max-h-0 opacity-0"
      }`}
    >
      <div className="flex items-center gap-2 rounded-full border border-line bg-ink/5 px-2.5 py-1.5">
        <Volume1 className="size-3.5 shrink-0 text-faint" strokeWidth={2} />
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(volume * 100)}
          onChange={(event) => setVolume(Number(event.target.value) / 100)}
          aria-label="Track volume"
          className="w-full accent-[#87fbea]"
        />
        <span className="w-6 shrink-0 text-right font-mono text-[9.5px] text-faint">
          {Math.round(volume * 100)}
        </span>
      </div>
    </div>
  );

  if (style === "compact") {
    return (
      <div>
        <div className="flex items-center gap-3">
          {playButton("size-8")}
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <TrackTitle
                title={title}
                scroll={profile.playerTitleScroll}
                className="text-[12px] text-ink/85"
              />
              <span className="flex shrink-0 items-center gap-1">
                {showTime && (
                  <span className="font-mono text-[10px] text-faint">
                    {clock(current)} / {clock(duration)}
                  </span>
                )}
                {volumeButton}
              </span>
            </div>
            <div
              onClick={seek}
              aria-hidden="true"
              className="mt-1.5 h-1 cursor-pointer overflow-hidden rounded-full bg-ink/15"
            >
              <span
                className="block h-full rounded-full bg-accent transition-[width] duration-200"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          </div>
        </div>
        {volumePanel}
      </div>
    );
  }

  if (style === "vinyl") {
    return (
      <div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggle}
            disabled={disabled}
            aria-label={playing ? "Pause track" : "Play track"}
            className="group relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-full ring-1 ring-white/25 disabled:cursor-not-allowed disabled:opacity-40"
            style={{
              backgroundImage: `repeating-radial-gradient(circle at 50% 50%, rgba(255,255,255,0.09) 0 1px, transparent 1px 4px), linear-gradient(135deg, oklch(0.55 0.12 ${hueA}), oklch(0.32 0.08 ${hueB}))`,
              animation: playing ? "spin-slow 6s linear infinite" : "none",
              opacity: disabled ? undefined : playOpacity,
              filter: playBlur > 0 ? `blur(${playBlur}px)` : undefined,
            }}
          >
            <span
              className="absolute inset-[38%] rounded-full"
              style={{ backgroundImage: playGradient }}
            />
            <span className="relative grid size-6 place-items-center rounded-full bg-[#06121c]/80 text-white opacity-0 transition-opacity group-hover:opacity-100">
              {playing ? (
                <Pause className="size-3" fill="currentColor" strokeWidth={0} />
              ) : (
                <Play className="size-3 translate-x-px" fill="currentColor" strokeWidth={0} />
              )}
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <TrackTitle
                title={title}
                scroll={profile.playerTitleScroll}
                className="text-[12.5px] text-ink/85"
              />
              <span className="flex shrink-0 items-center gap-1">
                {showTime && (
                  <span className="font-mono text-[10px] text-faint">
                    {clock(current)} / {clock(duration)}
                  </span>
                )}
                {volumeButton}
              </span>
            </div>
            {showBars && (
              <div
                onClick={seek}
                aria-hidden="true"
                className="mt-2 flex h-5 cursor-pointer items-end gap-[3px]"
              >
                {BARS.slice(0, 28).map((height, index) => (
                  <span
                    key={index}
                    ref={(node) => {
                      barRefs.current[index] = node;
                    }}
                    className={`origin-bottom flex-1 rounded-full transition-colors duration-200 ${
                      index / 28 <= progress ? "bg-accent" : "bg-ink/15"
                    }`}
                    style={{ height: `${Math.round(height * 100)}%` }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
        {volumePanel}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-3">
        {playButton("size-11")}

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <TrackTitle
              title={title}
              scroll={profile.playerTitleScroll}
              className="text-[12.5px] text-ink/85"
            />
            <span className="flex shrink-0 items-center gap-1">
              {showTime && (
                <span className="font-mono text-[10px] text-faint">
                  {clock(current)} / {clock(duration)}
                </span>
              )}
              {volumeButton}
            </span>
          </div>

          {showBars ? (
            <div
              onClick={seek}
              aria-hidden="true"
              className="mt-2 flex h-6 cursor-pointer items-end gap-[3px]"
            >
              {BARS.map((height, index) => (
                <span
                  key={index}
                  ref={(node) => {
                    barRefs.current[index] = node;
                  }}
                  className={`origin-bottom flex-1 rounded-full transition-colors duration-200 ${
                    index / BARS.length <= progress ? "bg-accent" : "bg-ink/15"
                  }`}
                  style={{ height: `${Math.round(height * 100)}%` }}
                />
              ))}
            </div>
          ) : (
            <div
              onClick={seek}
              aria-hidden="true"
              className="mt-2 h-1 cursor-pointer overflow-hidden rounded-full bg-ink/15"
            >
              <span
                className="block h-full rounded-full bg-accent transition-[width] duration-200"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          )}
        </div>
      </div>
      {volumePanel}
    </div>
  );
}
