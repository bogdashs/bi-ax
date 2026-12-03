import type { DemoProfile, IconName } from "@/lib/demos";
import { MEDIA_KINDS } from "@/lib/media-kinds";

export type ProfileLink = {
  id: string;
  label: string;
  url: string;
  icon: IconName;
  /** Optional image shown in the hover preview; falls back to the site favicon. */
  preview?: string;
  /** Optional uploaded icon; falls back to `icon` when empty. */
  iconImage?: string;
  /** Heading this link sits under, "" = no heading. */
  group?: string;
  /** One featured link is drawn as a wide tile above the rest. */
  featured?: boolean;
};

export type CursorMode = "glow" | "ring" | "spotlight" | "none";
export type CardLayout =
  | "classic"
  | "compact"
  | "showcase"
  | "projects"
  | "terminal"
  | "poster"
  | "split"
  | "bento"
  | "duo"
  | "ticket"
  | "cover"
  | "canvas"
  | "polaroid"
  | "magazine"
  | "wall"
  | "rail"
  | "text";
export type CardStyle = "glass" | "solid" | "outline" | "minimal";
export type ProfileFont = "display" | "sans" | "mono" | "custom";
export type NameEffect = "plain" | "gradient" | "glow" | "glitch" | "shine";
export type BackgroundEffect = "none" | "stars" | "grid" | "noise" | "orbs";
export type LinkStyle =
  | "auto"
  | "pill"
  | "row"
  | "block"
  | "grid"
  | "tiles"
  | "icon";
/** Optional hover treatment for every link on the page. */
export type LinkHover = "none" | "lift" | "glow" | "underline";
export type AvatarShape = "circle" | "squircle" | "square" | "blob" | "hex" | "arch";
export type PhotoFit = "cover" | "contain";
export type PlayerStyle = "full" | "compact" | "vinyl";
export type PlayerCorner =
  | "none"
  | "free"
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";
export type EnterEffect = "none" | "fade" | "slide" | "scale" | "blur";
export type ClickFx = "none" | "spark" | "ripple" | "hearts";
export type CardBorderMode = "off" | "hover" | "always";
export type AvatarRing =
  | "none"
  | "dashed"
  | "double"
  | "orbit"
  | "neon"
  | "sweep"
  | "pulse"
  | "triple"
  | "sparkle"
  | "corners"
  | "custom";

/** Decorative image/gif pinned to the page background, behind the card. */
export type Sticker = {
  id: string;
  /** Uploaded media ref or a pasted URL. */
  src: string;
  /** Position, percent of the page (0–100). */
  x: number;
  y: number;
  /** Width in px; phones cap it at 35vw. */
  size: number;
  /** Degrees, -45…45. */
  rotate: number;
  /** 10…100 */
  opacity: number;
  /** Gentle bobbing; off by default to keep heavy gifs still. */
  float: boolean;
};

export const MAX_STICKERS = 8;

/** Text entrance animations for the bio and, optionally, the name block. */
export type TextAnim = "none" | "type" | "fade" | "rise" | "blur" | "word";
/** `bio` animates the description only; `all` adds the name and role. */
export type TextAnimTarget = "bio" | "all";

/** Where the opt-in location + clock line lives on the card. */
export type LocationDisplay = "stats" | "block" | "pill";
export type CursorTrail = "none" | "sparkle" | "stars" | "smoke";
export type AddressStyle = "plain" | "mono" | "pills" | "accent";
export type AddressLayout = "inline" | "stacked";

