"use client";

import { useEffect, useState } from "react";
import { useMediaSrc } from "@/components/use-media-src";
import type { AvatarRing, AvatarShape } from "@/lib/profile";

const SHAPE_CLASS: Record<AvatarShape, string> = {
  circle: "rounded-full",
  squircle: "rounded-[30%]",
  square: "rounded-[14%]",
};

const SHAPE_RADIUS: Record<AvatarShape, string> = {
  circle: "9999px",
  squircle: "30%",
  square: "14%",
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
  halo?: boolean;
  online?: boolean;
  reactive?: boolean;
  reactStrength?: number;
  className?: string;
}) {
  const url = useMediaSrc(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  const radius = SHAPE_CLASS[shape] ?? SHAPE_CLASS.circle;
  const roundRadius = SHAPE_RADIUS[shape] ?? SHAPE_RADIUS.circle;
  const hue = ringHue >= 0 ? ringHue : hueA;
  const color = `oklch(0.84 0.13 ${hue})`;
  const speed = clamp(ringSpeed, 2, 24);
  const glow = 0.5 + (clamp(reactStrength, 0, 200) / 100) * 0.6;

  const core =
    url && !failed ? (
      <span
        className={`relative block shrink-0 overflow-hidden ring-1 ring-inset ring-white/25 ${radius} ${className}`}
        style={{ width: size, height: size }}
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
        }}
      >
        {name.charAt(0).toUpperCase()}
      </span>
    );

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
