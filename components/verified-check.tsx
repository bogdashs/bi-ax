import { Check } from "lucide-react";

/**
 * Blue check next to the profile name. It renders only when the profile holds
 * an admin-issued team tag and the owner left the (default-off) toggle on.
 * The native tooltip says who the mark belongs to.
 */
export function VerifiedCheck({
  size = 16,
  label,
}: {
  size?: number;
  label: string;
}) {
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className="grid shrink-0 place-items-center rounded-full bg-[#1d9bf0] text-white"
      style={{ width: size, height: size }}
    >
      <Check
        aria-hidden="true"
        strokeWidth={3.6}
        style={{ width: Math.round(size * 0.62), height: Math.round(size * 0.62) }}
      />
    </span>
  );
}