export type BiaProfile = {
  handle: string;
  /**
   * Addresses shown in the card's footer. The owner picks them in the editor;
   * [] hides the address line entirely. Missing (legacy payloads) = [handle].
   */
  cardHandles: string[];
  /** Text before each address in the footer: "r1x.lol/", "@", "" or anything. */
  addressPrefix: string;
  /**
   * What the address pill above the card shows after the prefix. Empty keeps
   * the first chosen handle. It is a label only: the copy button always writes
   * the real `SITE.url/<handle>`.
   */
  headerNick: string;
  addressStyle: AddressStyle;
  addressLayout: AddressLayout;
  name: string;
  role: string;
  bio: string;
  hueA: number;
  hueB: number;
  /** "", http url or idb:<key> */
  background: string;
  mediaType: "video" | "image" | "";
  /** "", http url or idb:<key> */
  avatar: string;
  /** "", http url or idb:<key> — full photo used by the photo layouts. */
  photo: string;
  photoFit: PhotoFit;
  /** 100 = fill, higher zooms into the photo. */
  photoZoom: number;
  /** Focal point, percent of the photo box. */
  photoX: number;
  photoY: number;
  trackTitle: string;
  trackUrl: string;
  showPlayer: boolean;
  /**
   * Keep the track playing exactly as configured but draw no player anywhere:
   * no inline card, no corner dock, no reserved space. `showPlayer` still wins
   * — turning it off mounts no audio at all.
   */
  playerHidden: boolean;
  views: number;
  links: ProfileLink[];
  layout: CardLayout;
  cursor: CursorMode;
  tilt: boolean;
  tiltStrength: number;
  card: CardStyle;
  cardRadius: number;
  /** The soft light in the card's top corner. Off draws no glow at all. */
  cardGlow: boolean;
  font: ProfileFont;
  /** "", http url or idb:<key> for a user-uploaded font */
  customFont: string;
  customFontName: string;
  nameEffect: NameEffect;
  bgEffect: BackgroundEffect;
  showViews: boolean;
  /** Badge ids pinned to the card. Empty = show the top earned badges. */
  pinnedBadges: string[];
  /** Badge ids granted by an admin. Server-owned: the editor never edits it. */
  grantedBadges: string[];
  /**
   * Special team tags granted by an admin. Server-owned, like grantedBadges;
   * holding at least one unlocks the blue check. The editor only reads them.
   */
  teamTags: string[];
  /**
   * Hide the blue check the owner already earned with a team tag. Defaults to
   * false, so a freshly granted tag shows the mark right away. `showVerified`
   * in older payloads was the inverse and is now ignored.
   */
  hideVerified: boolean;
  /**
   * Bought in the shop: hide the "made with r1x.lol" line under the public
   * card. Server-owned, like grantedBadges — the editor only reads it, and
   * saveProfileForUser keeps the stored value instead of the draft's.
   */
  brandingRemoved: boolean;
  /** ISO timestamp of that purchase; null until bought. Server-owned. */
  brandingRemovedAt: string | null;
  /**
   * End of the paid r1x pro period, ISO timestamp or null. Server-owned: only
   * the shop action writes it. "Active" is `proUntil > now`, evaluated on read,
   * so an expired subscription needs no cron and cannot drift from a flag.
   */
  proUntil: string | null;

  // — card composition —
  linkStyle: LinkStyle;
  linkHover: LinkHover;
  /** Per-element text hues, -1 = follow the palette. */
  nameHue: number;
  linkHue: number;
  bioHue: number;
  cursorHue: number;
  cursorOpacity: number;
  cursorSize: number;
  cursorBlur: number;
  showAvatar: boolean;
  showRole: boolean;
  showBio: boolean;
  showStats: boolean;
  showBadges: boolean;
  badgeLabels: boolean;
  avatarShape: AvatarShape;
  avatarScale: number;
  /** 100 = cover, higher zooms into the photo. */
  avatarZoom: number;
  /** Focal point, percent of the avatar box. */
  avatarX: number;
  avatarY: number;
  avatarRing: AvatarRing;
  avatarRingHue: number;
  avatarRingSpeed: number;
  /** "", http url or idb:<key> — a transparent png/gif drawn around the avatar. */
  avatarFrame: string;
  /** Percent of the avatar box; over 100 lets the frame hang past the photo. */
  avatarFrameScale: number;
  /** Seconds per turn, 0 keeps it still. */
  avatarFrameSpin: number;
  /** Draw the frame under the photo instead of over it. */
  avatarFrameBehind: boolean;
  avatarHalo: boolean;
  avatarOnline: boolean;
  nameScale: number;
  cardWidth: number;

  // — graphic extras —
  cardBorder: CardBorderMode;
  cardBorderWidth: number;
  cardBorderSpeed: number;
  cardBorderHue: number;
  cardBorderOpacity: number;
  magnet: boolean;
  magnetStrength: number;
  linkPreviews: boolean;
  /** Decoration pinned to the background, behind the card. */
  stickers: Sticker[];

  // — color & backdrop —
  colorIntensity: number;
  gradientMotion: boolean;
  bgDim: number;
  bgBlur: number;
  bgSaturation: number;
  bgSpeed: number;
  bgPaused: boolean;
  vignette: boolean;
  fxIntensity: number;

  // — player —
  playerStyle: PlayerStyle;
  playerCorner: PlayerCorner;
  /** Free placement, percent of the viewport (5–95). */
  playerX: number;
  playerY: number;
  playerAutoplay: boolean;
  playerVolume: number;
  playerLoop: boolean;
  playerBars: boolean;
  playerTime: boolean;
  /** Long track names slide across instead of being cut. */
  playerTitleScroll: boolean;
  playOpacity: number;
  playBlur: number;
  /** -1 = follow the palette hues. */
  playHue: number;
  audioReact: boolean;
  audioReactStrength: number;

  // — page & motion —
  pageTitle: string;
  faviconEmoji: string;
  enterEffect: EnterEffect;
  enterDuration: number;
  /** Entrance animation for the card's text. */
  textAnim: TextAnim;
  textAnimTarget: TextAnimTarget;
  /** Ms per character for `type`, base beat for the others. */
  textAnimSpeed: number;
  /** Opt-in location line; both empty means it never renders. */
  showLocation: boolean;
  locationCity: string;
  locationCountry: string;
  /** Opt-in live clock. Empty timezone follows the visitor's browser. */
  showTime: boolean;
  timezone: string;
  /** Stats row, its own line, or a rounded chip. */
  locationDisplay: LocationDisplay;
  locationIcon: boolean;
  /** Shown instead of the pin when set. */
  locationEmoji: string;
  /** Optional words before the place, e.g. "based in". */
  locationPrefix: string;
  /** Percent scale for the block/pill line. */
  locationScale: number;
  intro: boolean;
  clickFx: ClickFx;
  cursorTrail: CursorTrail;
  cursorTrailHue: number;
  cursorTrailSize: number;
  cursorDot: boolean;

  // — click to enter gate —
  gateText: string;
  gateTextSize: number;
  gateGlow: number;
  gateDim: number;
  gateBlur: number;
  gateBar: boolean;
};

