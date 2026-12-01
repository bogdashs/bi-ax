"use client";

import { useEffect, useRef } from "react";
import type { CursorTrail } from "@/lib/profile";

const STEP: Record<Exclude<CursorTrail, "none">, number> = {
  sparkle: 10,
  stars: 24,
  smoke: 18,
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function CursorTrailLayer({
  mode = "none",
  containerRef,
  hue = 195,
  size = 100,
}: {
  mode?: CursorTrail;
  containerRef?: React.RefObject<HTMLDivElement | null>;
  hue?: number;
  size?: number;
}) {
  useEffect(() => {
    if (mode === "none") return;
    const bound = Boolean(containerRef);
    if (!bound && window.matchMedia("(pointer: coarse)").matches) return;
    if (!bound && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;

    const host: EventTarget = containerRef?.current ?? window;
    const layer = containerRef?.current ?? document.body;
    const scale = clamp(size, 50, 200) / 100;
    const color = `oklch(0.88 0.13 ${hue})`;
    const step = STEP[mode];
    const timeouts = new Set<number>();
    const nodes = new Set<HTMLSpanElement>();
    let lastX = Number.NaN;
    let lastY = Number.NaN;

    const spawn = (x: number, y: number) => {
      const node = document.createElement("span");
      const drift = mode === "smoke" ? 26 : 16;
      node.className = `trail-${mode}`;
      node.style.left = `${x}px`;
      node.style.top = `${y}px`;
      node.style.position = containerRef?.current ? "absolute" : "fixed";
      node.style.color = color;
      node.style.setProperty(
        "--tx",
        `${(Math.random() * drift * 2 - drift).toFixed(1)}px`,
      );
      node.style.setProperty(
        "--ty",
        `${(Math.random() * drift * 2 - drift).toFixed(1)}px`,
      );
      node.style.setProperty("--s", `${(0.7 + Math.random() * 0.6).toFixed(2)}`);
      if (mode === "sparkle") {
        const dot = 4 + Math.random() * 3;
        node.style.width = `${dot * scale}px`;
        node.style.height = `${dot * scale}px`;
        node.style.margin = `${(-dot * scale) / 2}px 0 0 ${(-dot * scale) / 2}px`;
      } else if (mode === "stars") {
        node.style.fontSize = `${(8 + Math.random() * 6) * scale}px`;
      } else {
        const puff = 16 + Math.random() * 14;
        node.style.width = `${puff * scale}px`;
        node.style.height = `${puff * scale}px`;
        node.style.margin = `${(-puff * scale) / 2}px 0 0 ${(-puff * scale) / 2}px`;
      }

      layer.appendChild(node);
      nodes.add(node);
      const timer = window.setTimeout(() => {
        node.remove();
        nodes.delete(node);
        timeouts.delete(timer);
      }, mode === "smoke" ? 1200 : 850);
      timeouts.add(timer);
    };

    const onMove = (event: Event) => {
      const pointer = event as PointerEvent;
      if (pointer.pointerType === "touch") return;

      const rect = containerRef?.current?.getBoundingClientRect();
      const x = pointer.clientX - (rect?.left ?? 0);
      const y = pointer.clientY - (rect?.top ?? 0);

      if (Number.isNaN(lastX)) {
        lastX = x;
        lastY = y;
        return;
      }
      if (Math.hypot(x - lastX, y - lastY) < step) return;

      lastX = x;
      lastY = y;
      spawn(x, y);
    };

    host.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      host.removeEventListener("pointermove", onMove);
      timeouts.forEach((timer) => window.clearTimeout(timer));
      timeouts.clear();
      nodes.forEach((node) => node.remove());
      nodes.clear();
    };
  }, [mode, containerRef, hue, size]);

  if (mode === "none") return null;

  return null;
}

export function CursorDot({
  containerRef,
  hue = 195,
}: {
  containerRef?: React.RefObject<HTMLDivElement | null>;
  hue?: number;
}) {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const bound = Boolean(containerRef);

  useEffect(() => {
    const host: EventTarget = containerRef?.current ?? window;
    const origin = () => {
      if (!containerRef?.current) return { left: 0, top: 0 };
      const rect = containerRef.current.getBoundingClientRect();
      return { left: rect.left, top: rect.top };
    };

    let targetX = 0;
    let targetY = 0;
    let ringX = 0;
    let ringY = 0;
    let started = false;
    let scale = 1;
    let targetScale = 1;
    let raf = 0;

    const onMove = (event: Event) => {
      const pointer = event as PointerEvent;
      if (pointer.pointerType === "touch") return;
      const { left, top } = origin();
      targetX = pointer.clientX - left;
      targetY = pointer.clientY - top;
      if (!started) {
        started = true;
        ringX = targetX;
        ringY = targetY;
        if (dot.current) dot.current.style.opacity = "1";
        if (ring.current) ring.current.style.opacity = "1";
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onDown = () => {
      targetScale = 0.7;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onUp = () => {
      targetScale = 1;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const hide = () => {
      started = false;
      cancelAnimationFrame(raf);
      raf = 0;
      if (dot.current) dot.current.style.opacity = "0";
      if (ring.current) ring.current.style.opacity = "0";
    };

    const tick = () => {
      raf = 0;
      scale += (targetScale - scale) * 0.2;
      ringX += (targetX - ringX) * 0.16;
      ringY += (targetY - ringY) * 0.16;
      if (dot.current) {
        dot.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      }
      if (ring.current) {
        ring.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      }

      // Sleep once the dot and the ring have caught up: identical pixels, no
      // idle frame loop on a phone.
      if (
        Math.abs(targetScale - scale) < 0.002 &&
        Math.abs(targetX - ringX) < 0.1 &&
        Math.abs(targetY - ringY) < 0.1
      ) {
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerdown", onDown, { passive: true });
    host.addEventListener("pointerup", onUp, { passive: true });
    host.addEventListener("pointerleave", hide);
    if (!bound) document.addEventListener("mouseleave", hide);
    window.addEventListener("blur", hide);
    raf = requestAnimationFrame(tick);

    return () => {
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointerup", onUp);
      host.removeEventListener("pointerleave", hide);
      if (!bound) document.removeEventListener("mouseleave", hide);
      window.removeEventListener("blur", hide);
      cancelAnimationFrame(raf);
    };
  }, [containerRef]);

  const position = bound
    ? "absolute left-0 top-0"
    : "fixed left-0 top-0 hidden md:block";

  return (
    <>
      <div
        ref={ring}
        aria-hidden="true"
        className={`pointer-events-none z-[64] rounded-full border opacity-0 transition-opacity duration-300 ${position}`}
        style={{
          width: 30,
          height: 30,
          borderColor: `oklch(0.9 0.1 ${hue} / 0.45)`,
          boxShadow: `0 0 18px oklch(0.8 0.14 ${hue} / 0.35)`,
        }}
      />
      <div
        ref={dot}
        aria-hidden="true"
        className={`pointer-events-none z-[65] rounded-full opacity-0 transition-opacity duration-300 ${position}`}
        style={{
          width: 8,
          height: 8,
          background: `oklch(0.97 0.05 ${hue})`,
          boxShadow: `0 0 10px oklch(0.9 0.14 ${hue} / 0.9)`,
        }}
      />
    </>
  );
}
