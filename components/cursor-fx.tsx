"use client";

import { useEffect, useRef } from "react";
import type { CursorMode } from "@/lib/profile";

type Layer = {
  size: number;
  lerp: number;
  className: string;
  backgroundImage?: string;
  borderColor?: string;
  backgroundColor?: string;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function buildLayers(mode: Exclude<CursorMode, "none">, hue: number): Layer[] {
  if (mode === "glow") {
    return [
      {
        size: 520,
        lerp: 0.12,
        className: "rounded-full",
        backgroundImage: `radial-gradient(circle, oklch(0.78 0.14 ${hue} / 0.3), transparent 62%)`,
      },
    ];
  }

  if (mode === "ring") {
    return [
      {
        size: 26,
        lerp: 0.34,
        className: "rounded-full border",
        borderColor: `oklch(0.9 0.1 ${hue} / 0.7)`,
        backgroundColor: `oklch(0.9 0.1 ${hue} / 0.1)`,
      },
      {
        size: 84,
        lerp: 0.1,
        className: "rounded-full border",
        borderColor: "oklch(1 0 0 / 0.2)",
      },
    ];
  }

  return [
    {
      size: 780,
      lerp: 0.09,
      className: "rounded-full",
      backgroundImage: `radial-gradient(circle, oklch(0.82 0.13 ${hue} / 0.2), transparent 60%)`,
    },
  ];
}

export function CursorFx({
  mode = "glow",
  containerRef,
  hue = 215,
  opacity = 100,
  scale = 100,
  blur = 0,
  reactive = false,
  reactStrength = 100,
}: {
  mode?: CursorMode;
  containerRef?: React.RefObject<HTMLDivElement | null>;
  hue?: number;
  opacity?: number;
  scale?: number;
  blur?: number;
  reactive?: boolean;
  reactStrength?: number;
}) {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const bound = Boolean(containerRef);

  useEffect(() => {
    if (mode === "none") return;
    // Page-wide effect is pointless on touch; inside the editor preview it
    // should still render so the switches do something visible.
    if (!bound && window.matchMedia("(pointer: coarse)").matches) return;
    if (!bound && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;

    const layers = buildLayers(mode, hue);
    const sizeScale = clamp(scale, 40, 220) / 100;
    const alpha = clamp(opacity, 0, 100) / 100;
    const nodes = refs.current.slice(0, layers.length);
    if (nodes.some((node) => !node)) return;

    const host: EventTarget = containerRef?.current ?? window;

    let raf = 0;
    let targetX = 0;
    let targetY = 0;
    let started = false;
    let pointerScale = 1;
    let targetScale = 1;
    const positions = layers.map(() => ({ x: 0, y: 0 }));

    const origin = () => {
      if (!containerRef?.current) return { left: 0, top: 0 };
      const rect = containerRef.current.getBoundingClientRect();
      return { left: rect.left, top: rect.top };
    };

    const isInteractive = (target: EventTarget | null) =>
      target instanceof Element &&
      Boolean(
        target.closest(
          "a, button, [role='button'], input, textarea, select, summary, label",
        ),
      );

    const onMove = (event: Event) => {
      const pointer = event as PointerEvent;
      const { left, top } = origin();
      targetX = pointer.clientX - left;
      targetY = pointer.clientY - top;

      if (!started) {
        started = true;
        positions.forEach((position) => {
          position.x = targetX;
          position.y = targetY;
        });
        nodes.forEach(
          (node) => node && (node.style.opacity = String(alpha)),
        );
      }

      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onOver = (event: Event) => {
      targetScale = isInteractive((event as PointerEvent).target) ? 0.55 : 1;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onDown = () => {
      targetScale = 0.32;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onUp = (event: Event) => {
      targetScale = isInteractive((event as PointerEvent).target) ? 0.55 : 1;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const tick = () => {
      raf = 0;
      pointerScale += (targetScale - pointerScale) * 0.18;

      let settled = Math.abs(targetScale - pointerScale) < 0.002;

      positions.forEach((position, index) => {
        const lerp = layers[index].lerp;
        position.x += (targetX - position.x) * lerp;
        position.y += (targetY - position.y) * lerp;
        if (
          Math.abs(targetX - position.x) > 0.1 ||
          Math.abs(targetY - position.y) > 0.1
        ) {
          settled = false;
        }
        const node = nodes[index];
        if (node) {
          const grow = reactive
            ? `calc(${pointerScale.toFixed(3)} * (1 + var(--bx-level, 0) * ${(
                (clamp(reactStrength, 0, 200) / 100) *
                0.45
              ).toFixed(2)}))`
            : pointerScale.toFixed(3);
          node.style.transform = `translate3d(${position.x}px, ${position.y}px, 0) translate(-50%, -50%) scale(${grow})`;
        }
      });

      // Once the glow has caught up with the cursor there is nothing left to
      // draw until the next pointer event; a permanently scheduled frame is
      // pure heat on a phone. `--bx-level` still updates the reactive scale
      // through CSS while the loop sleeps.
      if (!settled) raf = requestAnimationFrame(tick);
    };

    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerover", onOver, { passive: true });
    host.addEventListener("pointerdown", onDown, { passive: true });
    host.addEventListener("pointerup", onUp, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerover", onOver);
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointerup", onUp);
      cancelAnimationFrame(raf);
    };
  }, [mode, bound, containerRef, hue, opacity, scale, reactive, reactStrength]);

  if (mode === "none") return null;

  const layers = buildLayers(mode, hue);
  const sizeScale = clamp(scale, 40, 220) / 100;

  return (
    <>
      {layers.map((layer, index) => (
        <div
          key={`${mode}-${index}`}
          ref={(node) => {
            refs.current[index] = node;
          }}
          aria-hidden="true"
          className={`pointer-events-none opacity-0 transition-opacity duration-500 ${
            bound
              ? "absolute left-0 top-0 z-0"
              : "fixed left-0 top-0 z-0 hidden md:block"
          } ${layer.className}`}
          style={{
            width: layer.size * sizeScale,
            height: layer.size * sizeScale,
            backgroundImage: layer.backgroundImage,
            borderColor: layer.borderColor,
            backgroundColor: layer.backgroundColor,
            filter: blur > 0 ? `blur(${blur}px)` : undefined,
          }}
        />
      ))}
    </>
  );
}