export const STORAGE_KEY = "biax:profile:v1";
export const VIDEO_PRESET = "/media/bg-night.mp4";
export const TRACK_PRESET = "/media/demo-track.mp3";
/** Limits live in `lib/media-kinds.ts` so the upload route enforces the same. */
export const MAX_UPLOAD_MB = MEDIA_KINDS.image.maxMb;
export const MAX_VIDEO_MB = MEDIA_KINDS.video.maxMb;

export const PALETTES = [
  { name: "ice", hueA: 195, hueB: 255 },
  { name: "sky", hueA: 210, hueB: 190 },
  { name: "ocean", hueA: 205, hueB: 265 },
  { name: "night", hueA: 230, hueB: 260 },
  { name: "aqua", hueA: 175, hueB: 200 },
  { name: "mint", hueA: 85, hueB: 160 },
  { name: "lime", hueA: 120, hueB: 170 },
  { name: "forest", hueA: 140, hueB: 175 },
  { name: "gold", hueA: 45, hueB: 75 },
  { name: "sunset", hueA: 25, hueB: 60 },
  { name: "wine", hueA: 345, hueB: 10 },
  { name: "rose", hueA: 350, hueB: 20 },
];

export const LAYOUTS: { id: CardLayout; name: string; hint: string }[] = [
  { id: "classic", name: "classic", hint: "avatar, bio, player, links" },
  { id: "compact", name: "compact", hint: "just the essentials" },
  { id: "showcase", name: "showcase", hint: "big avatar, row links" },
  { id: "projects", name: "projects", hint: "blocks instead of pills" },
  { id: "terminal", name: "terminal", hint: "mono prompt, command links" },
  { id: "poster", name: "poster", hint: "oversized name, link grid" },
  { id: "split", name: "split", hint: "identity left, content right" },
  { id: "bento", name: "bento", hint: "grid of profile tiles" },
  { id: "duo", name: "duo", hint: "two stacked panels" },
  { id: "ticket", name: "ticket", hint: "stub with a perforated divider" },
  { id: "cover", name: "cover", hint: "full photo band on top" },
  { id: "canvas", name: "canvas", hint: "photo fills the whole card" },
  { id: "polaroid", name: "polaroid", hint: "framed photo, caption below" },
  { id: "magazine", name: "magazine", hint: "editorial photo split" },
  { id: "wall", name: "wall", hint: "nothing but links, edge to edge" },
  { id: "rail", name: "rail", hint: "sidebar on the left, links on the right" },
  { id: "text", name: "text", hint: "no boxes, just words" },
];

/**
 * Layouts that leave the single centred card behind: the stage gives them the
 * full page width and the card surface turns off, so the page is built from
 * several independent panels instead of one block.
 */
export function isSpreadLayout(layout: CardLayout | undefined) {
  return layout === "wall" || layout === "rail";
}

/**
 * Layouts that draw no card surface at all. `text` still keeps the card width,
 * but the page is literally just words on the background.
 */
export function isBareLayout(layout: CardLayout | undefined) {
  return isSpreadLayout(layout) || layout === "text";
}

export const CURSORS: { id: CursorMode; name: string; hint: string }[] = [
  { id: "glow", name: "glow", hint: "soft light follows you" },
  { id: "ring", name: "ring", hint: "two rings with lag" },
  { id: "spotlight", name: "spotlight", hint: "big bright halo" },
  { id: "none", name: "none", hint: "no cursor effect" },
];

export const CARD_STYLES: { id: CardStyle; name: string; hint: string }[] = [
  { id: "glass", name: "glass", hint: "frosted, translucent" },
  { id: "solid", name: "solid", hint: "dark and opaque" },
  { id: "outline", name: "outline", hint: "border only" },
  { id: "minimal", name: "minimal", hint: "almost invisible" },
];

export const PROFILE_FONTS: { id: ProfileFont; name: string; hint: string }[] = [
  { id: "display", name: "fredoka", hint: "round and friendly" },
  { id: "sans", name: "nunito", hint: "clean and readable" },
  { id: "mono", name: "jetbrains", hint: "terminal energy" },
  { id: "custom", name: "custom", hint: "upload your own" },
];

export const NAME_EFFECTS: { id: NameEffect; name: string; hint: string }[] = [
  { id: "plain", name: "plain", hint: "no effect" },
  { id: "gradient", name: "gradient", hint: "ice gradient fill" },
  { id: "glow", name: "glow", hint: "soft neon halo" },
  { id: "glitch", name: "glitch", hint: "rgb split jitter" },
  { id: "shine", name: "shine", hint: "moving light sweep" },
];

export const TEXT_ANIMS: { id: TextAnim; name: string; hint: string }[] = [
  { id: "none", name: "off", hint: "text just appears" },
  { id: "type", name: "typing", hint: "letters land one by one" },
  { id: "fade", name: "fade in", hint: "softly fades up" },
  { id: "rise", name: "rise", hint: "slides up from below" },
  { id: "blur", name: "focus", hint: "sharpens out of a blur" },
  { id: "word", name: "word by word", hint: "each word pops in" },
];

