import {
  DEFAULT_PROFILE,
  VIDEO_PRESET,
  hasPro,
  hasTeamTag,
  type BiaProfile,
} from "@/lib/profile";

export type BadgeTier = "common" | "rare" | "epic" | "legendary" | "special";

export type BadgeIconName =
  | "award"
  | "click"
  | "crown"
  | "eye"
  | "eye-off"
  | "feather"
  | "flame"
  | "image"
  | "link"
  | "music"
  | "palette"
  | "quote"
  | "radar"
  | "rocket"
  | "shield"
  | "sparkles"
  | "type"
  | "wand";

export type BadgeDef = {
  id: string;
  label: string;
  description: string;
  icon: BadgeIconName;
  tier: BadgeTier;
  /** Never earned automatically; an admin has to grant it. */
  manual?: boolean;
  earned: (profile: BiaProfile) => boolean;
  progress?: (profile: BiaProfile) => { current: number; target: number };
};

export const MAX_PINNED_BADGES = 4;
/** Pro owners get two more slots; nothing is deleted when the period lapses. */
export const PRO_PINNED_BADGES = 6;

export function pinnedBadgeLimit(
  profile: Pick<BiaProfile, "proUntil">,
): number {
  return hasPro(profile) ? PRO_PINNED_BADGES : MAX_PINNED_BADGES;
}

const viewBadge = (
  id: string,
  label: string,
  target: number,
  icon: BadgeIconName,
  tier: BadgeTier,
): BadgeDef => ({
  id,
  label,
  description: `${target.toLocaleString("en-US")} profile views`,
  icon,
  tier,
  earned: (profile) => profile.views >= target,
  progress: (profile) => ({
    current: Math.min(profile.views, target),
    target,
  }),
});

const manualBadge = (
  id: string,
  label: string,
  description: string,
  icon: BadgeIconName,
): BadgeDef => ({
  id,
  label,
  description,
  icon,
  tier: "special",
  manual: true,
  earned: () => false,
});

export const BADGES: BadgeDef[] = [
  manualBadge("creator", "creator", "made r1x.lol", "crown"),
  manualBadge("admin", "admin", "runs the moderation desk", "shield"),
  manualBadge("team", "team", "part of the r1x.lol team", "sparkles"),
  manualBadge("beta", "beta", "helped test the closed beta", "rocket"),
  {
    id: "supporter",
    label: "supporter",
    description: "keeps r1x.lol running",
    icon: "award",
    // Deliberately not "special": a paid badge must never unlock the blue
    // check, which stays a team-issued mark.
    tier: "epic",
    earned: (profile) => hasPro(profile),
  },
  {
    id: "connected",
    label: "connected",
    description: "add your first link",
    icon: "link",
    tier: "common",
    earned: (profile) => profile.links.length > 0,
  },
  {
    id: "tuned",
    label: "tuned",
    description: "add a track to the player",
    icon: "music",
    tier: "common",
    earned: (profile) => Boolean(profile.trackUrl),
  },
  {
    id: "storyteller",
    label: "storyteller",
    description: "write a bio of 80+ characters",
    icon: "quote",
    tier: "common",
    earned: (profile) => profile.bio.trim().length >= 80,
  },
  {
    id: "minimalist",
    label: "minimalist",
    description: "3 or fewer links and no player",
    icon: "feather",
    tier: "rare",
    earned: (profile) =>
      profile.links.length > 0 &&
      profile.links.length <= 3 &&
      !profile.trackUrl,
  },
  {
    id: "aesthetic",
    label: "aesthetic",
    description: "use your own background image or video",
    icon: "image",
    tier: "rare",
    earned: (profile) =>
      Boolean(profile.background) && profile.background !== VIDEO_PRESET,
  },
  {
    id: "glow-up",
    label: "glow up",
    description: "pick a name effect",
    icon: "wand",
    tier: "common",
    earned: (profile) => profile.nameEffect !== "plain",
  },
  {
    id: "stylist",
    label: "stylist",
    description: "customize the card surface, font or background fx",
    icon: "palette",
    tier: "rare",
    earned: (profile) =>
      profile.card !== DEFAULT_PROFILE.card ||
      profile.font !== DEFAULT_PROFILE.font ||
      profile.bgEffect !== DEFAULT_PROFILE.bgEffect ||
      profile.cardRadius !== DEFAULT_PROFILE.cardRadius,
  },
  {
    id: "curator",
    label: "curator",
    description: "collect 6 or more links",
    icon: "sparkles",
    tier: "epic",
    earned: (profile) => profile.links.length >= 6,
  },
  {
    id: "signature",
    label: "signature",
    description: "set your own tab title or favicon",
    icon: "type",
    tier: "rare",
    earned: (profile) =>
      Boolean(profile.pageTitle?.trim()) || Boolean(profile.faviconEmoji?.trim()),
  },
  {
    id: "tactile",
    label: "tactile",
    description: "pick a click effect",
    icon: "click",
    tier: "rare",
    earned: (profile) => profile.clickFx !== "none",
  },
  {
    id: "showtime",
    label: "showtime",
    description: "turn on the loading curtain",
    icon: "sparkles",
    tier: "epic",
    earned: (profile) => Boolean(profile.intro),
  },
  {
    id: "fully-loaded",
    label: "fully loaded",
    description: "avatar, bio, a track and 4+ links",
    icon: "award",
    tier: "epic",
    earned: (profile) =>
      Boolean(profile.avatar) &&
      profile.bio.trim().length >= 20 &&
      profile.links.length >= 4 &&
      Boolean(profile.trackUrl),
  },
  {
    id: "underrated",
    label: "underrated",
    description: "quietly good — under 100 views",
    icon: "eye-off",
    tier: "rare",
    earned: (profile) =>
      profile.views < 100 &&
      profile.links.length >= 3 &&
      profile.bio.trim().length >= 20,
  },
  {
    id: "og",
    label: "og",
    description: "claim a 3–4 character handle",
    icon: "crown",
    tier: "legendary",
    earned: (profile) =>
      profile.handle.length >= 3 && profile.handle.length <= 4,
  },
  viewBadge("first-look", "first fifty", 50, "eye", "common"),
  viewBadge("on-the-radar", "on the radar", 500, "radar", "rare"),
  viewBadge("crowd-favorite", "crowd favorite", 5_000, "flame", "epic"),
  viewBadge("viral", "viral", 50_000, "rocket", "legendary"),
];

