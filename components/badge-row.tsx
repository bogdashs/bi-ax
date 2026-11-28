import { BadgeIcon } from "@/components/badge-icon";
import { displayBadges, type BadgeTier } from "@/lib/badges";
import type { BiaProfile } from "@/lib/profile";

const TIER_CLASS: Record<BadgeTier, string> = {
  common: "border-line bg-ink/5 text-ink/65",
  rare: "border-cyan/35 bg-cyan/10 text-cyan",
  epic: "border-accent/40 bg-accent/10 text-accent",
  legendary: "border-amber-300/40 bg-amber-300/10 text-amber-200",
  special: "border-violet-300/40 bg-violet-300/10 text-violet-200",
};

export function BadgeRow({
  profile,
  limit = 4,
  className = "",
}: {
  profile: BiaProfile;
  limit?: number;
  className?: string;
}) {
  if (!profile.showBadges) return null;

  const badges = displayBadges(profile).slice(0, limit);
  if (badges.length === 0) return null;

  const labels = profile.badgeLabels !== false;

  return (
    <div
      aria-label="Achievements"
      className={`flex flex-wrap items-center gap-1.5 ${className}`}
    >
      {badges.map((badge) => (
        <span
          key={badge.id}
          title={badge.description}
          aria-label={labels ? undefined : badge.label}
          className={`inline-flex items-center rounded-full border text-[10px] font-medium leading-none ${TIER_CLASS[badge.tier]} ${
            labels ? "gap-1 px-2 py-1" : "p-1.5"
          }`}
        >
          <BadgeIcon name={badge.icon} className="size-3" />
          {labels && badge.label}
        </span>
      ))}
    </div>
  );
}