export const BG_EFFECTS: { id: BackgroundEffect; name: string; hint: string }[] = [
  { id: "none", name: "none", hint: "clean background" },
  { id: "stars", name: "stars", hint: "slow drifting dots" },
  { id: "grid", name: "grid", hint: "faint blueprint lines" },
  { id: "noise", name: "noise", hint: "subtle film grain" },
  { id: "orbs", name: "orbs", hint: "big blurred lights" },
];

export const LINK_STYLES: { id: LinkStyle; name: string; hint: string }[] = [
  { id: "auto", name: "auto", hint: "follows the preset" },
  { id: "pill", name: "pills", hint: "compact and round" },
  { id: "row", name: "rows", hint: "full width with arrow" },
  { id: "block", name: "blocks", hint: "title and address" },
  { id: "grid", name: "grid", hint: "two columns" },
  { id: "tiles", name: "tiles", hint: "wide tiles that fill the row" },
  { id: "icon", name: "icons", hint: "no labels" },
];

export const LINK_HOVERS: { id: LinkHover; name: string; hint: string }[] = [
  { id: "none", name: "none", hint: "keep the preset's own hover" },
  { id: "lift", name: "lift", hint: "links rise under the cursor" },
  { id: "glow", name: "glow", hint: "a soft halo in your colour" },
  { id: "underline", name: "underline", hint: "a line under the label" },
];

export const AVATAR_SHAPES: { id: AvatarShape; name: string }[] = [
  { id: "circle", name: "circle" },
  { id: "squircle", name: "squircle" },
  { id: "square", name: "square" },
  { id: "blob", name: "blob" },
  { id: "hex", name: "hexagon" },
  { id: "arch", name: "arch" },
];

export const PLAYER_STYLES: { id: PlayerStyle; name: string; hint: string }[] = [
  { id: "full", name: "full", hint: "cover bar with a scrubber" },
  { id: "compact", name: "compact", hint: "one line, small controls" },
  { id: "vinyl", name: "vinyl", hint: "spinning record" },
];

export const PLAYER_CORNERS: {
  id: PlayerCorner;
  name: string;
  hint: string;
}[] = [
  { id: "none", name: "in card", hint: "inside the profile card" },
  { id: "free", name: "free", hint: "drag it anywhere" },
  { id: "top-left", name: "top left", hint: "floating in the corner" },
  { id: "top-right", name: "top right", hint: "floating in the corner" },
  { id: "bottom-left", name: "bottom left", hint: "floating in the corner" },
  { id: "bottom-right", name: "bottom right", hint: "floating in the corner" },
];

export const ENTER_EFFECTS: { id: EnterEffect; name: string; hint: string }[] = [
  { id: "none", name: "none", hint: "appear instantly" },
  { id: "fade", name: "fade", hint: "soft fade in" },
  { id: "slide", name: "slide", hint: "rise from below" },
  { id: "scale", name: "scale", hint: "zoom in gently" },
  { id: "blur", name: "blur", hint: "focus into place" },
];

export const CLICK_FX: { id: ClickFx; name: string; hint: string }[] = [
  { id: "none", name: "none", hint: "no click effect" },
  { id: "spark", name: "spark", hint: "little light burst" },
  { id: "ripple", name: "ripple", hint: "expanding ring" },
  { id: "hearts", name: "hearts", hint: "floating little hearts" },
];

export const CARD_BORDERS: {
  id: CardBorderMode;
  name: string;
  hint: string;
}[] = [
  { id: "off", name: "off", hint: "plain edge" },
  { id: "hover", name: "on hover", hint: "lights up when the cursor is near" },
  { id: "always", name: "always", hint: "keep the light running" },
];

export const AVATAR_RINGS: { id: AvatarRing; name: string; hint: string }[] = [
  { id: "none", name: "none", hint: "bare avatar" },
  { id: "dashed", name: "dashed", hint: "thin rotating dashes" },
  { id: "double", name: "double", hint: "two stacked rings" },
  { id: "orbit", name: "orbit", hint: "ring with orbiting dots" },
  { id: "neon", name: "neon", hint: "solid line with a glow" },
  { id: "sweep", name: "sweep", hint: "gradient arc chasing the circle" },
  { id: "pulse", name: "pulse", hint: "rings that ripple outward" },
  { id: "triple", name: "triple", hint: "three rings at different speeds" },
  { id: "sparkle", name: "sparkle", hint: "twinkling stars around it" },
  { id: "corners", name: "corners", hint: "photo-style corner brackets" },
  {
    id: "custom",
    name: "your frame",
    hint: "upload a transparent png or gif",
  },
];

export const CURSOR_TRAILS: {
  id: CursorTrail;
  name: string;
  hint: string;
}[] = [
  { id: "none", name: "none", hint: "no trail" },
  { id: "sparkle", name: "sparkle", hint: "glowing specks" },
  { id: "stars", name: "stars", hint: "tiny four-point stars" },
  { id: "smoke", name: "smoke", hint: "soft drifting puffs" },
];

/** Team tags are lowercase, short and admin-issued. */
export const TEAM_TAG_RE = /^[a-z0-9-]{1,20}$/;

/** Holding any team tag makes the owner eligible for the blue check. */
export function hasTeamTag(profile: Pick<BiaProfile, "teamTags">): boolean {
  return Array.isArray(profile.teamTags) && profile.teamTags.length > 0;
}

