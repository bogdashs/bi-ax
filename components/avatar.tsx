"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { useMediaSrc } from "@/components/use-media-src";
import type { AvatarRing, AvatarShape } from "@/lib/profile";

const SHAPE_CLASS: Record<AvatarShape, string> = {
  circle: "rounded-full",
  squircle: "rounded-[30%]",
  square: "rounded-[14%]",
  blob: "",
  hex: "",
  arch: "",
};

const SHAPE_RADIUS: Record<AvatarShape, string> = {
  circle: "9999px",
  squircle: "30%",
  square: "14%",
  blob: "44% 56% 58% 42% / 48% 42% 58% 52%",
  hex: "16%",
  arch: "50% 50% 14% 14% / 46% 46% 14% 14%",
};

/** Organic outlines that a plain border-radius cannot draw. */
const SHAPE_STYLE: Partial<Record<AvatarShape, CSSProperties>> = {
  blob: { borderRadius: SHAPE_RADIUS.blob },
  arch: { borderRadius: SHAPE_RADIUS.arch },
  hex: {
    clipPath:
      "polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)",
  },
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function Avatar({
  name,
  hueA,
  hueB,
  size = 44,
  src = "",
  shape = "circle",
  zoom = 100,
  focusX = 50,
  focusY = 50,
  ring = "none",
  ringSpeed = 8,
  ringHue = -1,
  frame = "",
  frameScale = 130,
  frameSpin = 0,
  frameBehind = false,
  halo = false,
  online = false,
  reactive = false,
  reactStrength = 100,
  className = "",
}: {
  name: string;
  hueA: number;
  hueB: number;
  size?: number;
  src?: string;
  shape?: AvatarShape;
  zoom?: number;
  focusX?: number;
  focusY?: number;
  ring?: AvatarRing;
  ringSpeed?: number;
  /** -1 = follow the palette hue. */
  ringHue?: number;
  /** "" or a media ref for the owner's own frame image. */
  frame?: string;
  frameScale?: number;
  /** Seconds per turn, 0 keeps it still. */
  frameSpin?: number;
  frameBehind?: boolean;
  halo?: boolean;
  online?: boolean;
  reactive?: boolean;
  reactStrength?: number;
  className?: string;
}) {
  const url = useMediaSrc(src);
  const frameUrl = useMediaSrc(frame) ?? "";
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  const radius = SHAPE_CLASS[shape] ?? SHAPE_CLASS.circle;
  const roundRadius = SHAPE_RADIUS[shape] ?? SHAPE_RADIUS.circle;
  const shapeStyle = SHAPE_STYLE[shape];
  const hue = ringHue >= 0 ? ringHue : hueA;
  const color = `oklch(0.84 0.13 ${hue})`;
  const speed = clamp(ringSpeed, 2, 24);
  const glow = 0.5 + (clamp(reactStrength, 0, 200) / 100) * 0.6;

  const core =
    url && !failed ? (
      <span
        className={`relative block shrink-0 overflow-hidden ring-1 ring-inset ring-white/25 ${radius} ${className}`}
        style={{ width: size, height: size, ...shapeStyle }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
          style={{
            objectPosition: `${clamp(focusX, 0, 100)}% ${clamp(focusY, 0, 100)}%`,
            transform: `scale(${clamp(zoom, 100, 300) / 100})`,
            transformOrigin: `${clamp(focusX, 0, 100)}% ${clamp(focusY, 0, 100)}%`,
          }}
        />
      </span>
    ) : (
      <span
        aria-hidden="true"
        className={`inline-grid shrink-0 place-items-center font-display font-semibold text-[#08121f] ring-1 ring-inset ring-white/25 ${radius} ${className}`}
        style={{
          width: size,
          height: size,
          fontSize: Math.round(size * 0.42),
          backgroundImage: `linear-gradient(140deg, oklch(0.9 0.12 ${hueA}), oklch(0.78 0.17 ${hueB}))`,
          ...shapeStyle,
        }}
      >
        {name.charAt(0).toUpperCase()}
      </span>
    );

  const showFrame = ring === "custom" && Boolean(frameUrl);
  const frameSize = Math.round(
    size * (clamp(frameScale, 80, 220) / 100),
  );
  const frameNode = showFrame ? (
    // The owner's own png/gif, centred on the photo. Negative margins keep the
    // rotation transform free for the spin.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={frameUrl}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className={`pointer-events-none absolute left-1/2 top-1/2 max-w-none select-none object-contain ${
        frameSpin > 0 ? "avatar-ring-spin" : ""
      }`}
      style={{
        width: frameSize,
        height: frameSize,
        marginLeft: -frameSize / 2,
        marginTop: -frameSize / 2,
        ["--ring-speed" as string]: `${clamp(frameSpin, 2, 60)}s`,
      }}
    />
  ) : null;

  if (ring === "none" && !halo && !online) return core;

  return (
    <span
      className="relative inline-block shrink-0 align-middle"
      style={{ width: size, height: size }}
    >
      {halo && (
        <span
          aria-hidden="true"
          className="avatar-halo pointer-events-none absolute -inset-2"
          style={{
            borderRadius: roundRadius,
            background: `radial-gradient(circle, oklch(0.82 0.16 ${hue} / 0.55), transparent 70%)`,
            filter: "blur(8px)",
            ["--avatar-react" as string]: reactive ? glow.toFixed(2) : "0",
          }}
        />
      )}

      {frameBehind && frameNode}

      {core}

      {(ring === "dashed" || ring === "orbit") && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-[5px] ${
            ring === "dashed" && shape === "circle" ? "avatar-ring-spin" : ""
          }`}
          style={{
            borderRadius: ring === "orbit" ? "9999px" : roundRadius,
            border: `1px ${ring === "dashed" ? "dashed" : "solid"} ${color}`,
            opacity: 0.7,
            ["--ring-speed" as string]: `${speed}s`,
          }}
        />
      )}

      {ring === "double" && (
        <>
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -inset-[4px] ${
              shape === "circle" ? "avatar-ring-spin" : ""
            }`}
            style={{
              borderRadius: roundRadius,
              border: `1px dashed ${color}`,
              opacity: 0.75,
              ["--ring-speed" as string]: `${speed}s`,
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[9px]"
            style={{
              borderRadius: roundRadius,
              border: `1px solid oklch(1 0 0 / 0.18)`,
            }}
          />
        </>
      )}

      {ring === "orbit" && (
        <span
          aria-hidden="true"
          className="avatar-ring-spin pointer-events-none absolute -inset-[7px]"
          style={{
            borderRadius: "9999px",
            ["--ring-speed" as string]: `${speed}s`,
          }}
        >
          <span
            className="absolute left-1/2 top-0 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ background: color, boxShadow: `0 0 8px ${color}` }}
          />
          <span
            className="absolute bottom-[10%] right-[8%] size-1 rounded-full"
            style={{ background: color, boxShadow: `0 0 6px ${color}` }}
          />
          <span
            className="absolute left-[5%] top-[48%] size-1 rounded-full"
            style={{ background: color, boxShadow: `0 0 6px ${color}` }}
          />
        </span>
      )}

      {ring === "neon" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[4px]"
          style={{
            borderRadius: roundRadius,
            boxShadow: `0 0 0 1.5px ${color}, 0 0 16px ${color}`,
            opacity: 0.85,
          }}
        />
      )}

      {ring === "sweep" && (
        <span
          aria-hidden="true"
          className="avatar-ring-spin avatar-ring-sweep pointer-events-none absolute -inset-[5px]"
          style={{
            borderRadius: roundRadius,
            ["--ring-speed" as string]: `${speed}s`,
            ["--ring-color" as string]: color,
          }}
        />
      )}

      {ring === "pulse" && (
        <>
          <span
            aria-hidden="true"
            className="avatar-ring-pulse pointer-events-none absolute inset-0"
            style={{
              borderRadius: roundRadius,
              border: `1px solid ${color}`,
              ["--ring-speed" as string]: `${Math.max(2, speed / 2)}s`,
            }}
          />
          <span
            aria-hidden="true"
            className="avatar-ring-pulse avatar-ring-pulse-late pointer-events-none absolute inset-0"
            style={{
              borderRadius: roundRadius,
              border: `1px solid ${color}`,
              ["--ring-speed" as string]: `${Math.max(2, speed / 2)}s`,
            }}
          />
        </>
      )}

      {ring === "triple" &&
        [0, 1, 2].map((step) => (
          <span
            key={step}
            aria-hidden="true"
            className="avatar-ring-spin pointer-events-none absolute"
            style={{
              inset: -(3 + step * 3),
              borderRadius: roundRadius,
              border: `1px ${step === 1 ? "dashed" : "solid"} ${color}`,
              opacity: 0.75 - step * 0.16,
              animationDirection: step === 2 ? "reverse" : undefined,
              ["--ring-speed" as string]: `${speed * (1 + step * 0.6)}s`,
            }}
          />
        ))}

      {ring === "sparkle" && (
        <span
          aria-hidden="true"
          className="avatar-ring-spin pointer-events-none absolute -inset-[9px]"
          style={{
            borderRadius: "9999px",
            ["--ring-speed" as string]: `${speed * 2}s`,
          }}
        >
          {[0, 90, 180, 270].map((deg, index) => (
            <span
              key={deg}
              className="absolute inset-0"
              style={{ transform: `rotate(${deg}deg)` }}
            >
              <span
                className="avatar-star absolute left-1/2 top-0 size-[7px] -translate-x-1/2 -translate-y-1/2"
                style={{
                  background: color,
                  filter: `drop-shadow(0 0 3px ${color})`,
                  animationDelay: `${(index * speed) / 5}s`,
                  ["--ring-speed" as string]: `${speed}s`,
                }}
              />
            </span>
          ))}
        </span>
      )}

      {ring === "corners" &&
        [
          { key: "tl", top: -4, left: -4, topEdge: true, leftEdge: true },
          { key: "tr", top: -4, right: -4, topEdge: true, rightEdge: true },
          { key: "bl", bottom: -4, left: -4, bottomEdge: true, leftEdge: true },
          { key: "br", bottom: -4, right: -4, bottomEdge: true, rightEdge: true },
        ].map((corner) => (
          <span
            key={corner.key}
            aria-hidden="true"
            className="pointer-events-none absolute size-3.5"
            style={{
              top: corner.top,
              bottom: corner.bottom,
              left: corner.left,
              right: corner.right,
              borderRadius: 4,
              borderTop: corner.topEdge ? `2px solid ${color}` : undefined,
              borderBottom: corner.bottomEdge
                ? `2px solid ${color}`
                : undefined,
              borderLeft: corner.leftEdge ? `2px solid ${color}` : undefined,
              borderRight: corner.rightEdge ? `2px solid ${color}` : undefined,
            }}
          />
        ))}

      {!frameBehind && frameNode}

      {online && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-0.5 -right-0.5 size-3 rounded-full bg-ok ring-2 ring-[#0b1220]"
          style={{ boxShadow: "0 0 8px oklch(0.84 0.16 145 / 0.8)" }}
        />
      )}
    </span>
  );
}
