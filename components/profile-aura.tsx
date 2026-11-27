function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function ProfileAura({
  hueA,
  hueB,
  intensity = 70,
  motion = true,
}: {
  hueA: number;
  hueB: number;
  intensity?: number;
  motion?: boolean;
}) {
  const chroma = 0.4 + clamp(intensity, 0, 100) / 100 * 0.85;

  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[#0b1220]" />
      <div
        className="absolute -inset-[30%] opacity-90"
        style={{
          background: `radial-gradient(40% 36% at 30% 24%, oklch(0.42 ${(0.1 * chroma).toFixed(3)} ${hueA} / 0.85), transparent 70%)`,
          animation: motion ? "drift 20s ease-in-out infinite" : undefined,
        }}
      />
      <div
        className="absolute -inset-[30%] opacity-80"
        style={{
          background: `radial-gradient(36% 32% at 74% 68%, oklch(0.38 ${(0.09 * chroma).toFixed(3)} ${hueB} / 0.8), transparent 68%)`,
          animation: motion ? "drift-alt 26s ease-in-out infinite" : undefined,
        }}
      />
    </div>
  );
}