export const ADDRESS_STYLES: {
  id: AddressStyle;
  name: string;
  hint: string;
}[] = [
  { id: "plain", name: "plain", hint: "matches the footer text" },
  { id: "mono", name: "mono", hint: "address-like" },
  { id: "pills", name: "pills", hint: "one chip per address" },
  { id: "accent", name: "accent", hint: "highlighted" },
];

export const ADDRESS_LAYOUTS: {
  id: AddressLayout;
  name: string;
  hint: string;
}[] = [
  { id: "inline", name: "one line", hint: "addresses separated by a dot" },
  { id: "stacked", name: "stacked", hint: "one address per line" },
];

export const ICON_OPTIONS: IconName[] = [
  "tiktok",
  "youtube",
  "twitch",
  "x",
  "discord",
  "spotify",
  "soundcloud",
  "telegram",
  "github",
  "npm",
  "behance",
  "vk",
  "boosty",
  "patreon",
  "globe",
  "mail",
  "namemc",
  "modrinth",
  "curseforge",
  "spigotmc",
  "steam",
  "roblox",
  "itchio",
  "epicgames",
  "battlenet",
  "riotgames",
  "artstation",
  "deviantart",
  "dribbble",
  "unsplash",
  "facebook",
  "reddit",
  "bluesky",
  "threads",
  "mastodon",
  "pinterest",
  "snapchat",
  "kick",
  "vimeo",
  "tumblr",
  "flickr",
  "applemusic",
  "deezer",
  "bandcamp",
  "youtubemusic",
  "kofi",
  "donationalerts",
];

/**
 * One card-width scale for the editor slider and the public page. The upper
 * bound is intentionally generous: the stage grows to fit the card, so on a
 * wide monitor a page can fill most of the screen. Reaching past ~1600 only
 * leaves the card thin on screens that can show it.
 */
export const CARD_WIDTH_MIN = 380;
export const CARD_WIDTH_MAX = 1600;

export const DEFAULT_PROFILE: BiaProfile = {
  handle: "you",
  cardHandles: ["you"],
  addressPrefix: "r1x.lol/",
  headerNick: "",
  addressStyle: "mono",
  addressLayout: "inline",
  name: "YOUR NAME",
  role: "creator",
  bio: "one link for everything you do",
  hueA: 195,
  hueB: 255,
  background: VIDEO_PRESET,
  mediaType: "video",
  avatar: "",
  photo: "",
  photoFit: "cover",
  photoZoom: 100,
  photoX: 50,
  photoY: 50,
  trackTitle: "night drive — demo loop",
  trackUrl: TRACK_PRESET,
  showPlayer: true,
  playerHidden: false,
  views: 0,
  links: [
    { id: "l1", label: "tiktok", url: "https://tiktok.com", icon: "tiktok" },
    { id: "l2", label: "youtube", url: "https://youtube.com", icon: "youtube" },
    { id: "l3", label: "telegram", url: "https://t.me", icon: "telegram" },
    { id: "l4", label: "behance", url: "https://behance.net", icon: "behance" },
  ],
  layout: "classic",
  cursor: "glow",
  tilt: true,
  tiltStrength: 9,
  card: "glass",
  cardRadius: 32,
  cardGlow: true,
  font: "display",
  customFont: "",
  customFontName: "",
  nameEffect: "plain",
  bgEffect: "none",
  showViews: true,
  pinnedBadges: [],
  grantedBadges: [],
  teamTags: [],
  hideVerified: false,
  brandingRemoved: false,
  brandingRemovedAt: null,
  proUntil: null,

  linkStyle: "auto",
  linkHover: "none",
  nameHue: -1,
  linkHue: -1,
  bioHue: -1,
  cursorHue: -1,
  cursorOpacity: 100,
  cursorSize: 100,
  cursorBlur: 0,
  showAvatar: true,
  showRole: true,
  showBio: true,
  showStats: true,
  showBadges: true,
  badgeLabels: true,
  avatarShape: "circle",
  avatarScale: 1,
  avatarZoom: 100,
  avatarX: 50,
  avatarY: 50,
  avatarRing: "none",
  avatarRingHue: -1,
  avatarRingSpeed: 8,
  avatarFrame: "",
  avatarFrameScale: 130,
  avatarFrameSpin: 0,
  avatarFrameBehind: false,
  avatarHalo: false,
  avatarOnline: false,
  nameScale: 1,
  cardWidth: 600,

  cardBorder: "off",
  cardBorderWidth: 2,
  cardBorderSpeed: 6,
  cardBorderHue: -1,
  cardBorderOpacity: 80,
  magnet: false,
  magnetStrength: 8,
  linkPreviews: false,
  stickers: [],

  colorIntensity: 70,
  gradientMotion: true,
  bgDim: 45,
  bgBlur: 0,
  bgSaturation: 100,
  bgSpeed: 1,
  bgPaused: false,
  vignette: false,
  fxIntensity: 100,

  playerStyle: "full",
  playerCorner: "none",
  playerX: 82,
  playerY: 84,
  playerAutoplay: false,
  playerVolume: 70,
  playerLoop: true,
  playerBars: true,
  playerTime: true,
  playerTitleScroll: false,
  playOpacity: 100,
  playBlur: 0,
  playHue: -1,
  audioReact: false,
  audioReactStrength: 100,

  pageTitle: "",
  faviconEmoji: "",
  enterEffect: "fade",
  enterDuration: 700,
  textAnim: "none",
  textAnimTarget: "bio",
  textAnimSpeed: 45,
  showLocation: false,
  locationCity: "",
  locationCountry: "",
  showTime: false,
  timezone: "",
  locationDisplay: "stats",
  locationIcon: true,
  locationEmoji: "",
  locationPrefix: "",
  locationScale: 100,
  intro: false,
  clickFx: "none",
  cursorTrail: "none",
  cursorTrailHue: -1,
  cursorTrailSize: 100,
  cursorDot: false,

  gateText: "click to enter...",
  gateTextSize: 30,
  gateGlow: 50,
  gateDim: 96,
  gateBlur: 0,
  gateBar: true,
};

