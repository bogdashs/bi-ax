"use client";

import { useCallback, useRef } from "react";
import { useMediaSrc } from "@/components/use-media-src";
import type { Sticker } from "@/lib/profile";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function StickerImage({ sticker }: { sticker: Sticker }) {
  const src = useMediaSrc(sticker.src);

  if (!src) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      aria-hidden="true"
      draggable={false}
      loading="lazy"
      decoding="async"
      className="block h-auto w-full select-none"
    />
  );
}

/**
 * Small square preview of an uploaded sticker for the editor list.
 */
export function StickerThumb({ src }: { src: string }) {
  const url = useMediaSrc(src);
  if (!url) {
    return <span className="block size-4 animate-pulse rounded bg-white/10" />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt=""
      aria-hidden="true"
      draggable={false}
      className="h-full w-full object-contain"
    />
  );
}

/**
 * Decorative images and gifs the owner pinned onto the page background.
 *
 * The layer sits right above the background media and below everything else,
 * so a sticker reads as stuck onto the wallpaper: it does not scroll with the
 * card and never covers it. Phones cap every sticker at 35vw; a 320px gif
 * would otherwise swallow a 390px screen.
 *
 * `interactive` is only used by the editor preview, where the layer is drawn
 * on top so every sticker can be dragged into place.
 */
export function StickerLayer({
  stickers,
  interactive = false,
  selectedId,
  onMove,
  className = "",
}: {
  stickers: Sticker[];
  interactive?: boolean;
  selectedId?: string | null;
  onMove?: (id: string, x: number, y: number) => void;
  className?: string;
}) {
  const layerRef = useRef<HTMLDivElement>(null);

  const startDrag = useCallback(
    (event: React.PointerEvent<HTMLDivElement>, id: string) => {
      if (!interactive || !onMove) return;
      event.preventDefault();
      event.stopPropagation();

      const layer = layerRef.current;
      if (!layer) return;

      const move = (pointer: PointerEvent) => {
        const rect = layer.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        onMove(
          id,
          Math.round(
            clamp(((pointer.clientX - rect.left) / rect.width) * 100, 1, 99),
          ),
          Math.round(
            clamp(((pointer.clientY - rect.top) / rect.height) * 100, 1, 99),
          ),
        );
      };

      const end = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", end);
      };

      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
    },
    [interactive, onMove],
  );

  if (stickers.length === 0) return null;

  return (
    <div
      ref={layerRef}
      aria-hidden={interactive ? undefined : "true"}
      className={`pointer-events-none absolute inset-0 overflow-hidden ${
        interactive ? "z-30" : ""
      } ${className}`}
    >
      {stickers.map((sticker) => {
        const rotation = `rotate(${sticker.rotate}deg)`;
        return (
          <div
            key={sticker.id}
            onPointerDown={(event) => startDrag(event, sticker.id)}
            className={`absolute -translate-x-1/2 -translate-y-1/2 ${
              interactive
                ? `pointer-events-auto touch-none ${
                    selectedId === sticker.id
                      ? "cursor-grabbing outline outline-2 outline-offset-4 outline-accent/70"
                      : "cursor-grab outline outline-1 outline-offset-4 outline-white/15 hover:outline-accent/50"
                  }`
                : ""
            }`}
            style={{
              left: `${sticker.x}%`,
              top: `${sticker.y}%`,
              width: `min(${sticker.size}px, 35vw)`,
              opacity: clamp(sticker.opacity, 10, 100) / 100,
            }}
          >
            <div
              className={sticker.float ? "sticker-float" : ""}
              style={{
                transform: sticker.float ? undefined : rotation,
                ["--st-rot" as string]: rotation,
                ["--st-dur" as string]: `${
                  5 + ((sticker.id.length + sticker.x) % 4)
                }s`,
              }}
            >
              <StickerImage sticker={sticker} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