/**
 * The blue check is team-issued, and the operator has two ways to issue it:
 * a free-form `teamTags` entry or one of the manual "special" badges
 * (creator, admin, team, beta) granted from /admin. Either one unlocks it.
 */
export function hasVerification(profile: BiaProfile): boolean {
  if (hasTeamTag(profile)) return true;

  const granted = new Set(profile.grantedBadges ?? []);
  return BADGES.some(
    (badge) => badge.tier === "special" && granted.has(badge.id),
  );
}

/** What the hover/editor line calls the grant: tags first, then badges. */
export function verificationLabels(profile: BiaProfile): string[] {
  if (Array.isArray(profile.teamTags) && profile.teamTags.length > 0) {
    return profile.teamTags;
  }

  const granted = new Set(profile.grantedBadges ?? []);
  return BADGES.filter(
    (badge) => badge.tier === "special" && granted.has(badge.id),
  ).map((badge) => badge.id);
}

export function earnedBadges(profile: BiaProfile): BadgeDef[] {
  const granted = new Set(profile.grantedBadges ?? []);
  return BADGES.filter((badge) => badge.earned(profile) || granted.has(badge.id));
}

export function isBadgeGranted(profile: BiaProfile, id: string): boolean {
  return (profile.grantedBadges ?? []).includes(id);
}

/**
 * Pinned badges win; otherwise granted badges come first so an admin-granted
 * badge is visible without the owner having to pin it, then the earned ones.
 * Locked/invalid pins are ignored so saved profiles stay safe.
 */
export function displayBadges(profile: BiaProfile): BadgeDef[] {
  const earned = earnedBadges(profile);
  const pinned = (profile.pinnedBadges ?? [])
    .map((id) => earned.find((badge) => badge.id === id))
    .filter((badge): badge is BadgeDef => Boolean(badge))
    .slice(0, pinnedBadgeLimit(profile));

  if (pinned.length > 0) return pinned;

  const granted = new Set(profile.grantedBadges ?? []);
  const ordered = [...earned].sort(
    (a, b) => Number(granted.has(b.id)) - Number(granted.has(a.id)),
  );
  return ordered.slice(0, pinnedBadgeLimit(profile));
}