/** Merge saved/partial data with defaults so older localStorage payloads keep working. */
export function mergeProfile(raw: unknown): BiaProfile {
  if (!raw || typeof raw !== "object") return DEFAULT_PROFILE;

  const value = raw as Partial<BiaProfile>;
  const merged = { ...DEFAULT_PROFILE, ...value };
  const number = (input: unknown, fallback: number) =>
    Number.isFinite(input) ? (input as number) : fallback;
  const bounded = (input: unknown, fallback: number, min: number, max: number) =>
    Math.min(max, Math.max(min, number(input, fallback)));
  /** -1 means "follow the palette"; anything else is a real hue. */
  const hue = (input: unknown) => {
    const next = number(input, -1);
    return next >= 0 ? Math.round(next) % 360 : -1;
  };
  const photoFit: PhotoFit =
    value.photoFit === "contain" ? "contain" : "cover";
  // Stickers arrive from localStorage drafts and old jsonb payloads alike, so
  // every field is clamped here instead of trusting what the editor wrote.
  const stickers: Sticker[] = (Array.isArray(value.stickers) ? value.stickers : [])
    .map((raw, index) => {
      const item = (raw ?? {}) as Partial<Sticker>;
      return {
        id:
          typeof item.id === "string" && item.id
            ? item.id
            : `sticker-${index}`,
        src: typeof item.src === "string" ? item.src : "",
        x: bounded(item.x, 50, 0, 100),
        y: bounded(item.y, 50, 0, 100),
        size: bounded(item.size, 120, 40, 320),
        rotate: bounded(item.rotate, 0, -45, 45),
        opacity: bounded(item.opacity, 100, 10, 100),
        float: item.float === true,
      };
    })
    .filter((item) => item.src)
    .slice(0, MAX_STICKERS);
  const textAnim: TextAnim = TEXT_ANIMS.some(
    (item) => item.id === value.textAnim,
  )
    ? (value.textAnim as TextAnim)
    : "none";

  return {
    ...merged,
    // A payload without the field predates address selection: keep showing the
    // primary handle. An explicit [] means the owner chose to hide it.
    cardHandles: Array.isArray(value.cardHandles)
      ? value.cardHandles
          .filter((handle): handle is string => typeof handle === "string")
          .slice(0, 3)
      : [typeof value.handle === "string" && value.handle
          ? value.handle
          : DEFAULT_PROFILE.handle],
    addressPrefix:
      typeof value.addressPrefix === "string"
        ? value.addressPrefix.slice(0, 24)
        : DEFAULT_PROFILE.addressPrefix,
    // A label, not a claim: keep it handle-shaped so it cannot smuggle a URL
    // or a space into the pill.
    headerNick:
      typeof value.headerNick === "string"
        ? value.headerNick
            .toLowerCase()
            .replace(/[^a-z0-9-]/g, "")
            .slice(0, 20)
        : DEFAULT_PROFILE.headerNick,
    addressStyle: ADDRESS_STYLES.some((style) => style.id === value.addressStyle)
      ? value.addressStyle!
      : DEFAULT_PROFILE.addressStyle,
    addressLayout:
      value.addressLayout === "stacked" ? "stacked" : DEFAULT_PROFILE.addressLayout,
    links: (Array.isArray(value.links) ? value.links : DEFAULT_PROFILE.links)
      .map((link) => ({
        ...link,
        // Drop icons removed from the picker instead of rendering a blank
        // select. Older saved payloads may still name a retired brand.
        icon: ICON_OPTIONS.includes(link.icon) ? link.icon : "globe",
        iconImage:
          typeof link.iconImage === "string" ? link.iconImage : "",
        group: typeof link.group === "string" ? link.group.slice(0, 24) : "",
        featured: link.featured === true,
      }))
      // Only ever one featured link: stale payloads may carry several.
      .map((link, index, all) => ({
        ...link,
        featured: all.findIndex((item) => item.featured) === index && link.featured,
      })),
    views: Number.isFinite(value.views) ? value.views! : DEFAULT_PROFILE.views,
    linkHover: LINK_HOVERS.some((item) => item.id === value.linkHover)
      ? value.linkHover!
      : DEFAULT_PROFILE.linkHover,
    // The palette is also read by the landing query with an ::int cast, so a
    // string here would break the live feed for everyone. Keep it numeric.
    hueA: Math.round(
      bounded(value.hueA, DEFAULT_PROFILE.hueA, 0, 360),
    ),
    hueB: Math.round(
      bounded(value.hueB, DEFAULT_PROFILE.hueB, 0, 360),
    ),
    nameHue: hue(value.nameHue),
    linkHue: hue(value.linkHue),
    bioHue: hue(value.bioHue),
    cardRadius: Number.isFinite(value.cardRadius)
      ? value.cardRadius!
      : DEFAULT_PROFILE.cardRadius,
    // Defaults on: older payloads keep the look they were saved with.
    cardGlow: value.cardGlow !== false,
    pinnedBadges: Array.isArray(value.pinnedBadges)
      ? value.pinnedBadges
      : DEFAULT_PROFILE.pinnedBadges,
    grantedBadges: Array.isArray(value.grantedBadges)
      ? value.grantedBadges.filter(
          (id): id is string => typeof id === "string",
        )
      : DEFAULT_PROFILE.grantedBadges,
    teamTags: Array.isArray(value.teamTags)
      ? value.teamTags
          .filter(
            (tag): tag is string =>
              typeof tag === "string" && TEAM_TAG_RE.test(tag),
          )
          .slice(0, 12)
      : DEFAULT_PROFILE.teamTags,
    // The mark is on by default once a tag exists; the owner can hide it.
    hideVerified: value.hideVerified === true,
    // A shop purchase: only an explicit true counts, and only the shop action
    // writes it. A stale editor draft can never un-buy it.
    brandingRemoved: value.brandingRemoved === true,
    brandingRemovedAt:
      typeof value.brandingRemovedAt === "string"
        ? value.brandingRemovedAt
        : null,
    // Paid time is written by the shop only. A value that does not parse as a
    // date is dropped rather than trusted, otherwise it would freeze the badge.
    proUntil:
      typeof value.proUntil === "string" &&
      Number.isFinite(Date.parse(value.proUntil))
        ? value.proUntil
        : null,
    customFont:
      typeof value.customFont === "string"
        ? value.customFont
        : DEFAULT_PROFILE.customFont,
    customFontName:
      typeof value.customFontName === "string"
        ? value.customFontName
        : DEFAULT_PROFILE.customFontName,
    photo:
      typeof value.photo === "string" ? value.photo : DEFAULT_PROFILE.photo,
    photoFit,
    photoZoom: number(value.photoZoom, DEFAULT_PROFILE.photoZoom),
    photoX: number(value.photoX, DEFAULT_PROFILE.photoX),
    photoY: number(value.photoY, DEFAULT_PROFILE.photoY),
    avatarScale: number(value.avatarScale, DEFAULT_PROFILE.avatarScale),
    avatarZoom: number(value.avatarZoom, DEFAULT_PROFILE.avatarZoom),
    avatarX: number(value.avatarX, DEFAULT_PROFILE.avatarX),
    avatarY: number(value.avatarY, DEFAULT_PROFILE.avatarY),
    avatarRingHue: number(value.avatarRingHue, DEFAULT_PROFILE.avatarRingHue),
    avatarRingSpeed: number(
      value.avatarRingSpeed,
      DEFAULT_PROFILE.avatarRingSpeed,
    ),
    avatarFrame:
      typeof value.avatarFrame === "string" ? value.avatarFrame : "",
    avatarFrameScale: bounded(
      value.avatarFrameScale,
      DEFAULT_PROFILE.avatarFrameScale,
      80,
      220,
    ),
    avatarFrameSpin: bounded(
      value.avatarFrameSpin,
      DEFAULT_PROFILE.avatarFrameSpin,
      0,
      60,
    ),
    avatarFrameBehind: value.avatarFrameBehind === true,
    cardBorderWidth: number(
      value.cardBorderWidth,
      DEFAULT_PROFILE.cardBorderWidth,
    ),
    cardBorderSpeed: number(
      value.cardBorderSpeed,
      DEFAULT_PROFILE.cardBorderSpeed,
    ),
    cardBorderHue: number(value.cardBorderHue, DEFAULT_PROFILE.cardBorderHue),
    cardBorderOpacity: number(
      value.cardBorderOpacity,
      DEFAULT_PROFILE.cardBorderOpacity,
    ),
    magnetStrength: number(
      value.magnetStrength,
      DEFAULT_PROFILE.magnetStrength,
    ),
    audioReactStrength: number(
      value.audioReactStrength,
      DEFAULT_PROFILE.audioReactStrength,
    ),
    cursorTrailHue: number(
      value.cursorTrailHue,
      DEFAULT_PROFILE.cursorTrailHue,
    ),
    cursorTrailSize: number(
      value.cursorTrailSize,
      DEFAULT_PROFILE.cursorTrailSize,
    ),
    cursorHue: number(value.cursorHue, DEFAULT_PROFILE.cursorHue),
    cursorOpacity: number(value.cursorOpacity, DEFAULT_PROFILE.cursorOpacity),
    cursorSize: number(value.cursorSize, DEFAULT_PROFILE.cursorSize),
    cursorBlur: number(value.cursorBlur, DEFAULT_PROFILE.cursorBlur),
    nameScale: number(value.nameScale, DEFAULT_PROFILE.nameScale),
    cardWidth: number(value.cardWidth, DEFAULT_PROFILE.cardWidth),
    colorIntensity: number(
      value.colorIntensity,
      DEFAULT_PROFILE.colorIntensity,
    ),
    bgDim: number(value.bgDim, DEFAULT_PROFILE.bgDim),
    bgBlur: number(value.bgBlur, DEFAULT_PROFILE.bgBlur),
    bgSaturation: number(value.bgSaturation, DEFAULT_PROFILE.bgSaturation),
    bgSpeed: number(value.bgSpeed, DEFAULT_PROFILE.bgSpeed),
    fxIntensity: number(value.fxIntensity, DEFAULT_PROFILE.fxIntensity),
    playerVolume: number(value.playerVolume, DEFAULT_PROFILE.playerVolume),
    // Older payloads predate the hidden-player switch: only an explicit true
    // hides the chrome, everything else keeps the visible player.
    playerHidden: value.playerHidden === true,
    playerX: number(value.playerX, DEFAULT_PROFILE.playerX),
    playerY: number(value.playerY, DEFAULT_PROFILE.playerY),
    playOpacity: number(value.playOpacity, DEFAULT_PROFILE.playOpacity),
    playBlur: number(value.playBlur, DEFAULT_PROFILE.playBlur),
    playHue: number(value.playHue, DEFAULT_PROFILE.playHue),
    enterDuration: number(value.enterDuration, DEFAULT_PROFILE.enterDuration),
    pageTitle:
      typeof value.pageTitle === "string"
        ? value.pageTitle
        : DEFAULT_PROFILE.pageTitle,
    faviconEmoji:
      typeof value.faviconEmoji === "string"
        ? value.faviconEmoji
        : DEFAULT_PROFILE.faviconEmoji,
    gateText:
      typeof value.gateText === "string"
        ? value.gateText
        : DEFAULT_PROFILE.gateText,
    stickers,
    textAnim,
    textAnimTarget: value.textAnimTarget === "all" ? "all" : "bio",
    textAnimSpeed: bounded(
      value.textAnimSpeed,
      DEFAULT_PROFILE.textAnimSpeed,
      20,
      140,
    ),
    showLocation: value.showLocation === true,
    locationCity:
      typeof value.locationCity === "string" ? value.locationCity : "",
    locationCountry:
      typeof value.locationCountry === "string" ? value.locationCountry : "",
    showTime: value.showTime === true,
    timezone: typeof value.timezone === "string" ? value.timezone : "",
    locationDisplay:
      value.locationDisplay === "block" || value.locationDisplay === "pill"
        ? value.locationDisplay
        : "stats",
    // Defaults to on: a pin is what makes the line read as a place.
    locationIcon: value.locationIcon !== false,
    locationEmoji:
      typeof value.locationEmoji === "string"
        ? value.locationEmoji.slice(0, 8)
        : "",
    locationPrefix:
      typeof value.locationPrefix === "string"
        ? value.locationPrefix.slice(0, 24)
        : "",
    locationScale: bounded(value.locationScale, 100, 90, 150),
    gateTextSize: number(value.gateTextSize, DEFAULT_PROFILE.gateTextSize),
    gateGlow: number(value.gateGlow, DEFAULT_PROFILE.gateGlow),
    gateDim: number(value.gateDim, DEFAULT_PROFILE.gateDim),
    gateBlur: number(value.gateBlur, DEFAULT_PROFILE.gateBlur),
  };
}

