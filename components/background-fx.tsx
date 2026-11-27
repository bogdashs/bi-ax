import type { BackgroundEffect } from "@/lib/profile";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function BackgroundFx({
  effect,
  intensity = 100,
}: {
  effect: BackgroundEffect;
  intensity?: number;
}) {
  if (effect === "none") return null;

  const scale = clamp(intensity, 0, 150) / 100;

  if (effect === "stars") {
    return (
      <div
        aria-hidden="true"
        className="stars absolute inset-0"
        style={{ opacity: 0.22 * scale }}
      />
    );
  }

  if (effect === "grid") {
    return (
      <div
        aria-hidden="true"
        className="fx-grid absolute inset-0"
        style={{ opacity: 0.6 * scale }}
      />
    );
  }

  if (effect === "noise") {
    return (
      <div
        aria-hidden="true"
        className="fx-noise absolute inset-0"
        style={{ opacity: 0.055 * scale }}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden"
      style={{ opacity: scale }}
    >
      <span className="fx-orb -left-[12%] top-[8%] size-[46vmax] bg-cyan/25" />
      <span className="fx-orb -right-[18%] top-[38%] size-[52vmax] bg-accent/20 [animation-delay:-8s]" />
      <span className="fx-orb bottom-[-22%] left-[18%] size-[42vmax] bg-lime/15 [animation-delay:-16s]" />
    </div>
  );
}
