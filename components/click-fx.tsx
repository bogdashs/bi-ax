"use client";

import { useEffect } from "react";
import type { ClickFx } from "@/lib/profile";

type Particle = "dot" | "ring" | "heart";

export function ClickFxLayer({
  mode,
  hueA = 195,
  containerRef,
}: {
  mode: ClickFx;
  hueA?: number;
  containerRef?: React.RefObject<HTMLDivElement | null>;
}) {
  useEffect(() => {
    if (mode === "none") return;

    const host: EventTarget = containerRef?.current ?? window;
    const layer = containerRef?.current ?? document.body;
    const nodes = new Set<HTMLSpanElement>();
    const timeouts = new Set<number>();

    const spawn = (particle: Particle, x: number, y: number, index: number) => {
      const node = document.createElement("span");
      const angle = (Math.PI * 2 * index) / 8 + Math.random() * 0.5;
      const distance = 18 + Math.random() * 26;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;

      node.className =
        particle === "ring"
          ? "click-ring"
          : particle === "heart"
            ? "click-heart"
            : "click-dot";

      node.style.left = `${x}px`;
      node.style.top = `${y}px`;
      node.style.position = containerRef?.current ? "absolute" : "fixed";
      node.style.color = `oklch(0.9 0.12 ${hueA})`;
      node.style.setProperty("--dx", `${dx.toFixed(1)}px`);
      node.style.setProperty("--dy", `${dy.toFixed(1)}px`);
      node.style.setProperty(
        "--rot",
        `${Math.round(Math.random() * 60 - 30)}deg`,
      );

      layer.appendChild(node);
      nodes.add(node);
      const timer = window.setTimeout(() => {
        nodes.delete(node);
        timeouts.delete(timer);
        node.remove();
      }, 1100);
      timeouts.add(timer);
    };

    const onDown = (event: Event) => {
      const pointer = event as PointerEvent;
      if (pointer.pointerType === "mouse" && pointer.button !== 0) return;

      const rect = containerRef?.current?.getBoundingClientRect();
      const x = pointer.clientX - (rect?.left ?? 0);
      const y = pointer.clientY - (rect?.top ?? 0);

      if (mode === "ripple") {
        spawn("ring", x, y, 0);
        return;
      }

      if (mode === "hearts") {
        for (let index = 0; index < 5; index += 1) {
          spawn("heart", x, y, index);
        }
        return;
      }

      for (let index = 0; index < 8; index += 1) {
        spawn("dot", x, y, index);
      }
    };

    host.addEventListener("pointerdown", onDown);

    return () => {
      host.removeEventListener("pointerdown", onDown);
      timeouts.forEach((timer) => window.clearTimeout(timer));
      timeouts.clear();
      nodes.forEach((node) => node.remove());
      nodes.clear();
    };
  }, [mode, hueA, containerRef]);

  return null;
}