export function toBiaProfile(demo: DemoProfile): BiaProfile {
  return {
    ...DEFAULT_PROFILE,
    handle: demo.slug,
    cardHandles: [demo.slug],
    name: demo.name,
    role: demo.role,
    bio: demo.bio,
    avatar: demo.avatar ?? "",
    hueA: demo.hueA,
    hueB: demo.hueB,
    background: demo.slug === "mila" ? VIDEO_PRESET : "",
    mediaType: demo.slug === "mila" ? "video" : "",
    trackTitle: demo.slug === "mila" ? DEFAULT_PROFILE.trackTitle : "",
    trackUrl: demo.slug === "mila" ? TRACK_PRESET : "",
    views: demo.views,
    links: demo.links.map((link, index) => ({
      id: `${demo.slug}-${index}`,
      label: link.label,
      url: link.href,
      icon: link.icon,
    })),
  };
}

/** Text shown for an address in the card footer and the intro curtain. */
export function addressText(
  profile: Pick<BiaProfile, "addressPrefix">,
  handle: string,
): string {
  const prefix =
    typeof profile.addressPrefix === "string" ? profile.addressPrefix : "r1x.lol/";
  return `${prefix}${handle}`;
}

export function formatViews(views: number): string {
  if (views >= 1_000_000) return `${(views / 1_000_000).toFixed(1)}M`;
  if (views >= 1_000) return `${(views / 1_000).toFixed(1)}K`;
  return String(views);
}

/**
 * Paid access is a timestamp, not a boolean. Reading it is the only expiry
 * check in the app: nothing schedules a job, and a lapsed subscription simply
 * stops being true on the next render.
 */
export function hasPro(profile: Pick<BiaProfile, "proUntil">): boolean {
  if (!profile.proUntil) return false;
  const until = Date.parse(profile.proUntil);
  return Number.isFinite(until) && until > Date.now();
}

/**
 * The "made with r1x.lol" line disappears for a one-time purchase forever, and
 * while pro is active. Both live in the same check so the card, the editor and
 * the shop cannot disagree about it.
 */
export function isBrandingHidden(
  profile: Pick<BiaProfile, "brandingRemoved" | "proUntil">,
): boolean {
  return profile.brandingRemoved === true || hasPro(profile);
}
