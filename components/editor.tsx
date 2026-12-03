"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { BrandMark } from "@/components/brand-mark";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  CircleDashed,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  GripVertical,
  Image as ImageIcon,
  Link2,
  Lock,
  Menu,
  Music,
  Palette,
  Plus,
  ShoppingBag,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import { AccountMenu } from "@/components/account-menu";
import { Avatar } from "@/components/avatar";
import { BadgeIcon } from "@/components/badge-icon";
import { ClickFxLayer } from "@/components/click-fx";
import { CursorFx } from "@/components/cursor-fx";
import { CursorDot, CursorTrailLayer } from "@/components/cursor-trail";
import { ProfileBackground } from "@/components/profile-background";
import { StickerLayer, StickerThumb } from "@/components/stickers";
import { CardPhoto, ProfileCard } from "@/components/profile-card";
import { LinkIcon } from "@/components/link-icon";
import { useLocale, useTr } from "@/components/locale-provider";
import { PlayerDock } from "@/components/player-dock";
import { Preferences } from "@/components/preferences";
import {
  BADGES,
  earnedBadges,
  hasVerification,
  pinnedBadgeLimit,
  verificationLabels,
} from "@/lib/badges";
import { AUDIO_ACCEPT, isAudioFile } from "@/lib/audio";
import { LOOKS, type LookPreset } from "@/lib/looks";
import { getDemo, type IconName } from "@/lib/demos";
import { FONT_ACCEPT, isFontFile } from "@/lib/fonts";
import {
  addHandleAction,
  removeHandleAction,
  saveProfileAction,
} from "@/lib/profile-actions";
import {
  checkUsername,
  inspectUsername,
  MAX_HANDLES,
  normalizeUsername,
  type UsernameStatus,
} from "@/lib/username";
import {
  checkFileSize,
  deleteMedia,
  deleteStoredMedia,
  getMediaBlob,
  guessMediaType,
  putMedia,
  uploadMedia,
} from "@/lib/media";
import {
  extFromMime,
  isDeviceMedia,
  isStoredMedia,
  maxUploadMb,
  type MediaKind,
} from "@/lib/media-kinds";
import {
  ADDRESS_LAYOUTS,
  ADDRESS_STYLES,
  addressText,
  AVATAR_RINGS,
  AVATAR_SHAPES,
  BG_EFFECTS,
  CARD_BORDERS,
  CARD_STYLES,
  CLICK_FX,
  CURSORS,
  CURSOR_TRAILS,
  DEFAULT_PROFILE,
  ENTER_EFFECTS,
  CARD_WIDTH_MAX,
  CARD_WIDTH_MIN,
  ICON_OPTIONS,
  isSpreadLayout,
  LAYOUTS,
  LINK_HOVERS,
  LINK_STYLES,
  hasPro,
  MAX_STICKERS,
  NAME_EFFECTS,
  PALETTES,
  PLAYER_CORNERS,
  PLAYER_STYLES,
  PROFILE_FONTS,
  STORAGE_KEY,
  TEXT_ANIMS,
  TRACK_PRESET,
  VIDEO_PRESET,
  mergeProfile,
  type BiaProfile,
  type CardLayout,
  type CursorMode,
  type PlayerCorner,
  type ProfileLink,
} from "@/lib/profile";

const TABS = [
  { id: "basics", label: "basics", icon: User },
  { id: "colors", label: "colors", icon: Palette },
  { id: "background", label: "background", icon: ImageIcon },
  { id: "player", label: "player", icon: Music },
  { id: "links", label: "links", icon: Link2 },
  { id: "card", label: "card", icon: Square },
  { id: "badges", label: "badges", icon: Award },
  { id: "page", label: "page", icon: FileText },
] as const;

type Tab = (typeof TABS)[number]["id"];

const inputClass =
  "w-full rounded-[12px] border border-line bg-white/5 px-3.5 py-2.5 text-[15px] text-ink outline-none transition-colors duration-200 placeholder:text-faint focus:border-accent/50 focus:bg-white/10";

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  const t = useTr();
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[13px] text-muted">{t(label)}</span>
      {children}
    </label>
  );
}

function Switch({
  label,
  hint,
  checked,
  disabled = false,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  const t = useTr();
  return (
    <label
      className={`flex items-center justify-between gap-4 rounded-[16px] border border-line bg-white/5 p-4 ${
        disabled ? "pointer-events-none opacity-40" : "cursor-pointer"
      }`}
    >
      <span>
        <span className="block text-[14px] font-medium">{t(label)}</span>
        {hint && (
          <span className="block text-[12.5px] text-faint">{t(hint)}</span>
        )}
      </span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="size-5 shrink-0 accent-[#87fbea]"
      />
    </label>
  );
}

function Range({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = "",
  disabled = false,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  const t = useTr();
  return (
    <div className={disabled ? "pointer-events-none opacity-40" : ""}>
      <div className="flex items-center justify-between text-[12.5px] text-muted">
        <span>{t(label)}</span>
        <span className="font-mono">
          {value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={t(label)}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 w-full accent-[#87fbea]"
      />
    </div>
  );
}

function LayoutPreview({ id }: { id: CardLayout }) {
  return (
    <div className="flex h-16 w-full items-center gap-1.5 rounded-[10px] border border-line bg-[#0b1220]/60 p-2">
      {id === "classic" && (
        <div className="flex w-full flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <span className="size-4 rounded-full bg-accent/50" />
            <span className="h-1 w-10 rounded-full bg-ink/30" />
          </div>
          <span className="h-1 w-full rounded-full bg-ink/15" />
          <span className="h-1 w-3/4 rounded-full bg-ink/15" />
          <div className="flex gap-1">
            <span className="h-2 w-6 rounded-full bg-ink/20" />
            <span className="h-2 w-6 rounded-full bg-ink/20" />
          </div>
        </div>
      )}
      {id === "compact" && (
        <div className="flex w-full flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            <span className="size-3 rounded-full bg-accent/50" />
            <span className="h-1 w-8 rounded-full bg-ink/30" />
          </div>
          <div className="flex gap-1">
            <span className="size-3 rounded-full bg-ink/20" />
            <span className="size-3 rounded-full bg-ink/20" />
            <span className="size-3 rounded-full bg-ink/20" />
            <span className="size-3 rounded-full bg-ink/20" />
          </div>
        </div>
      )}
      {id === "showcase" && (
        <div className="flex w-full flex-col items-center gap-1">
          <span className="size-6 rounded-full bg-accent/50" />
          <span className="h-1 w-10 rounded-full bg-ink/30" />
          <span className="h-1 w-14 rounded-full bg-ink/15" />
          <span className="h-2 w-full rounded-full bg-ink/10" />
        </div>
      )}
      {id === "projects" && (
        <div className="flex w-full flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <span className="size-3 rounded-full bg-accent/50" />
            <span className="h-1 w-8 rounded-full bg-ink/30" />
          </div>
          <span className="h-3 w-full rounded-[3px] bg-ink/15" />
          <span className="h-3 w-full rounded-[3px] bg-ink/15" />
        </div>
      )}
      {id === "terminal" && (
        <div className="flex w-full flex-col gap-1 font-mono">
          <span className="h-1 w-16 rounded-full bg-ink/25" />
          <span className="flex items-center gap-1">
            <span className="text-[9px] text-accent">→</span>
            <span className="h-1 w-12 rounded-full bg-ink/20" />
          </span>
          <span className="flex items-center gap-1">
            <span className="text-[9px] text-accent">→</span>
            <span className="h-1 w-10 rounded-full bg-ink/20" />
          </span>
          <span className="h-1 w-8 rounded-full bg-ink/15" />
        </div>
      )}
      {id === "poster" && (
        <div className="flex w-full items-start justify-between gap-2">
          <div className="flex flex-1 flex-col gap-1">
            <span className="h-2 w-16 rounded-full bg-ink/30" />
            <span className="h-1 w-10 rounded-full bg-ink/15" />
            <div className="mt-1 grid grid-cols-2 gap-1">
              <span className="h-2 rounded-[2px] bg-ink/15" />
              <span className="h-2 rounded-[2px] bg-ink/15" />
            </div>
          </div>
          <span className="size-6 rounded-full bg-accent/50" />
        </div>
      )}
      {id === "split" && (
        <div className="grid w-full grid-cols-2 gap-2">
          <div className="flex flex-col gap-1 border-r border-line pr-1.5">
            <span className="size-5 rounded-full bg-accent/50" />
            <span className="h-1 w-10 rounded-full bg-ink/30" />
            <span className="h-1 w-8 rounded-full bg-ink/15" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="h-1.5 w-full rounded-full bg-ink/20" />
            <span className="h-1.5 w-full rounded-full bg-ink/20" />
            <span className="h-1.5 w-2/3 rounded-full bg-ink/15" />
          </div>
        </div>
      )}
      {id === "bento" && (
        <div className="grid w-full grid-cols-2 gap-1">
          <span className="col-span-2 h-3 rounded-[3px] bg-ink/20" />
          <span className="h-4 rounded-[3px] bg-ink/15" />
          <span className="h-4 rounded-[3px] bg-ink/15" />
        </div>
      )}
      {id === "duo" && (
        <div className="flex w-full flex-col gap-1.5">
          <span className="h-4 w-full rounded-[4px] border border-line bg-ink/10" />
          <span className="h-5 w-full rounded-[4px] border border-line bg-ink/10" />
        </div>
      )}
      {id === "ticket" && (
        <div className="flex w-full flex-col gap-1">
          <div className="flex items-center gap-1">
            <span className="size-3 rounded-full bg-accent/50" />
            <span className="h-1 w-10 rounded-full bg-ink/30" />
          </div>
          <span className="border-t border-dashed border-line-strong" />
          <div className="grid grid-cols-2 gap-1 pt-0.5">
            <span className="h-2 rounded-[2px] bg-ink/15" />
            <span className="h-2 rounded-[2px] bg-ink/15" />
          </div>
        </div>
      )}
      {id === "cover" && (
        <div className="flex w-full flex-col gap-1">
          <span className="h-6 w-full rounded-[3px] bg-ink/20" />
          <div className="flex items-center gap-1">
            <span className="size-3 rounded-full bg-accent/50" />
            <span className="h-1 w-10 rounded-full bg-ink/30" />
          </div>
          <div className="flex gap-1">
            <span className="h-2 w-full rounded-full bg-ink/15" />
            <span className="h-2 w-full rounded-full bg-ink/15" />
          </div>
        </div>
      )}
      {id === "canvas" && (
        <div className="relative flex h-full w-full items-end rounded-[4px] bg-ink/20 p-1.5">
          <div className="flex items-center gap-1">
            <span className="size-3.5 rounded-full bg-accent/60" />
            <div className="flex flex-col gap-1">
              <span className="h-1 w-10 rounded-full bg-ink/40" />
              <span className="h-1 w-7 rounded-full bg-ink/20" />
            </div>
          </div>
        </div>
      )}
      {id === "polaroid" && (
        <div className="w-full rounded-[3px] bg-ink/15 p-1">
          <div className="h-7 w-full rounded-[2px] bg-ink/25" />
          <div className="mt-1 flex items-center gap-1">
            <span className="h-1 w-10 rounded-full bg-ink/30" />
            <span className="ml-auto size-2.5 rounded-full bg-accent/50" />
          </div>
        </div>
      )}
      {id === "magazine" && (
        <div className="grid h-full w-full grid-cols-[0.8fr_1.2fr] gap-1.5">
          <span className="h-full rounded-[3px] bg-ink/20" />
          <div className="flex flex-col justify-center gap-1">
            <span className="h-1.5 w-12 rounded-full bg-ink/30" />
            <span className="h-1 w-9 rounded-full bg-ink/15" />
            <span className="mt-0.5 h-2 w-full rounded-[2px] bg-ink/10" />
          </div>
        </div>
      )}
      {id === "wall" && (
        <div className="flex w-full flex-col gap-1">
          <div className="flex items-center gap-1.5 rounded-[3px] border border-line bg-ink/10 p-1">
            <span className="size-3 rounded-full bg-accent/50" />
            <span className="h-1 w-10 rounded-full bg-ink/30" />
            <span className="ml-auto h-1 w-6 rounded-full bg-ink/15" />
          </div>
          <div className="grid grid-cols-3 gap-1">
            <span className="h-3 rounded-[2px] bg-ink/20" />
            <span className="h-3 rounded-[2px] bg-ink/20" />
            <span className="h-3 rounded-[2px] bg-ink/20" />
            <span className="h-3 rounded-[2px] bg-ink/15" />
            <span className="h-3 rounded-[2px] bg-ink/15" />
            <span className="h-3 rounded-[2px] bg-ink/15" />
          </div>
        </div>
      )}
      {id === "rail" && (
        <div className="grid h-full w-full grid-cols-[0.8fr_1.2fr] gap-1.5">
          <div className="flex flex-col gap-1 rounded-[3px] border border-line bg-ink/10 p-1">
            <span className="size-4 rounded-full bg-accent/50" />
            <span className="h-1 w-8 rounded-full bg-ink/30" />
            <span className="h-1 w-6 rounded-full bg-ink/15" />
          </div>
          <div className="flex flex-col gap-1 rounded-[3px] border border-line bg-ink/10 p-1">
            <span className="h-2 w-full rounded-[2px] bg-ink/20" />
            <span className="h-2 w-full rounded-[2px] bg-ink/20" />
            <span className="h-2 w-2/3 rounded-[2px] bg-ink/15" />
          </div>
        </div>
      )}
      {id === "text" && (
        <div className="flex w-full flex-col gap-1.5 pl-0.5">
          <span className="h-1.5 w-16 rounded-full bg-ink/40" />
          <span className="h-1 w-24 rounded-full bg-ink/15" />
          <span className="mt-1 h-1 w-14 rounded-full bg-ink/25" />
          <span className="h-1 w-16 rounded-full bg-ink/25" />
          <span className="h-1 w-12 rounded-full bg-ink/25" />
        </div>
      )}
    </div>
  );
}

const CURSOR_ICONS: Record<CursorMode, typeof Sparkles> = {
  glow: Sparkles,
  ring: CircleDashed,
  spotlight: Sun,
  none: X,
};

const PREVIEW_CORNER: Record<
  Exclude<PlayerCorner, "none" | "free">,
  string
> = {
  "top-left": "left-2 top-2",
  "top-right": "right-2 top-2",
  "bottom-left": "bottom-2 left-2",
  "bottom-right": "bottom-2 right-2",
};

/** Writes the profile and returns an error message, or "" on success. */
function writeProfile(next: BiaProfile) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return "";
  } catch {
    return "couldn't save — browser storage is full";
  }
}

const QUICK_SOCIALS: { icon: IconName; label: string; url: string }[] = [
  { icon: "telegram", label: "telegram", url: "https://t.me/" },
  { icon: "tiktok", label: "tiktok", url: "https://tiktok.com/@" },
  { icon: "youtube", label: "youtube", url: "https://youtube.com/@" },
  { icon: "discord", label: "discord", url: "https://discord.gg/" },
  { icon: "x", label: "x", url: "https://x.com/" },
  { icon: "github", label: "github", url: "https://github.com/" },
  { icon: "steam", label: "steam", url: "https://steamcommunity.com/id/" },
];

/** Two payloads that only differ by address/views are the same design. */
function sameDesign(a: BiaProfile, b: BiaProfile): boolean {
  const normalize = (value: BiaProfile) =>
    JSON.stringify({ ...value, handle: "", views: 0 });
  return normalize(a) === normalize(b);
}

function mediaErrorMessage(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : "";
  // Size, extension and rate-limit messages from the upload route are already
  // written for a person; anything else (network, 500) needs a friendly line.
  if (
    /^(file is|unsupported file|the file is empty|another file|too many uploads|sign in)/.test(
      message,
    )
  ) {
    return message;
  }
  return fallback;
}

type MediaField = "avatar" | "photo" | "background" | "customFont" | "trackUrl";

const MEDIA_FALLBACK_EXT: Record<MediaField, string> = {
  avatar: "png",
  photo: "png",
  background: "png",
  customFont: "woff2",
  trackUrl: "mp3",
};

/**
 * Device-local files from the pre-server editor (or from a restored demo
 * draft) are pushed to the account as soon as they are seen.
 */
const MEDIA_MIGRATIONS: ReadonlyArray<{
  field: MediaField;
  kind: (blob: Blob) => MediaKind;
}> = [
  { field: "avatar", kind: () => "image" },
  { field: "photo", kind: () => "image" },
  {
    field: "background",
    kind: (blob) => (blob.type.startsWith("video/") ? "video" : "image"),
  },
  { field: "customFont", kind: () => "font" },
  { field: "trackUrl", kind: () => "audio" },
];

export function Editor({
  mode = "account",
  initialProfile,
  initialAliases = [],
  handleLimit = MAX_HANDLES,
  admin = false,
  curator = false,
}: {
  /** "account" persists to Postgres; "demo" is legacy and no longer routed. */
  mode?: "account" | "demo";
  initialProfile?: BiaProfile | null;
  /** Extra handles already claimed by the account. */
  initialAliases?: string[];
  /** Base limit plus the curator perk, computed on the server. */
  handleLimit?: number;
  /** Shows the moderation link in the header. */
  admin?: boolean;
  /** Shows the /mod link for a stored curator role. */
  curator?: boolean;
} = {}) {
  const router = useRouter();
  const t = useTr();
  const locale = useLocale();
  const account = mode === "account";
  // Server payloads are jsonb and may predate a field (or be partial in a
  // seeded/test account); mergeProfile backfills everything the editor reads.
  const startProfile = initialProfile
    ? mergeProfile(initialProfile)
    : account
      ? { ...DEFAULT_PROFILE, handle: "", cardHandles: [] }
      : DEFAULT_PROFILE;

  const [profile, setProfile] = useState<BiaProfile>(startProfile);
  const [tab, setTab] = useState<Tab>("basics");
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [mediaError, setMediaError] = useState("");
  const [avatarError, setAvatarError] = useState("");
  const [frameError, setFrameError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [fontError, setFontError] = useState("");
  const [audioError, setAudioError] = useState("");
  const [stickerError, setStickerError] = useState("");
  const [linkIconError, setLinkIconError] = useState("");
  const [selectedSticker, setSelectedSticker] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [saveError, setSaveError] = useState("");
  const [restorable, setRestorable] = useState<BiaProfile | null>(null);
  const [aliases, setAliases] = useState<string[]>(initialAliases);
  const [aliasInput, setAliasInput] = useState("");
  const [aliasStatus, setAliasStatus] = useState<UsernameStatus>("empty");
  const [aliasMessage, setAliasMessage] = useState("");
  const [aliasBusy, setAliasBusy] = useState(false);
  const [aliasNotice, setAliasNotice] = useState("");
  const [aliasError, setAliasError] = useState("");
  const [copiedHandle, setCopiedHandle] = useState("");
  const aliasRequest = useRef(0);
  const backgroundInput = useRef<HTMLInputElement>(null);
  const avatarInput = useRef<HTMLInputElement>(null);
  const frameInput = useRef<HTMLInputElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const fontInput = useRef<HTMLInputElement>(null);
  const trackInput = useRef<HTMLInputElement>(null);
  const stickerInput = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  // The active section panel. On a phone the section list is a slide-over, so
  // switching sections can leave the reader halfway down the previous form.
  const panelRef = useRef<HTMLDivElement>(null);
  // The phone section picker: collapsed by default, because an always-on rail
  // leaves the sliders about 170px on a 320px screen.
  const [sectionNavOpen, setSectionNavOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const sectionTriggerRef = useRef<HTMLButtonElement>(null);
  const sectionCloseRef = useRef<HTMLButtonElement>(null);
  // True when the sheet is closing because a section was picked: focus then
  // belongs on the panel, not back on the trigger.
  const pickedSection = useRef(false);
  // The profile the next save would write. Kept in sync synchronously so media
  // cleanup can never run against a value the server has not seen yet.
  const profileRef = useRef<BiaProfile>(startProfile);
  const dirtyRef = useRef(false);
  // Refs already offered to the server, so a failure is retried on remount
  // rather than in a loop.
  const migratedMedia = useRef(new Set<string>());
  // Guards against double-clicking upload: several 36 MB videos at once made
  // the editor look frozen.
  const uploadingRef = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Escape, a locked body and a focus round-trip: the same contract the
  // settings popover and the account menu keep.
  useEffect(() => {
    if (!sectionNavOpen) return;

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeSectionNav();
    }

    // A phone turned sideways can clear md, where the trigger is gone and the
    // pill bar is back — leave the sheet open and the page stays scroll-locked.
    function onResize() {
      if (window.matchMedia("(min-width: 768px)").matches) closeSectionNav();
    }

    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    sectionCloseRef.current?.focus();

    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.body.style.overflow = scroll;
      if (!pickedSection.current) sectionTriggerRef.current?.focus();
      pickedSection.current = false;
    };
  }, [sectionNavOpen]);

  useEffect(() => {
    // An account profile is owned by the server; localStorage is only the
    // draft cache for /me. In demo mode it stays the source of truth.
    if (account) return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const loaded = mergeProfile(JSON.parse(raw));
        profileRef.current = loaded;
        setProfile(loaded);
      }
    } catch {
      /* keep defaults */
    }
  }, [account]);

  // Renaming the main address onto one of the aliases consumes that alias
  // server-side; mirror it in the panel.
  useEffect(() => {
    setAliases((list) => list.filter((item) => item !== profile.handle));
  }, [profile.handle]);

  // Live availability for the "add address" field, same endpoint as signup.
  useEffect(() => {
    if (!account) return;
    const ticket = ++aliasRequest.current;
    const value = normalizeUsername(aliasInput);

    if (!value) {
      setAliasStatus("empty");
      setAliasMessage("");
      return;
    }

    if (value === profile.handle || aliases.includes(value)) {
      setAliasStatus("taken");
      setAliasMessage(t("this is already your address."));
      return;
    }

    const local = inspectUsername(value, locale);
    if (local.status !== "checking") {
      setAliasStatus(local.status);
      setAliasMessage(local.message);
      return;
    }

    setAliasStatus("checking");
    setAliasMessage(local.message);

    const timer = window.setTimeout(() => {
      void checkUsername(value, locale).then((verdict) => {
        if (ticket !== aliasRequest.current) return;
        setAliasStatus(verdict.status);
        setAliasMessage(verdict.message);
      });
    }, 250);

    return () => window.clearTimeout(timer);
    // `t` is a fresh function on every render; including it would restart the
    // debounce on unrelated typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account, aliasInput, aliases, profile.handle, locale]);

  // The dashboard RSC payload can come back from the client router cache (the
  // browser back button, for example). Re-read the profile so a stale copy can
  // never be shown — or autosaved over the real design. A local draft from the
  // demo editor is offered for import at the same time.
  useEffect(() => {
    if (!account) return;
    let cancelled = false;

    const load = async () => {
      let server = initialProfile ? mergeProfile(initialProfile) : null;

      try {
        const response = await fetch("/api/profile", { cache: "no-store" });
        if (response.ok) {
          const data = (await response.json()) as {
            profile: BiaProfile | null;
          };
          if (data.profile) server = mergeProfile(data.profile);
        }
      } catch {
        /* keep the server-rendered copy */
      }

      if (cancelled) return;

      if (server && !dirtyRef.current) {
        profileRef.current = server;
        setProfile(server);
      }

      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const draft = raw ? mergeProfile(JSON.parse(raw)) : null;
        if (
          draft &&
          server &&
          !dirtyRef.current &&
          (draft.handle === server.handle || draft.handle === "you") &&
          !sameDesign(draft, server)
        ) {
          setRestorable(draft);
        }
      } catch {
        /* ignore broken drafts */
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
    // initialProfile is the mount-time fallback; later RSC re-renders must not
    // retrigger this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account]);

  // Files uploaded before the server stored them (or imported from a demo
  // draft) only resolve on this device. Move them over the first time an
  // account editor sees them, then drop the local copy once the save lands.
  useEffect(() => {
    if (!account) return;

    const pending = MEDIA_MIGRATIONS.filter(({ field }) => {
      const ref = profile[field];
      return isDeviceMedia(ref) && !migratedMedia.current.has(ref);
    });
    if (!pending.length) return;

    let cancelled = false;

    void (async () => {
      for (const { field, kind } of pending) {
        const ref = profile[field];
        if (!isDeviceMedia(ref) || migratedMedia.current.has(ref)) continue;
        migratedMedia.current.add(ref);

        const blob = await getMediaBlob(ref).catch(() => null);
        if (!blob || cancelled) continue;

        const file =
          blob instanceof File
            ? blob
            : new File(
                [blob],
                `${field}.${
                  extFromMime(blob.type) ?? MEDIA_FALLBACK_EXT[field]
                }`,
                { type: blob.type || "application/octet-stream" },
              );

        try {
          const url = await uploadMedia(file, kind(blob));
          // The editor may have replaced the file while it was uploading.
          if (cancelled || profileRef.current[field] !== ref) continue;

          const next = { ...profileRef.current, [field]: url };
          profileRef.current = next;
          setProfile(next);

          const error = await persist(next);
          if (!error) void deleteMedia(ref);
        } catch {
          /* keep the device-local file; it still works in this browser */
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account, profile]);

  /**
   * Writes the local draft, then the server copy for real accounts. Kept as a
   * single function so the autosave, commit and save button cannot drift.
   */
  async function persist(next: BiaProfile): Promise<string> {
    const localError = writeProfile(next);
    if (!account) {
      setSaveError(localError);
      setSaved(!localError);
      return localError;
    }

    try {
      const result = await saveProfileAction(next);
      const error = result.error || localError;
      setSaveError(error);
      setSaved(!error);
      return error;
    } catch {
      setSaveError("couldn't save — try again.");
      setSaved(false);
      return "couldn't save — try again.";
    }
  }

  // Autosave: whatever you change in the editor lands on the public page
  // without needing the save button.
  useEffect(() => {
    if (!dirty) return;

    const timer = window.setTimeout(() => {
      dirtyRef.current = false;
      setDirty(false);
      void persist(profileRef.current);
    }, 700);

    return () => window.clearTimeout(timer);
    // persist closes over `account`, which never changes for a mounted editor.
  }, [dirty, profile]);

  // Don't leave a debounced edit behind when the tab closes or the editor
  // unmounts — uploads delete their previous blob once it is saved.
  useEffect(() => {
    const flush = () => {
      if (!dirtyRef.current) return;
      dirtyRef.current = false;
      writeProfile(profileRef.current);
      if (account) void persist(profileRef.current);
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };

    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
  }, [account]);

  function update(updater: (current: BiaProfile) => BiaProfile) {
    const next = updater(profileRef.current);
    profileRef.current = next;
    setProfile(next);
    dirtyRef.current = true;
    setSaved(false);
    setDirty(true);
  }

  /** Write straight through, so an upload can drop its old blob afterwards. */
  function commit(next: BiaProfile) {
    profileRef.current = next;
    setProfile(next);
    dirtyRef.current = false;
    setDirty(false);
    void persist(next);
  }

  function patch<K extends keyof BiaProfile>(key: K, value: BiaProfile[K]) {
    update((current) => ({ ...current, [key]: value }));
  }

  function applyLook(look: LookPreset) {
    const current = profileRef.current;
    // A look restyles the card, but it must not silently drop the font the
    // owner uploaded — that is content, not part of the preset.
    const keepCustomFont = current.font === "custom" && Boolean(current.customFont);
    commit({
      ...current,
      ...look.patch,
      ...(keepCustomFont ? { font: "custom" as const } : {}),
    });
  }

  function patchLink(id: string, changes: Partial<ProfileLink>) {
    update((current) => ({
      ...current,
      links: current.links.map((link) =>
        link.id === id ? { ...link, ...changes } : link,
      ),
    }));
  }

  function addLink() {
    update((current) => ({
      ...current,
      links: [
        ...current.links,
        {
          id: `l${Date.now()}`,
          label: "link",
          url: "https://",
          icon: "globe" as IconName,
        },
      ],
    }));
  }

  function addQuickLink(item: { icon: IconName; label: string; url: string }) {
    update((current) => ({
      ...current,
      links: [
        ...current.links,
        {
          id: `l${Date.now()}`,
          label: item.label,
          url: item.url,
          icon: item.icon,
        },
      ],
    }));
  }

  function removeLink(id: string) {
    const target = profileRef.current.links.find((link) => link.id === id);
    update((current) => ({
      ...current,
      links: current.links.filter((link) => link.id !== id),
    }));
    if (target?.iconImage) void deleteStoredMedia(target.iconImage);
  }

  function toggleFeaturedLink(id: string) {
    update((current) => ({
      ...current,
      links: current.links.map((link) => ({
        ...link,
        featured: link.id === id ? !link.featured : false,
      })),
    }));
  }

  async function uploadLinkIcon(id: string, file: File) {
    setLinkIconError("");

    if (!file.type.startsWith("image/")) {
      setLinkIconError("pick an image — png, webp or gif");
      return;
    }

    const sizeError = checkFileSize(
      file,
      maxUploadMb("image", hasPro(profile)),
    );
    if (sizeError) {
      setLinkIconError(sizeError);
      return;
    }

    try {
      setUploading(true);
      const previous =
        profileRef.current.links.find((link) => link.id === id)?.iconImage ??
        "";
      const ref = await storeFile(file, "image");
      patchLink(id, { iconImage: ref });
      void deleteStoredMedia(previous);
    } catch (error) {
      setLinkIconError(
        mediaErrorMessage(error, "couldn't save the icon — try a smaller file"),
      );
    } finally {
      setUploading(false);
    }
  }

  function clearLinkIcon(id: string) {
    const previous =
      profileRef.current.links.find((link) => link.id === id)?.iconImage ?? "";
    patchLink(id, { iconImage: "" });
    void deleteStoredMedia(previous);
  }

  function toggleBadge(id: string) {
    update((current) => {
      const pinned = current.pinnedBadges ?? [];
      const next = pinned.includes(id)
        ? pinned.filter((badgeId) => badgeId !== id)
        : [...pinned, id].slice(-pinnedBadgeLimit(current));

      return { ...current, pinnedBadges: next };
    });
  }

  function startPlayerDrag(event: React.PointerEvent<HTMLDivElement>) {
    event.preventDefault();
    const rect = previewRef.current?.getBoundingClientRect();
    if (!rect) return;

    const move = (pointer: PointerEvent) => {
      const x = Math.min(
        95,
        Math.max(5, ((pointer.clientX - rect.left) / rect.width) * 100),
      );
      const y = Math.min(
        95,
        Math.max(5, ((pointer.clientY - rect.top) / rect.height) * 100),
      );
      patch("playerX", Math.round(x));
      patch("playerY", Math.round(y));
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }

  function startAvatarDrag(event: React.PointerEvent<HTMLDivElement>) {
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();

    const move = (pointer: PointerEvent) => {
      const x = Math.min(
        100,
        Math.max(0, ((pointer.clientX - rect.left) / rect.width) * 100),
      );
      const y = Math.min(
        100,
        Math.max(0, ((pointer.clientY - rect.top) / rect.height) * 100),
      );
      patch("avatarX", Math.round(x));
      patch("avatarY", Math.round(y));
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }

  function startPhotoDrag(event: React.PointerEvent<HTMLDivElement>) {
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();

    const move = (pointer: PointerEvent) => {
      const x = Math.min(
        100,
        Math.max(0, ((pointer.clientX - rect.left) / rect.width) * 100),
      );
      const y = Math.min(
        100,
        Math.max(0, ((pointer.clientY - rect.top) / rect.height) * 100),
      );
      patch("photoX", Math.round(x));
      patch("photoY", Math.round(y));
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }

  /**
   * Accounts upload to the server so the page looks the same on every device.
   * A demo account has no user record to own a file, so it stays in IndexedDB.
   */
  async function storeFile(file: File, kind: MediaKind): Promise<string> {
    if (uploadingRef.current) {
      throw new Error("another file is still uploading");
    }

    uploadingRef.current = true;
    setUploadProgress(0);
    try {
      return account
        ? await uploadMedia(file, kind, (fraction) =>
            setUploadProgress(Math.round(fraction * 100)),
          )
        : await putMedia(file);
    } finally {
      uploadingRef.current = false;
      setUploadProgress(null);
    }
  }

  async function uploadBackground(file: File) {
    setMediaError("");

    if (!file.type.startsWith("video/") && !file.type.startsWith("image/")) {
      setMediaError("video, gif or image only");
      return;
    }

    const isVideo = file.type.startsWith("video/");
    const sizeError = checkFileSize(
      file,
      maxUploadMb(isVideo ? "video" : "image", hasPro(profile)),
    );
    if (sizeError) {
      setMediaError(sizeError);
      return;
    }

    try {
      setUploading(true);
      const previous = profileRef.current.background;
      const ref = await storeFile(file, isVideo ? "video" : "image");
      commit({
        ...profileRef.current,
        background: ref,
        mediaType: guessMediaType(file),
      });
      void deleteStoredMedia(previous);
    } catch (error) {
      setMediaError(
        mediaErrorMessage(error, "couldn't save the file — try a smaller one"),
      );
    } finally {
      setUploading(false);
    }
  }

  async function uploadAvatar(file: File) {
    setAvatarError("");

    if (!file.type.startsWith("image/")) {
      setAvatarError("pick an image file — png, jpg, webp or gif");
      return;
    }

    const sizeError = checkFileSize(
      file,
      maxUploadMb("image", hasPro(profile)),
    );
    if (sizeError) {
      setAvatarError(sizeError);
      return;
    }

    try {
      setUploading(true);
      const previous = profileRef.current.avatar;
      const ref = await storeFile(file, "image");
      commit({ ...profileRef.current, avatar: ref });
      void deleteStoredMedia(previous);
    } catch (error) {
      setAvatarError(
        mediaErrorMessage(error, "couldn't save the file — try a smaller one"),
      );
    } finally {
      setUploading(false);
    }
  }

  function clearBackground() {
    const previous = profileRef.current.background;
    commit({ ...profileRef.current, background: "", mediaType: "" });
    void deleteStoredMedia(previous);
  }

  function clearAvatar() {
    const previous = profileRef.current.avatar;
    commit({ ...profileRef.current, avatar: "" });
    void deleteStoredMedia(previous);
  }

  async function uploadFrame(file: File) {
    setFrameError("");

    if (!file.type.startsWith("image/")) {
      setFrameError("pick an image — png, webp or gif with transparency");
      return;
    }

    const sizeError = checkFileSize(
      file,
      maxUploadMb("image", hasPro(profile)),
    );
    if (sizeError) {
      setFrameError(sizeError);
      return;
    }

    try {
      setUploading(true);
      const previous = profileRef.current.avatarFrame;
      const ref = await storeFile(file, "image");
      commit({
        ...profileRef.current,
        avatarFrame: ref,
        avatarRing: "custom",
      });
      void deleteStoredMedia(previous);
    } catch (error) {
      setFrameError(
        mediaErrorMessage(error, "couldn't save the frame — try a smaller file"),
      );
    } finally {
      setUploading(false);
    }
  }

  function clearFrame() {
    const previous = profileRef.current.avatarFrame;
    commit({
      ...profileRef.current,
      avatarFrame: "",
      avatarRing:
        profileRef.current.avatarRing === "custom"
          ? "none"
          : profileRef.current.avatarRing,
    });
    void deleteStoredMedia(previous);
  }

  /**
   * Stickers are plain images pinned to the background. A new one lands near an
   * edge (never under the card) and is selected so the sliders are right there.
   */
  async function addSticker(file: File) {
    setStickerError("");

    if (!file.type.startsWith("image/")) {
      setStickerError("pick an image or a gif");
      return;
    }

    const sizeError = checkFileSize(
      file,
      maxUploadMb("image", hasPro(profile)),
    );
    if (sizeError) {
      setStickerError(sizeError);
      return;
    }

    if (profileRef.current.stickers.length >= MAX_STICKERS) {
      setStickerError(t("up to {max} stickers", { max: MAX_STICKERS }));
      return;
    }

    const spots = [
      [14, 16],
      [86, 16],
      [14, 84],
      [86, 84],
      [50, 9],
      [50, 91],
      [8, 50],
      [92, 50],
    ];
    const spot = spots[profileRef.current.stickers.length % spots.length];

    try {
      setUploading(true);
      const src = await storeFile(file, "image");
      if (file.size > 2 * 1024 * 1024) {
        setStickerError(
          t("that file is heavy — animated gifs slow the page down"),
        );
      }
      const sticker = {
        id: `st${Date.now().toString(36)}`,
        src,
        x: spot[0],
        y: spot[1],
        size: 140,
        rotate: 0,
        opacity: 100,
        float: false,
      };
      commit({
        ...profileRef.current,
        stickers: [...profileRef.current.stickers, sticker].slice(
          0,
          MAX_STICKERS,
        ),
      });
      setSelectedSticker(sticker.id);
    } catch (error) {
      setStickerError(
        mediaErrorMessage(error, "couldn't save the file — try a smaller one"),
      );
    } finally {
      setUploading(false);
    }
  }

  function patchSticker(
    id: string,
    values: Partial<{
      x: number;
      y: number;
      size: number;
      rotate: number;
      opacity: number;
      float: boolean;
    }>,
  ) {
    // `update`, not `commit`: dragging fires dozens of times a second and the
    // editor's 700 ms autosave is what should hit the server, not every move.
    update((current) => ({
      ...current,
      stickers: current.stickers.map((sticker) =>
        sticker.id === id ? { ...sticker, ...values } : sticker,
      ),
    }));
  }

  function removeSticker(id: string) {
    const target = profileRef.current.stickers.find(
      (sticker) => sticker.id === id,
    );
    commit({
      ...profileRef.current,
      stickers: profileRef.current.stickers.filter(
        (sticker) => sticker.id !== id,
      ),
    });
    if (target) void deleteStoredMedia(target.src);
    if (selectedSticker === id) setSelectedSticker(null);
  }

  /** Prefill the timezone (and an obvious city) from the browser. */
  function useLocalTimezone() {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    if (!zone) return;
    const city = zone.split("/").pop()?.replace(/_/g, " ") ?? "";
    commit({
      ...profileRef.current,
      timezone: zone,
      locationCity: profileRef.current.locationCity || city,
    });
  }

  async function uploadPhoto(file: File) {
    setPhotoError("");

    if (!file.type.startsWith("image/")) {
      setPhotoError("pick an image file — png, jpg, webp or gif");
      return;
    }

    const sizeError = checkFileSize(
      file,
      maxUploadMb("image", hasPro(profile)),
    );
    if (sizeError) {
      setPhotoError(sizeError);
      return;
    }

    try {
      setUploading(true);
      const previous = profileRef.current.photo;
      const ref = await storeFile(file, "image");
      commit({ ...profileRef.current, photo: ref });
      void deleteStoredMedia(previous);
    } catch (error) {
      setPhotoError(
        mediaErrorMessage(error, "couldn't save the file — try a smaller one"),
      );
    } finally {
      setUploading(false);
    }
  }

  function clearPhoto() {
    const previous = profileRef.current.photo;
    commit({ ...profileRef.current, photo: "" });
    void deleteStoredMedia(previous);
  }

  async function uploadFont(file: File) {
    setFontError("");

    if (!isFontFile(file)) {
      setFontError("pick a .woff2, .woff, .ttf or .otf file");
      return;
    }

    const sizeError = checkFileSize(file, maxUploadMb("font", hasPro(profile)));
    if (sizeError) {
      setFontError(sizeError);
      return;
    }

    try {
      setUploading(true);
      const previous = profileRef.current.customFont;
      const ref = await storeFile(file, "font");
      commit({
        ...profileRef.current,
        customFont: ref,
        customFontName: file.name,
        font: "custom",
      });
      void deleteStoredMedia(previous);
    } catch (error) {
      setFontError(
        mediaErrorMessage(error, "couldn't save the font — try a smaller file"),
      );
    } finally {
      setUploading(false);
    }
  }

  function clearFont() {
    const previous = profileRef.current.customFont;
    commit({
      ...profileRef.current,
      customFont: "",
      customFontName: "",
      font: "display",
    });
    void deleteStoredMedia(previous);
  }

  async function uploadTrack(file: File) {
    setAudioError("");

    if (!isAudioFile(file)) {
      setAudioError("pick an audio file — mp3, wav, ogg, m4a or flac");
      return;
    }

    const sizeError = checkFileSize(file, maxUploadMb("audio", hasPro(profile)));
    if (sizeError) {
      setAudioError(sizeError);
      return;
    }

    try {
      setUploading(true);
      const previous = profileRef.current.trackUrl;
      const ref = await storeFile(file, "audio");
      commit({
        ...profileRef.current,
        trackUrl: ref,
        trackTitle: file.name.replace(/\.[^.]+$/, "").slice(0, 80),
      });
      void deleteStoredMedia(previous);
    } catch (error) {
      setAudioError(
        mediaErrorMessage(error, "couldn't save the track — try a smaller file"),
      );
    } finally {
      setUploading(false);
    }
  }

  function clearTrack() {
    const previous = profileRef.current.trackUrl;
    commit({ ...profileRef.current, trackUrl: "", trackTitle: "" });
    void deleteStoredMedia(previous);
  }

  function resetProfile() {
    const previous = profileRef.current;
    commit(DEFAULT_PROFILE);
    [
      previous.background,
      previous.avatar,
      previous.photo,
      previous.avatarFrame,
      previous.customFont,
      previous.trackUrl,
      ...(previous.stickers ?? []).map((sticker) => sticker.src),
      ...(previous.links ?? []).map((link) => link.iconImage ?? ""),
    ].forEach((ref) => {
      void deleteStoredMedia(ref);
    });
  }

  function save() {
    dirtyRef.current = false;
    setDirty(false);
    void persist(profileRef.current);
  }

  /** Copy the old device-local design onto the account. */
  function restoreDraft() {
    if (!restorable) return;
    commit({ ...restorable, handle: profileRef.current.handle });
    setRestorable(null);
  }

  async function addAlias() {
    const value = normalizeUsername(aliasInput);
    if (!account || aliasBusy || aliasStatus !== "available" || !value) return;

    setAliasBusy(true);
    setAliasError("");
    setAliasNotice("");

    try {
      const result = await addHandleAction(value);
      if (result.error) {
        setAliasError(result.error);
        return;
      }

      setAliases((list) => (list.includes(value) ? list : [...list, value]));
      // A freshly claimed name is shown in the card by default; the eye can
      // hide it again. Existing aliases stay the owner's choice.
      if (!profileRef.current.cardHandles.includes(value)) {
        patch("cardHandles", [...profileRef.current.cardHandles, value]);
      }
      setAliasInput("");
      setAliasStatus("empty");
      setAliasMessage("");
      setAliasNotice(t("added — it opens your page now."));
    } catch {
      setAliasError(t("couldn't save — try again."));
    } finally {
      setAliasBusy(false);
    }
  }

  async function removeAlias(handle: string) {
    if (!account || aliasBusy) return;

    setAliasBusy(true);
    setAliasError("");
    setAliasNotice("");

    try {
      const result = await removeHandleAction(handle);
      if (result.error) {
        setAliasError(result.error);
        return;
      }

      setAliases((list) => list.filter((item) => item !== handle));
      if (profileRef.current.cardHandles.includes(handle)) {
        patch(
          "cardHandles",
          profileRef.current.cardHandles.filter((item) => item !== handle),
        );
      }
      setAliasNotice(t("removed."));
    } catch {
      setAliasError(t("couldn't remove that address."));
    } finally {
      setAliasBusy(false);
    }
  }

  function toggleCardHandle(handle: string) {
    patch(
      "cardHandles",
      profileRef.current.cardHandles.includes(handle)
        ? profileRef.current.cardHandles.filter((item) => item !== handle)
        : [...profileRef.current.cardHandles, handle],
    );
  }

  /** Footer order is the owner's order; swap one selected address at a time. */
  function moveCardHandle(handle: string, delta: number) {
    const current = [...profileRef.current.cardHandles];
    const from = current.indexOf(handle);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= current.length) return;
    [current[from], current[to]] = [current[to], current[from]];
    patch("cardHandles", current);
  }

  /**
   * Renaming the primary follows it in the card selection: the address the
   * owner sees is the one they own, not a stale string. A primary that was
   * deliberately hidden stays hidden.
   */
  function setHandle(value: string) {
    const current = profileRef.current;
    const follows =
      current.cardHandles.length === 0 ||
      current.cardHandles.includes(current.handle);
    patch("handle", value);
    if (!follows || !value) return;
    patch(
      "cardHandles",
      current.cardHandles.length === 0
        ? [value]
        : current.cardHandles.map((item) =>
            item === current.handle ? value : item,
          ),
    );
  }

  async function copyAlias(handle: string) {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/${handle}`,
      );
      setCopiedHandle(handle);
      window.setTimeout(() => {
        setCopiedHandle((current) => (current === handle ? "" : current));
      }, 1600);
    } catch {
      setCopiedHandle("");
    }
  }

  /** Save first, then navigate — otherwise the unload can cancel the request. */
  async function openPage(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!handleOk) {
      event.preventDefault();
      return;
    }
    if (!account) {
      save();
      return;
    }

    event.preventDefault();
    await persist(profileRef.current);
    router.push(`/${profile.handle}`);
  }

  /**
   * Section switching on a phone happens from the slide-over while the reader
   * may be scrolled far into the previous section. Pull the panel back to its
   * own top so the next section starts in view; never touch the preview.
   */
  function selectTab(next: Tab) {
    setTab(next);
    revealPanel();
  }

  /** Bring the panel top into view when the page is scrolled past it. */
  function revealPanel() {
    if (typeof window === "undefined") return;
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    const panel = panelRef.current;
    if (!panel || panel.getBoundingClientRect().top >= 12) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.requestAnimationFrame(() => {
      panel.scrollIntoView({
        block: "start",
        behavior: reduce ? "auto" : "smooth",
      });
    });
  }

  /**
   * Picking from the phone slide-over: close it, switch the section, then hand
   * focus to the panel so the next Tab lands inside the form, not in whatever
   * the reader had scrolled to. `pickedSection` keeps the close cleanup from
   * pulling focus back to the trigger.
   */
  function pickSection(next: Tab) {
    pickedSection.current = true;
    setSectionNavOpen(false);
    selectTab(next);
    panelRef.current?.focus({ preventScroll: true });
  }

  /** Dismissal path: no tab change, but the panel may still be out of view. */
  function closeSectionNav() {
    setSectionNavOpen(false);
    revealPanel();
  }

  function tabLabel(item: (typeof TABS)[number]) {
    // "links" is a noun here, and the dictionary entry is the landing page's
    // count label ("ссылок"), so it gets its own word.
    if (item.id === "links") return locale === "ru" ? "ссылки" : "links";
    return t(item.label);
  }

  function onTabKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    // Two tablists share this handler: the horizontal pills at md and up and
    // the phone slide-over. Accepting all four arrows beats guessing the axis
    // (and flipping aria-orientation) from a media query during render.
    const move: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -1,
      ArrowDown: 1,
    };
    let index = TABS.findIndex((item) => item.id === tab);

    if (event.key === "Home") index = 0;
    else if (event.key === "End") index = TABS.length - 1;
    else if (event.key in move) {
      index = (index + move[event.key] + TABS.length) % TABS.length;
    } else return;

    event.preventDefault();
    const next = TABS[index];
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    if (mobile) {
      // Keep the sheet open on arrows so the reader can walk the list; Enter
      // or a tap then picks and closes it. The tab switches live behind it.
      setTab(next.id);
      window.requestAnimationFrame(() => {
        document.getElementById(`sheet-tab-${next.id}`)?.focus();
      });
      return;
    }
    selectTab(next.id);
    window.requestAnimationFrame(() => {
      document.getElementById(`tab-${next.id}`)?.focus();
    });
  }

  const earned = earnedBadges(profile);
  const handleVerdict = inspectUsername(profile.handle, locale);
  const demoHandle = Boolean(getDemo(profile.handle));
  const handleError = demoHandle
    ? "this name belongs to a demo page — pick another one."
    : handleVerdict.status !== "checking"
      ? handleVerdict.message
      : "";
  const handleOk = !handleError;
  const suggestedHandle = `${profile.handle
    .replace(/-+$/g, "")
    .slice(0, 17)}-1`;
  const previewCorner =
    profile.playerCorner && profile.playerCorner !== "none"
      ? (profile.playerCorner as Exclude<PlayerCorner, "none">)
      : null;
  // The sticker the sliders edit: the last one picked, or the first saved one.
  const activeSticker =
    profile.stickers.find((sticker) => sticker.id === selectedSticker) ??
    profile.stickers[0] ??
    null;

  // The primary address is the one the editor saves in `profile.handle`;
  // aliases are extra claims that open the same page.
  const addresses = [
    { handle: profile.handle, primary: true },
    ...aliases.map((handle) => ({ handle, primary: false })),
  ].filter((item) => Boolean(item.handle));
  const canAddAlias = addresses.length < handleLimit;
  const activeTab = TABS.find((item) => item.id === tab) ?? TABS[0];

  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 py-6">
      {restorable && (
        <div className="glass mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[16px] px-4 py-3">
          <p className="text-[13.5px] text-ink/80">
            {t(
              "found a design saved in this browser — it isn't on the server yet.",
            )}
          </p>
          <button
            type="button"
            onClick={restoreDraft}
            className="grad-brand rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5"
          >
            {t("restore it")}
          </button>
          <button
            type="button"
            onClick={() => setRestorable(null)}
            className="text-[13px] text-faint transition-colors hover:text-ink/80"
          >
            {t("dismiss")}
          </button>
        </div>
      )}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="font-display text-[18px] font-semibold tracking-[-0.02em]"
        >
          <BrandMark />
        </Link>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Preferences />
          <AccountMenu
            handle={profile.handle}
            handleOk={handleOk}
            admin={admin}
            curator={curator}
            onOpenPage={openPage}
            showEditor={false}
            className="md:hidden"
          />
          <div className="hidden flex-wrap items-center justify-end gap-2 md:flex">
            <Link
              href="/shop"
              className="shine grad-brand inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13.5px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5"
            >
              <ShoppingBag className="size-4" strokeWidth={2} />
              {t("shop")}
            </Link>
            {admin && (
              <Link
                href="/admin"
                className="rounded-full border border-accent/40 bg-accent/10 px-3.5 py-2 text-[13.5px] font-medium text-accent transition-colors hover:bg-accent/15"
              >
                {t("admin")}
              </Link>
            )}
            {curator && !admin && (
              <Link
                href="/mod"
                className="rounded-full border border-accent/40 bg-accent/10 px-3.5 py-2 text-[13.5px] font-medium text-accent transition-colors hover:bg-accent/15"
              >
                {t("curator")}
              </Link>
            )}
            <Link
              href={`/${profile.handle}`}
              onClick={openPage}
              aria-disabled={!handleOk}
              className={`glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13.5px] text-ink/75 transition-colors hover:text-ink ${
                handleOk ? "" : "pointer-events-none opacity-40"
              }`}
            >
              {t("open page")}
              <ExternalLink className="size-3.5" strokeWidth={2} />
            </Link>
            <Link
              href="/delete-account"
              className="rounded-full px-3.5 py-2 text-[13.5px] text-faint transition-colors hover:text-err"
            >
              {t("delete account")}
            </Link>
            <form action="/api/logout" method="post" className="contents">
              <button
                type="submit"
                className="cursor-pointer rounded-full px-3.5 py-2 text-[13.5px] text-muted transition-colors hover:text-ink"
              >
                {t("log out")}
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_480px] 2xl:grid-cols-[minmax(0,1fr)_560px]">
        <div className="min-w-0">
          <div className="glass rounded-[28px] p-4 sm:p-5">
            {/* Phone: collapsed by default. One compact trigger shows where you
                are and opens the picker; the form keeps the full width, so a
                slider still has ~248px on a 320px screen. */}
            <button
              ref={sectionTriggerRef}
              type="button"
              onClick={() => setSectionNavOpen(true)}
              aria-expanded={sectionNavOpen}
              aria-controls="editor-section-picker"
              className="sticky top-2 z-10 mb-4 flex w-full items-center gap-2.5 rounded-[16px] border border-accent/35 bg-bg-2/95 px-3 py-2.5 text-left shadow-[0_10px_24px_-18px_rgba(0,0,0,0.9)] backdrop-blur-md transition-colors hover:border-accent/60 hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan/80 md:hidden"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-[11px] bg-accent/15 text-accent">
                <Menu className="size-4" strokeWidth={2} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] leading-none text-faint">
                  {t("sections")}
                </span>
                <span className="mt-1 flex items-center gap-1.5">
                  <activeTab.icon
                    className="size-3.5 shrink-0 text-accent"
                    strokeWidth={2}
                    aria-hidden
                  />
                  <span className="truncate text-[14px] font-semibold text-ink">
                    {tabLabel(activeTab)}
                  </span>
                </span>
              </span>
              <ChevronDown
                className="size-4 shrink-0 text-faint"
                strokeWidth={2}
                aria-hidden
              />
            </button>

            <div
              role="tablist"
              aria-label="Editor sections"
              onKeyDown={onTabKeyDown}
              className="scroll-hide hidden flex-wrap gap-1 rounded-[20px] bg-ink/5 p-1 md:flex md:flex-nowrap md:overflow-x-auto md:rounded-full"
            >
              {TABS.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    id={`tab-${item.id}`}
                    aria-selected={active}
                    aria-controls={`panel-${item.id}`}
                    tabIndex={active ? 0 : -1}
                    onClick={() => selectTab(item.id)}
                    className={`shrink-0 rounded-full px-3.5 py-2 text-[13.5px] font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan/80 ${
                      active
                        ? "bg-accent text-[#08121f] shadow-sm"
                        : "text-muted hover:bg-white/10 hover:text-ink"
                    }`}
                  >
                    <span className="md:whitespace-nowrap">
                      {tabLabel(item)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Phone section picker. A portal for the same reason the account
                sheet has one: `.glass` carries backdrop-filter, which would
                become the containing block of a fixed child. */}
            {mounted &&
              createPortal(
                <div
                  aria-hidden={!sectionNavOpen}
                  inert={!sectionNavOpen}
                  className={`fixed inset-0 z-[96] md:hidden ${
                    sectionNavOpen ? "" : "pointer-events-none"
                  }`}
                >
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={t("close")}
                    onClick={closeSectionNav}
                    className={`absolute inset-0 bg-black/40 transition-opacity duration-150 ${
                      sectionNavOpen ? "opacity-100" : "opacity-0"
                    }`}
                  />

                  <div
                    id="editor-section-picker"
                    role="dialog"
                    aria-label={t("sections")}
                    className={`absolute inset-y-2 left-2 flex w-72 max-w-[calc(100vw_-_2rem)] flex-col overflow-y-auto overscroll-contain rounded-[24px] border border-line bg-bg-2 p-3 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.8)] transition-[opacity,translate] duration-200 ease-out ${
                      sectionNavOpen
                        ? "translate-x-0 opacity-100"
                        : "-translate-x-4 opacity-0"
                    } ${
                      sectionNavOpen ? "will-change-[opacity,translate]" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 px-1.5 pb-2 pt-1">
                      <p className="font-display text-[15px] font-semibold">
                        {t("sections")}
                      </p>
                      <button
                        ref={sectionCloseRef}
                        type="button"
                        onClick={closeSectionNav}
                        aria-label={t("close")}
                        className="inline-flex size-8 items-center justify-center rounded-full text-faint transition-colors hover:bg-white/6 hover:text-ink"
                      >
                        <X className="size-4" strokeWidth={2} />
                      </button>
                    </div>

                    <div
                      role="tablist"
                      aria-label="Editor sections"
                      aria-orientation="vertical"
                      onKeyDown={onTabKeyDown}
                      className="grid gap-0.5"
                    >
                      {TABS.map((item) => {
                        const active = tab === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="tab"
                            id={`sheet-tab-${item.id}`}
                            aria-selected={active}
                            aria-controls={`panel-${item.id}`}
                            tabIndex={active ? 0 : -1}
                            onClick={() => pickSection(item.id)}
                            className={`flex items-center gap-2.5 rounded-[14px] px-3 py-2.5 text-left text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan/80 ${
                              active
                                ? "bg-accent/15 text-ink"
                                : "text-muted hover:bg-white/6 hover:text-ink"
                            }`}
                          >
                            <item.icon
                              className={`size-4 shrink-0 ${
                                active ? "text-accent" : "text-faint"
                              }`}
                              strokeWidth={2}
                              aria-hidden
                            />
                            <span className="min-w-0 flex-1 truncate">
                              {tabLabel(item)}
                            </span>
                            {active && (
                              <Check
                                className="size-3.5 shrink-0 text-accent"
                                strokeWidth={2.6}
                                aria-hidden
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>,
                document.body,
              )}

            <div
              ref={panelRef}
              role="tabpanel"
              id={`panel-${tab}`}
              aria-labelledby={`tab-${tab}`}
              tabIndex={-1}
              className="mt-5 min-w-0 scroll-mt-3 outline-none max-md:mt-0"
            >
              {tab === "basics" && (
                <div className="space-y-3">
                  <div className="flex items-center gap-4 rounded-[16px] border border-line bg-white/5 p-3">
                    <Avatar
                      name={profile.name}
                      hueA={profile.hueA}
                      hueB={profile.hueB}
                      size={56}
                      src={profile.avatar}
                      shape={profile.avatarShape}
                      zoom={profile.avatarZoom}
                      focusX={profile.avatarX}
                      focusY={profile.avatarY}
                      ring={profile.avatarRing}
                      ringSpeed={profile.avatarRingSpeed}
                      ringHue={profile.avatarRingHue}
                      frame={profile.avatarFrame}
                      frameScale={profile.avatarFrameScale}
                      frameSpin={profile.avatarFrameSpin}
                      frameBehind={profile.avatarFrameBehind}
                      halo={profile.avatarHalo}
                      online={profile.avatarOnline}
                      reactive={profile.audioReact}
                      reactStrength={profile.audioReactStrength}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] text-muted">
                        {t("avatar")}{" "}
                        {uploading ? `· ${t("uploading…")}` : `· ${t("up to 15 mb")}`}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => avatarInput.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/5 px-3 py-1.5 text-[13px] text-ink/75 transition-colors hover:bg-white/10"
                        >
                          <Upload className="size-3.5" strokeWidth={2} />{t("upload")}</button>
                        {profile.avatar && (
                          <button
                            type="button"
                            onClick={clearAvatar}
                            className="rounded-full px-2.5 py-1.5 text-[13px] text-muted transition-colors hover:text-ink"
                          >
                            {t("reset")}
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      ref={avatarInput}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void uploadAvatar(file);
                        event.target.value = "";
                      }}
                    />
                  </div>

                  <div className="rounded-[16px] border border-line bg-white/5 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => patch("showAvatar", !profile.showAvatar)}
                        className={`rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
                          profile.showAvatar
                            ? "border-accent/60 bg-accent/10 text-ink"
                            : "border-line bg-white/5 text-muted hover:text-ink"
                        }`}
                      >
                        {profile.showAvatar
                          ? t("avatar on")
                          : t("avatar hidden")}
                      </button>
                      <span className="text-[12.5px] text-faint">{t("shape")}</span>
                      <div className="flex gap-1">
                        {AVATAR_SHAPES.map((shape) => {
                          const active = profile.avatarShape === shape.id;
                          return (
                            <button
                              key={shape.id}
                              type="button"
                              onClick={() => patch("avatarShape", shape.id)}
                              className={`rounded-full border px-3 py-1.5 text-[12.5px] transition-colors ${
                                active
                                  ? "border-accent/60 bg-accent/10 text-ink"
                                  : "border-line bg-white/5 text-muted hover:text-ink"
                              }`}
                            >
                              {t(shape.name)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="mt-3">
                      <Range
                        label="avatar size"
                        value={Math.round((profile.avatarScale ?? 1) * 100)}
                        min={70}
                        max={140}
                        suffix="%"
                        disabled={!profile.showAvatar}
                        onChange={(value) => patch("avatarScale", value / 100)}
                      />
                    </div>

                    <div
                      className={`mt-3 rounded-[14px] border border-line bg-white/5 p-3 ${
                        profile.showAvatar ? "" : "pointer-events-none opacity-40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[13.5px] font-medium">{t("avatar ring")}</p>
                        <button
                          type="button"
                          onClick={() => patch("avatarRingHue", -1)}
                          disabled={profile.avatarRingHue < 0}
                          className="rounded-full border border-line px-2.5 py-1 text-[11.5px] text-muted transition-colors hover:bg-white/10 hover:text-ink disabled:opacity-40"
                        >
                          palette
                        </button>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {AVATAR_RINGS.map((ring) => {
                          const active = profile.avatarRing === ring.id;
                          return (
                            <button
                              key={ring.id}
                              type="button"
                              onClick={() => patch("avatarRing", ring.id)}
                              title={t(ring.hint)}
                              className={`rounded-full border px-3 py-1.5 text-[12.5px] transition-colors ${
                                active
                                  ? "border-accent/60 bg-accent/10 text-ink"
                                  : "border-line bg-white/5 text-muted hover:text-ink"
                              }`}
                            >
                              {t(ring.name)}
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <Range
                          label="ring speed"
                          value={profile.avatarRingSpeed}
                          min={2}
                          max={24}
                          suffix="s"
                          disabled={profile.avatarRing === "none"}
                          onChange={(value) => patch("avatarRingSpeed", value)}
                        />
                        <Range
                          label={
                            profile.avatarRingHue >= 0
                              ? t("ring color")
                              : t("ring color (palette)")
                          }
                          value={
                            profile.avatarRingHue >= 0
                              ? profile.avatarRingHue
                              : profile.hueA
                          }
                          min={0}
                          max={360}
                          disabled={profile.avatarRing === "none"}
                          onChange={(value) => patch("avatarRingHue", value)}
                        />
                      </div>

                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <Switch
                          label="soft halo"
                          hint="glow behind the avatar"
                          checked={profile.avatarHalo}
                          onChange={(value) => patch("avatarHalo", value)}
                        />
                        <Switch
                          label="online dot"
                          hint="little green status light"
                          checked={profile.avatarOnline}
                          onChange={(value) => patch("avatarOnline", value)}
                        />
                      </div>

                      {profile.avatarRing === "custom" && (
                        <div className="mt-3 rounded-[12px] border border-line bg-white/5 p-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => frameInput.current?.click()}
                              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/5 px-3 py-1.5 text-[12.5px] text-ink/80 transition-colors hover:bg-white/10 hover:text-ink"
                            >
                              <Upload className="size-3.5" strokeWidth={2} />
                              {profile.avatarFrame ? t("replace") : t("upload")}
                            </button>
                            {profile.avatarFrame && (
                              <button
                                type="button"
                                onClick={clearFrame}
                                className="rounded-full px-2.5 py-1.5 text-[12.5px] text-muted transition-colors hover:text-ink"
                              >
                                {t("remove")}
                              </button>
                            )}
                          </div>
                          <p className="mt-2 text-[11.5px] leading-relaxed text-faint">
                            {t(
                              "use a png or gif with a transparent middle. size above 100% lets the frame hang past the photo.",
                            )}
                          </p>
                          <input
                            ref={frameInput}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (file) void uploadFrame(file);
                              event.target.value = "";
                            }}
                          />

                          <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <Range
                              label="frame size"
                              value={profile.avatarFrameScale}
                              min={80}
                              max={220}
                              suffix="%"
                              onChange={(value) =>
                                patch("avatarFrameScale", value)
                              }
                            />
                            <Range
                              label="frame spin"
                              value={profile.avatarFrameSpin}
                              min={0}
                              max={60}
                              suffix="s"
                              onChange={(value) =>
                                patch("avatarFrameSpin", value)
                              }
                            />
                          </div>

                          <div className="mt-3">
                            <Switch
                              label="frame behind the photo"
                              hint="for frames that are painted, not cut out"
                              checked={profile.avatarFrameBehind}
                              onChange={(value) =>
                                patch("avatarFrameBehind", value)
                              }
                            />
                          </div>

                          {frameError && (
                            <p className="mt-2 text-[12.5px] text-err">
                              {frameError}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {profile.avatar && (
                      <div className="mt-4 rounded-[14px] border border-dashed border-line-strong p-3">
                        <div className="flex items-start gap-4">
                          <div
                            onPointerDown={startAvatarDrag}
                            title="drag to choose the center"
                            className="relative size-28 shrink-0 cursor-grab touch-none select-none active:cursor-grabbing"
                          >
                            <Avatar
                              name={profile.name}
                              hueA={profile.hueA}
                              hueB={profile.hueB}
                              size={112}
                              src={profile.avatar}
                              shape={profile.avatarShape}
                              zoom={profile.avatarZoom}
                              focusX={profile.avatarX}
                              focusY={profile.avatarY}
                            />
                            <span className="pointer-events-none absolute inset-x-4 top-1/2 h-px bg-white/25" />
                            <span className="pointer-events-none absolute inset-y-4 left-1/2 w-px bg-white/25" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-[13.5px] font-medium">{t("avatar framing")}</p>
                              <button
                                type="button"
                                onClick={() => {
                                  patch("avatarZoom", 100);
                                  patch("avatarX", 50);
                                  patch("avatarY", 50);
                                }}
                                className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted transition-colors hover:bg-white/10 hover:text-ink"
                              >
                                {t("reset")}
                              </button>
                            </div>

                            <div className="mt-2 space-y-2">
                              <Range
                                label="zoom"
                                value={profile.avatarZoom}
                                min={100}
                                max={300}
                                suffix="%"
                                onChange={(value) =>
                                  patch("avatarZoom", value)
                                }
                              />
                              <Range
                                label="horizontal"
                                value={profile.avatarX}
                                min={0}
                                max={100}
                                suffix="%"
                                onChange={(value) => patch("avatarX", value)}
                              />
                              <Range
                                label="vertical"
                                value={profile.avatarY}
                                min={0}
                                max={100}
                                suffix="%"
                                onChange={(value) => patch("avatarY", value)}
                              />
                            </div>

                            <p className="mt-2 text-[11.5px] text-faint">{t("or drag the preview to pick the center")}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="display name">
                      <input
                        className={inputClass}
                        value={profile.name}
                        onChange={(event) => patch("name", event.target.value)}
                      />
                    </Field>

                    <Field label="name in the address">
                      <div className="flex items-center gap-1 rounded-[12px] border border-line bg-white/5 px-3.5 py-2.5">
                        <span className="font-mono text-[13px] text-faint">
                          r1x.lol/
                        </span>
                        <input
                          className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none"
                          aria-label="handle"
                          value={profile.handle}
                          onChange={(event) =>
                            setHandle(
                              event.target.value
                                .toLowerCase()
                                .replace(/[^a-z0-9-]/g, "")
                                .slice(0, 20),
                            )
                          }
                          aria-invalid={!handleOk}
                        />
                      </div>
                      <p
                        className={`mt-1.5 flex flex-wrap items-center gap-2 text-[12px] ${
                          handleOk ? "text-faint" : "text-err"
                        }`}
                      >
                        {handleError || t("looks good")}
                        {!handleOk && (
                          <button
                            type="button"
                            onClick={() => setHandle(suggestedHandle)}
                            className="rounded-full border border-line px-2 py-0.5 text-[11.5px] text-ink/70 transition-colors hover:bg-white/10 hover:text-ink"
                          >
                            {t("use {handle}", { handle: suggestedHandle })}
                          </button>
                        )}
                      </p>
                    </Field>

                    {account && (
                      <div className="rounded-[16px] border border-line bg-white/5 p-4 sm:col-span-2">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-[13.5px] font-medium">
                              {t("your addresses")}
                            </p>
                            <p className="mt-0.5 text-[12px] leading-relaxed text-faint">
                              {t(
                                "claim up to {max} usernames — every one opens the same page.",
                                { max: handleLimit },
                              )}
                            </p>
                            <p className="mt-0.5 text-[11.5px] leading-relaxed text-faint/80">
                              {t(
                                "the eye picks which addresses show in the card footer.",
                              )}
                            </p>
                          </div>
                          <span className="rounded-full border border-line bg-ink/5 px-2.5 py-1 font-mono text-[10.5px] text-faint">
                            {addresses.length}/{handleLimit}
                          </span>
                        </div>

                        <div className="mt-3 space-y-1.5">
                          {addresses.map((item) => (
                            <div
                              key={item.handle}
                              className="flex items-center gap-2 rounded-[12px] border border-line bg-ink/5 px-3 py-2"
                            >
                              <span className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-ink/85">
                                r1x.lol/{item.handle}
                              </span>
                              {item.primary && (
                                <span className="shrink-0 rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[9.5px] font-medium tracking-[0.01em] text-accent">
                                  {t("main")}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => toggleCardHandle(item.handle)}
                                aria-pressed={profile.cardHandles.includes(
                                  item.handle,
                                )}
                                title={
                                  profile.cardHandles.includes(item.handle)
                                    ? t("hide from card")
                                    : t("show in card")
                                }
                                aria-label={`${
                                  profile.cardHandles.includes(item.handle)
                                    ? t("hide from card")
                                    : t("show in card")
                                } r1x.lol/${item.handle}`}
                                className={`grid size-7 shrink-0 place-items-center rounded-full transition-colors ${
                                  profile.cardHandles.includes(item.handle)
                                    ? "text-accent hover:bg-accent/10"
                                    : "text-faint hover:bg-white/10 hover:text-ink"
                                }`}
                              >
                                {profile.cardHandles.includes(item.handle) ? (
                                  <Eye className="size-3.5" strokeWidth={1.9} />
                                ) : (
                                  <EyeOff
                                    className="size-3.5"
                                    strokeWidth={1.9}
                                  />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => void copyAlias(item.handle)}
                                title={t("copy")}
                                aria-label={`${t("copy")} r1x.lol/${item.handle}`}
                                className="grid size-7 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-white/10 hover:text-ink"
                              >
                                {copiedHandle === item.handle ? (
                                  <Check
                                    className="size-3.5 text-ok"
                                    strokeWidth={2.4}
                                  />
                                ) : (
                                  <Copy className="size-3.5" strokeWidth={1.9} />
                                )}
                              </button>
                              <a
                                href={`/${item.handle}`}
                                target="_blank"
                                rel="noreferrer"
                                title={t("open")}
                                aria-label={`${t("open")} r1x.lol/${item.handle}`}
                                className="grid size-7 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-white/10 hover:text-ink"
                              >
                                <ExternalLink
                                  className="size-3.5"
                                  strokeWidth={1.9}
                                />
                              </a>
                              {!item.primary && (
                                <button
                                  type="button"
                                  onClick={() => void removeAlias(item.handle)}
                                  disabled={aliasBusy}
                                  title={t("remove")}
                                  aria-label={`${t("remove")} r1x.lol/${item.handle}`}
                                  className="grid size-7 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-red-400/10 hover:text-red-400 disabled:opacity-40"
                                >
                                  <Trash2
                                    className="size-3.5"
                                    strokeWidth={1.9}
                                  />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>

                        {canAddAlias ? (
                          <div className="mt-3">
                            <div className="flex items-center gap-2">
                              <div
                                className={`flex min-w-0 flex-1 items-center gap-1 rounded-[12px] border bg-white/5 px-3 py-2 ${
                                  aliasStatus === "available"
                                    ? "border-ok/50"
                                    : "border-line"
                                }`}
                              >
                                <span className="font-mono text-[12.5px] text-faint">
                                  r1x.lol/
                                </span>
                                <input
                                  className="min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-faint"
                                  aria-label={t("another name")}
                                  value={aliasInput}
                                  onChange={(event) => {
                                    setAliasNotice("");
                                    setAliasError("");
                                    setAliasInput(
                                      event.target.value
                                        .toLowerCase()
                                        .replace(/[^a-z0-9-]/g, "")
                                        .slice(0, 20),
                                    );
                                  }}
                                  placeholder={t("another name")}
                                  autoComplete="off"
                                  autoCapitalize="none"
                                  spellCheck={false}
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => void addAlias()}
                                disabled={
                                  aliasBusy || aliasStatus !== "available"
                                }
                                className="shrink-0 rounded-full border border-accent/60 bg-accent/10 px-4 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-accent/15 disabled:cursor-not-allowed disabled:border-line disabled:bg-white/5 disabled:text-faint"
                              >
                                {aliasBusy ? t("saving…") : t("claim")}
                              </button>
                            </div>
                            {aliasInput.trim() !== "" && aliasMessage && (
                              <p
                                className={`mt-1.5 text-[12px] ${
                                  aliasStatus === "available"
                                    ? "text-ok"
                                    : aliasStatus === "checking"
                                      ? "text-faint"
                                      : "text-err"
                                }`}
                              >
                                {aliasMessage}
                              </p>
                            )}
                          </div>
                        ) : (
                          <p className="mt-3 text-[12px] text-faint">
                            {t(
                              "you have used all {max} address slots — remove one to free a slot.",
                              { max: handleLimit },
                            )}
                          </p>
                        )}

                        {(aliasError || aliasNotice) && (
                          <p
                            className={`mt-2 text-[12px] ${
                              aliasError ? "text-err" : "text-ok"
                            }`}
                          >
                            {aliasError || aliasNotice}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="rounded-[16px] border border-line bg-white/5 p-4 sm:col-span-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-[13.5px] font-medium">
                            {t("addresses in the card")}
                          </p>
                          <p className="mt-0.5 text-[12px] leading-relaxed text-faint">
                            {t(
                              "the footer line is built from the chosen addresses. pick a prefix, style and order — it updates live.",
                            )}
                          </p>
                        </div>
                        <span className="rounded-full border border-line bg-ink/5 px-2.5 py-1 font-mono text-[10.5px] text-faint">
                          {profile.cardHandles.length}
                        </span>
                      </div>

                      {profile.cardHandles.length === 0 ? (
                        <p className="mt-3 rounded-[12px] border border-line bg-ink/5 px-3 py-2 text-[12px] leading-relaxed text-faint">
                          {t(
                            "no addresses picked — the footer line stays hidden. use the eye above to add one.",
                          )}
                        </p>
                      ) : (
                        <div className="mt-3 space-y-4">
                          <Field label="prefix">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {[
                                { value: "r1x.lol/", label: "r1x.lol/" },
                                { value: "@", label: "@" },
                                { value: "", label: t("none") },
                              ].map((preset) => (
                                <button
                                  key={preset.value || "none"}
                                  type="button"
                                  onClick={() =>
                                    patch("addressPrefix", preset.value)
                                  }
                                  aria-pressed={
                                    profile.addressPrefix === preset.value
                                  }
                                  className={`rounded-full border px-3 py-1 text-[12px] transition-colors ${
                                    profile.addressPrefix === preset.value
                                      ? "border-accent/60 bg-accent/10 text-ink"
                                      : "border-line bg-white/5 text-muted hover:text-ink"
                                  }`}
                                >
                                  {preset.label}
                                </button>
                              ))}
                              <input
                                className="min-w-[120px] flex-1 rounded-full border border-line bg-white/5 px-3 py-1 text-[12.5px] text-ink outline-none placeholder:text-faint focus:border-accent/50"
                                value={profile.addressPrefix}
                                placeholder="r1x.lol/"
                                maxLength={24}
                                aria-label={t("custom prefix")}
                                onChange={(event) =>
                                  patch("addressPrefix", event.target.value)
                                }
                              />
                            </div>
                          </Field>

                          <Field label={t("nick above the card")}>
                            <input
                              className="w-full rounded-[14px] border border-line bg-white/5 px-3.5 py-2.5 font-mono text-[13px] text-ink outline-none placeholder:text-faint focus:border-accent/50"
                              value={profile.headerNick}
                              placeholder={t("the first address")}
                              maxLength={20}
                              aria-label={t("nick above the card")}
                              onChange={(event) =>
                                patch(
                                  "headerNick",
                                  event.target.value
                                    .toLowerCase()
                                    .replace(/[^a-z0-9-]/g, "")
                                    .slice(0, 20),
                                )
                              }
                            />
                            <p className="mt-1.5 text-[11.5px] leading-relaxed text-faint">
                              {t(
                                "only the label above the card — the copy button still copies your real link",
                              )}
                            </p>
                          </Field>

                          <div>
                            <p className="text-[13px] text-muted">
                              {t("address style")}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {ADDRESS_STYLES.map((style) => (
                                <button
                                  key={style.id}
                                  type="button"
                                  onClick={() =>
                                    patch("addressStyle", style.id)
                                  }
                                  aria-pressed={
                                    profile.addressStyle === style.id
                                  }
                                  title={t(style.hint)}
                                  className={`rounded-full border px-3 py-1 text-[12px] transition-colors ${
                                    profile.addressStyle === style.id
                                      ? "border-accent/60 bg-accent/10 text-ink"
                                      : "border-line bg-white/5 text-muted hover:text-ink"
                                  }`}
                                >
                                  {t(style.name)}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <p className="text-[13px] text-muted">
                              {t("address layout")}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {ADDRESS_LAYOUTS.map((layout) => (
                                <button
                                  key={layout.id}
                                  type="button"
                                  onClick={() =>
                                    patch("addressLayout", layout.id)
                                  }
                                  aria-pressed={
                                    profile.addressLayout === layout.id
                                  }
                                  title={t(layout.hint)}
                                  className={`rounded-full border px-3 py-1 text-[12px] transition-colors ${
                                    profile.addressLayout === layout.id
                                      ? "border-accent/60 bg-accent/10 text-ink"
                                      : "border-line bg-white/5 text-muted hover:text-ink"
                                  }`}
                                >
                                  {t(layout.name)}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <p className="text-[13px] text-muted">
                              {t("address order")}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {profile.cardHandles.map((handle, index) => (
                                <span
                                  key={handle}
                                  className="inline-flex items-center gap-0.5 rounded-full border border-line bg-ink/5 py-1 pl-2.5 pr-1 font-mono text-[11.5px] text-ink/80"
                                >
                                  {addressText(profile, handle)}
                                  <button
                                    type="button"
                                    onClick={() => moveCardHandle(handle, -1)}
                                    disabled={index === 0}
                                    title={t("move earlier")}
                                    aria-label={`${t("move earlier")} ${addressText(profile, handle)}`}
                                    className="grid size-5 place-items-center rounded-full text-faint transition-colors hover:bg-white/10 hover:text-ink disabled:opacity-25"
                                  >
                                    <ArrowLeft className="size-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => moveCardHandle(handle, 1)}
                                    disabled={
                                      index === profile.cardHandles.length - 1
                                    }
                                    title={t("move later")}
                                    aria-label={`${t("move later")} ${addressText(profile, handle)}`}
                                    className="grid size-5 place-items-center rounded-full text-faint transition-colors hover:bg-white/10 hover:text-ink disabled:opacity-25"
                                  >
                                    <ArrowRight className="size-3" />
                                  </button>
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <Field label="role" className="sm:col-span-2">
                      <input
                        className={inputClass}
                        value={profile.role}
                        onChange={(event) => patch("role", event.target.value)}
                      />
                    </Field>

                    <Field label="bio" className="sm:col-span-2">
                      <textarea
                        className={`${inputClass} min-h-[96px] resize-none`}
                        value={profile.bio}
                        onChange={(event) => patch("bio", event.target.value)}
                      />
                    </Field>
                  </div>

                  <div className="mt-6 rounded-[16px] border border-line bg-white/5 p-4">
                    <p className="text-[14px] text-ink">
                      {t("location & time")}
                    </p>
                    <p className="mt-1 text-[12px] leading-relaxed text-faint">
                      {t(
                        "both are off by default. nothing about you is shown until you turn a line on.",
                      )}
                    </p>

                    <div className="mt-3">
                      <Switch
                        label="show location"
                        hint="city and country on the card"
                        checked={profile.showLocation}
                        onChange={(value) => patch("showLocation", value)}
                      />
                    </div>
                    {profile.showLocation && (
                      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                        <Field label="city">
                          <input
                            className={inputClass}
                            placeholder={t("moscow")}
                            value={profile.locationCity}
                            onChange={(event) =>
                              patch("locationCity", event.target.value)
                            }
                          />
                        </Field>
                        <Field label="country">
                          <input
                            className={inputClass}
                            placeholder={t("russia")}
                            value={profile.locationCountry}
                            onChange={(event) =>
                              patch("locationCountry", event.target.value)
                            }
                          />
                        </Field>
                      </div>
                    )}

                    <div className="mt-4">
                      <Switch
                        label="show local time"
                        hint="a live clock with a timezone label"
                        checked={profile.showTime}
                        onChange={(value) => patch("showTime", value)}
                      />
                    </div>
                    {profile.showTime && (
                      <div className="mt-3 flex flex-wrap items-end gap-2">
                        <Field
                          label="timezone"
                          className="min-w-[200px] flex-1"
                        >
                          <input
                            className={inputClass}
                            placeholder="Europe/Moscow"
                            value={profile.timezone}
                            onChange={(event) =>
                              patch("timezone", event.target.value)
                            }
                          />
                        </Field>
                        <button
                          type="button"
                          onClick={useLocalTimezone}
                          className="rounded-full border border-line bg-white/5 px-3.5 py-2 text-[12.5px] text-muted transition-colors hover:text-ink"
                        >
                          {t("use mine")}
                        </button>
                      </div>
                    )}
                    <p className="mt-2 text-[11.5px] text-faint">
                      {t(
                        "an empty timezone follows the visitor's clock. timezones look like Europe/Moscow.",
                      )}
                    </p>

                    <div className="mt-4 border-t border-line pt-3">
                      <p className="text-[12.5px] text-muted">
                        {t("where it sits")}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {(
                          [
                            ["stats", "stats row"],
                            ["block", "own line"],
                            ["pill", "chip"],
                          ] as const
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => patch("locationDisplay", id)}
                            className={`rounded-full border px-3 py-1.5 text-[12.5px] transition-colors ${
                              profile.locationDisplay === id
                                ? "border-accent/60 bg-accent/10 text-ink"
                                : "border-line bg-white/5 text-muted hover:text-ink"
                            }`}
                          >
                            {t(label)}
                          </button>
                        ))}
                      </div>
                      {profile.locationDisplay !== "stats" && (
                        <p className="mt-2 text-[11.5px] text-faint">
                          {t(
                            "own line and chip move the place and clock out of the counters into a block above them.",
                          )}
                        </p>
                      )}

                      <div className="mt-3">
                        <Switch
                          label="pin icon"
                          hint="turn off for plain words"
                          checked={profile.locationIcon}
                          onChange={(value) => patch("locationIcon", value)}
                        />
                      </div>

                      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                        <Field label="emoji instead of the pin">
                          <input
                            className={inputClass}
                            placeholder="📍"
                            maxLength={8}
                            value={profile.locationEmoji}
                            onChange={(event) =>
                              patch("locationEmoji", event.target.value)
                            }
                          />
                        </Field>
                        <Field label="prefix">
                          <input
                            className={inputClass}
                            placeholder={t("based in")}
                            maxLength={24}
                            value={profile.locationPrefix}
                            onChange={(event) =>
                              patch("locationPrefix", event.target.value)
                            }
                          />
                        </Field>
                      </div>

                      <div className="mt-3">
                        <Range
                          label="size"
                          value={profile.locationScale}
                          min={90}
                          max={150}
                          step={5}
                          suffix="%"
                          onChange={(value) => patch("locationScale", value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {tab === "colors" && (
                <div className="space-y-5">
                  <p className="text-[14px] text-muted">
                    tint the gradient, the card glow and any uploaded background
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {PALETTES.map((palette) => {
                      const active =
                        palette.hueA === profile.hueA &&
                        palette.hueB === profile.hueB;
                      return (
                        <button
                          key={t(palette.name)}
                          type="button"
                          onClick={() => {
                            patch("hueA", palette.hueA);
                            patch("hueB", palette.hueB);
                          }}
                          className={`flex items-center gap-2.5 rounded-full border py-1.5 pl-1.5 pr-4 transition-colors ${
                            active
                              ? "border-accent/60 bg-accent/10"
                              : "border-line hover:bg-white/10"
                          }`}
                        >
                          <span
                            className="size-8 rounded-full ring-1 ring-inset ring-white/30"
                            style={{
                              backgroundImage: `linear-gradient(135deg, oklch(0.86 0.12 ${palette.hueA}), oklch(0.62 0.14 ${palette.hueB}))`,
                            }}
                          />
                          <span className="text-[13.5px] text-ink/80">
                            {t(palette.name)}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-[16px] border border-line bg-white/5 p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-[14px] font-medium">{t("fine tuning")}</p>
                      <span className="font-mono text-[11.5px] text-faint">
                        {profile.hueA}° / {profile.hueB}°
                      </span>
                    </div>
                    <div className="mt-3 space-y-3">
                      <Range
                        label="first hue"
                        value={profile.hueA}
                        min={0}
                        max={360}
                        onChange={(value) => patch("hueA", value)}
                      />
                      <Range
                        label="second hue"
                        value={profile.hueB}
                        min={0}
                        max={360}
                        onChange={(value) => patch("hueB", value)}
                      />
                      <Range
                        label="color strength"
                        value={profile.colorIntensity}
                        min={0}
                        max={100}
                        suffix="%"
                        onChange={(value) => patch("colorIntensity", value)}
                      />
                    </div>

                    <div className="mt-4">
                      <Switch
                        label="animated gradient"
                        hint="turn off to freeze the background lights"
                        checked={profile.gradientMotion}
                        onChange={(value) => patch("gradientMotion", value)}
                      />
                    </div>
                  </div>

                  <div className="rounded-[16px] border border-line bg-white/5 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[14px] font-medium">
                        {t("text colours")}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          update((current) => ({
                            ...current,
                            nameHue: -1,
                            linkHue: -1,
                            bioHue: -1,
                          }))
                        }
                        className="rounded-full border border-line px-2.5 py-1 text-[11.5px] text-muted transition-colors hover:bg-white/10 hover:text-ink"
                      >
                        {t("palette")}
                      </button>
                    </div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-faint">
                      {t("each one follows the palette until you move it.")}
                    </p>
                    <div className="mt-3 space-y-3">
                      <Range
                        label="name colour"
                        value={
                          profile.nameHue >= 0 ? profile.nameHue : profile.hueA
                        }
                        min={0}
                        max={360}
                        onChange={(value) => patch("nameHue", value)}
                      />
                      <Range
                        label="link colour"
                        value={
                          profile.linkHue >= 0 ? profile.linkHue : profile.hueA
                        }
                        min={0}
                        max={360}
                        onChange={(value) => patch("linkHue", value)}
                      />
                      <Range
                        label="bio colour"
                        value={
                          profile.bioHue >= 0 ? profile.bioHue : profile.hueA
                        }
                        min={0}
                        max={360}
                        onChange={(value) => patch("bioHue", value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {tab === "background" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => {
                        clearBackground();
                      }}
                      className={`rounded-[16px] border p-4 text-left transition-colors ${
                        profile.background
                          ? "border-line bg-white/5 hover:bg-white/10"
                          : "border-accent/60 bg-accent/10"
                      }`}
                    >
                      <span className="block text-[14.5px] font-semibold">{t("gradient")}</span>
                      <span className="mt-1 block text-[13px] text-muted">{t("moves on its own, uses your colors")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        patch("background", VIDEO_PRESET);
                        patch("mediaType", "video");
                      }}
                      className={`rounded-[16px] border p-4 text-left transition-colors ${
                        profile.background === VIDEO_PRESET
                          ? "border-accent/60 bg-accent/10"
                          : "border-line bg-white/5 hover:bg-white/10"
                      }`}
                    >
                      <span className="block text-[14.5px] font-semibold">{t("demo loop")}</span>
                      <span className="mt-1 block text-[13px] text-muted">{t("silent blue video, plays full screen")}</span>
                    </button>
                  </div>

                  <div>
                    <p className="text-[14px] text-muted">{t("overlay effect")}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {BG_EFFECTS.map((effect) => {
                        const active = profile.bgEffect === effect.id;
                        return (
                          <button
                            key={effect.id}
                            type="button"
                            onClick={() => patch("bgEffect", effect.id)}
                            className={`rounded-full border px-3 py-2 text-[13px] transition-colors ${
                              active
                                ? "border-accent/60 bg-accent/10 text-ink"
                                : "border-line bg-white/5 text-muted hover:bg-white/10 hover:text-ink"
                            }`}
                            title={t(effect.hint)}
                          >
                            {t(effect.name)}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-3">
                      <Range
                        label="effect strength"
                        value={profile.fxIntensity}
                        min={0}
                        max={150}
                        suffix="%"
                        disabled={profile.bgEffect === "none"}
                        onChange={(value) => patch("fxIntensity", value)}
                      />
                    </div>
                  </div>

                  <div className="rounded-[16px] border border-line bg-white/5 p-4">
                    <p className="text-[14px] font-medium">{t("readability")}</p>
                    <p className="mt-0.5 text-[12.5px] text-faint">{t("keeps text readable over bright photos and videos")}</p>
                    <div className="mt-3 space-y-3">
                      <Range
                        label="darken background"
                        value={profile.bgDim}
                        min={0}
                        max={90}
                        suffix="%"
                        onChange={(value) => patch("bgDim", value)}
                      />
                      <Range
                        label="blur"
                        value={profile.bgBlur}
                        min={0}
                        max={24}
                        suffix="px"
                        onChange={(value) => patch("bgBlur", value)}
                      />
                      <Range
                        label="saturation"
                        value={profile.bgSaturation}
                        min={40}
                        max={160}
                        suffix="%"
                        onChange={(value) => patch("bgSaturation", value)}
                      />
                    </div>

                    <div className="mt-2">
                      <Switch
                        label="vignette"
                        hint="darken the edges of the page"
                        checked={profile.vignette}
                        onChange={(value) => patch("vignette", value)}
                      />
                    </div>
                  </div>

                  {profile.mediaType === "video" && profile.background && (
                    <div className="rounded-[16px] border border-line bg-white/5 p-4">
                      <p className="text-[14px] font-medium">{t("background video")}</p>
                      <div className="mt-3">
                        <Range
                          label="speed"
                          value={profile.bgSpeed}
                          min={0.25}
                          max={2}
                          step={0.25}
                          suffix="×"
                          disabled={profile.bgPaused}
                          onChange={(value) => patch("bgSpeed", value)}
                        />
                      </div>
                      <div className="mt-2">
                        <Switch
                          label="pause video"
                          hint="freeze on the current frame"
                          checked={profile.bgPaused}
                          onChange={(value) => patch("bgPaused", value)}
                        />
                      </div>
                    </div>
                  )}

                  <div className="rounded-[16px] border border-dashed border-line-strong p-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => backgroundInput.current?.click()}
                        className="inline-flex items-center gap-2 rounded-full border border-line bg-white/5 px-4 py-2 text-[13.5px] text-ink/80 transition-colors hover:bg-white/10"
                      >
                        <Upload className="size-3.5" strokeWidth={2} />{t("upload your own")}</button>
                      <span className="text-[12.5px] text-faint">
                        images up to {maxUploadMb("image", hasPro(profile))} MB ·
                        video up to {maxUploadMb("video", hasPro(profile))} MB
                      </span>
                      {profile.background && (
                        <button
                          type="button"
                          onClick={clearBackground}
                          className="ml-auto text-[13px] text-muted transition-colors hover:text-ink"
                        >{t("remove")}</button>
                      )}
                    </div>

                    <p className="mt-2 font-mono text-[12px] text-faint">
                      {profile.background
                        ? profile.background.startsWith("idb:")
                          ? `uploaded ${profile.mediaType}`
                          : profile.background
                        : "nothing uploaded"}
                    </p>

                    <input
                      ref={backgroundInput}
                      type="file"
                      accept="video/*,image/*"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void uploadBackground(file);
                        event.target.value = "";
                      }}
                    />
                  </div>

                  <div className="rounded-[16px] border border-line bg-white/5 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[14px] text-ink">{t("stickers")}</p>
                      <span className="font-mono text-[11px] text-faint">
                        {profile.stickers.length}/{MAX_STICKERS}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] leading-relaxed text-faint">
                      {t(
                        "images and gifs pinned to the background, behind the card. drag one in the preview to move it.",
                      )}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {profile.stickers.map((sticker) => (
                        <button
                          key={sticker.id}
                          type="button"
                          onClick={() => setSelectedSticker(sticker.id)}
                          aria-label={t("edit sticker")}
                          className={`grid size-14 place-items-center rounded-[12px] border p-1.5 transition-colors ${
                            activeSticker?.id === sticker.id
                              ? "border-accent/70 bg-accent/10"
                              : "border-line bg-black/30 hover:border-line-strong"
                          }`}
                        >
                          <StickerThumb src={sticker.src} />
                        </button>
                      ))}

                      {profile.stickers.length < MAX_STICKERS && (
                        <button
                          type="button"
                          onClick={() => stickerInput.current?.click()}
                          disabled={uploading}
                          className="grid size-14 place-items-center rounded-[12px] border border-dashed border-line-strong text-muted transition-colors hover:border-accent/60 hover:text-ink disabled:opacity-40"
                        >
                          <Plus className="size-4" strokeWidth={2.2} />
                        </button>
                      )}
                    </div>

                    {profile.stickers.length > 0 &&
                      activeSticker &&
                      (() => {
                        const sticker = activeSticker;
                        return (
                          <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <Range
                              label="size"
                              value={sticker.size}
                              min={40}
                              max={320}
                              step={5}
                              suffix="px"
                              onChange={(value) =>
                                patchSticker(sticker.id, { size: value })
                              }
                            />
                            <Range
                              label="rotate"
                              value={sticker.rotate}
                              min={-45}
                              max={45}
                              suffix="°"
                              onChange={(value) =>
                                patchSticker(sticker.id, { rotate: value })
                              }
                            />
                            <Range
                              label="opacity"
                              value={sticker.opacity}
                              min={10}
                              max={100}
                              suffix="%"
                              onChange={(value) =>
                                patchSticker(sticker.id, { opacity: value })
                              }
                            />
                            <Range
                              label="horizontal"
                              value={sticker.x}
                              min={1}
                              max={99}
                              suffix="%"
                              onChange={(value) =>
                                patchSticker(sticker.id, { x: value })
                              }
                            />
                            <Range
                              label="vertical"
                              value={sticker.y}
                              min={1}
                              max={99}
                              suffix="%"
                              onChange={(value) =>
                                patchSticker(sticker.id, { y: value })
                              }
                            />
                            <div className="flex items-end justify-between gap-2">
                              <Switch
                                label="float"
                                hint="slow bobbing"
                                checked={sticker.float}
                                onChange={(value) =>
                                  patchSticker(sticker.id, { float: value })
                                }
                              />
                              <button
                                type="button"
                                onClick={() => removeSticker(sticker.id)}
                                className="shrink-0 text-[13px] text-muted transition-colors hover:text-err"
                              >
                                {t("remove")}
                              </button>
                            </div>
                          </div>
                        );
                      })()}

                    <input
                      ref={stickerInput}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void addSticker(file);
                        event.target.value = "";
                      }}
                    />
                    {stickerError && (
                      <p className="mt-2 text-[12px] text-err">{stickerError}</p>
                    )}
                  </div>
                </div>
              )}

              {tab === "player" && (
                <div className="grid grid-cols-1 gap-3">
                  <Switch
                    label="show player"
                    hint="hide it without deleting the track"
                    checked={profile.showPlayer}
                    onChange={(value) => patch("showPlayer", value)}
                  />

                  <div>
                    <p className="text-[14px] text-muted">{t("player style")}</p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-3">
                      {PLAYER_STYLES.map((style) => {
                        const active = profile.playerStyle === style.id;
                        return (
                          <button
                            key={style.id}
                            type="button"
                            onClick={() => patch("playerStyle", style.id)}
                            className={`rounded-[14px] border px-3 py-2.5 text-left transition-colors ${
                              active
                                ? "border-accent/60 bg-accent/10"
                                : "border-line hover:bg-white/10"
                            }`}
                          >
                            <span className="block text-[13.5px] font-medium">
                              {t(style.name)}
                            </span>
                            <span className="block text-[11.5px] text-faint">
                              {t(style.hint)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="text-[14px] text-muted">{t("placement")}</p>
                    <p className="mt-0.5 text-[12.5px] text-faint">
                      pin the player to a page corner, or keep it inside the card
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {PLAYER_CORNERS.map((corner) => {
                        const active = profile.playerCorner === corner.id;
                        return (
                          <button
                            key={corner.id}
                            type="button"
                            onClick={() => patch("playerCorner", corner.id)}
                            title={t(corner.hint)}
                            className={`rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
                              active
                                ? "border-accent/60 bg-accent/10 text-ink"
                                : "border-line bg-white/5 text-muted hover:bg-white/10 hover:text-ink"
                            }`}
                          >
                            {t(corner.name)}
                          </button>
                        );
                      })}
                    </div>

                    {profile.playerCorner === "free" && (
                      <div className="mt-3 rounded-[14px] border border-line bg-white/5 p-3">
                        <Range
                          label="horizontal"
                          value={profile.playerX}
                          min={5}
                          max={95}
                          suffix="%"
                          onChange={(value) => patch("playerX", value)}
                        />
                        <div className="mt-2">
                          <Range
                            label="vertical"
                            value={profile.playerY}
                            min={5}
                            max={95}
                            suffix="%"
                            onChange={(value) => patch("playerY", value)}
                          />
                        </div>
                        <p className="mt-2 text-[11.5px] text-faint">{t("or drag the handle in the preview")}</p>
                      </div>
                    )}
                  </div>

                  <Field label="track title">
                    <input
                      className={inputClass}
                      value={profile.trackTitle}
                      onChange={(event) =>
                        patch("trackTitle", event.target.value)
                      }
                    />
                  </Field>

                  <Switch
                    label="scrolling track title"
                    hint="long names slide forward instead of getting cut"
                    checked={profile.playerTitleScroll}
                    onChange={(value) => patch("playerTitleScroll", value)}
                  />

                  <Field label="audio url">
                    <input
                      className={`${inputClass} font-mono text-[13.5px]`}
                      value={profile.trackUrl}
                      onChange={(event) => patch("trackUrl", event.target.value)}
                    />
                  </Field>

                  <div className="rounded-[16px] border border-dashed border-line-strong p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => trackInput.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/5 px-3 py-1.5 text-[13px] text-ink/80 transition-colors hover:bg-white/10"
                      >
                        <Upload className="size-3.5" strokeWidth={2} />
                        {isStoredMedia(profile.trackUrl)
                          ? "replace track"
                          : "upload track"}
                      </button>
                      {isStoredMedia(profile.trackUrl) && (
                        <button
                          type="button"
                          onClick={clearTrack}
                          className="rounded-full px-2.5 py-1.5 text-[13px] text-muted transition-colors hover:text-ink"
                        >{t("remove")}</button>
                      )}
                      <span className="text-[12px] text-faint">
                        mp3 · wav · ogg · m4a · flac · up to{" "}
                        {maxUploadMb("audio", hasPro(profile))} MB
                      </span>
                    </div>

                    <p className="mt-1.5 font-mono text-[11.5px] text-faint">
                      {isStoredMedia(profile.trackUrl)
                        ? `uploaded audio · ${profile.trackTitle || "untitled"}`
                        : "or paste a direct audio url above"}
                    </p>

                    <input
                      ref={trackInput}
                      type="file"
                      accept={AUDIO_ACCEPT}
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void uploadTrack(file);
                        event.target.value = "";
                      }}
                    />

                    {audioError && (
                      <p className="mt-1.5 text-[12px] text-err">{audioError}</p>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const previous = profileRef.current.trackUrl;
                        commit({
                          ...profileRef.current,
                          trackUrl: TRACK_PRESET,
                        });
                        void deleteStoredMedia(previous);
                      }}
                      className="rounded-full border border-line bg-white/5 px-3.5 py-2 text-[13px] text-ink/75 transition-colors hover:bg-white/10"
                    >{t("use demo track")}</button>
                    <button
                      type="button"
                      onClick={clearTrack}
                      className="rounded-full px-3.5 py-2 text-[13px] text-muted transition-colors hover:text-ink"
                    >{t("remove")}</button>
                  </div>

                  <div className="rounded-[16px] border border-line bg-white/5 p-4">
                    <Range
                      label="default volume"
                      value={profile.playerVolume}
                      min={0}
                      max={100}
                      suffix="%"
                      disabled={!profile.showPlayer}
                      onChange={(value) => patch("playerVolume", value)}
                    />
                    <div className="mt-3 space-y-2">
                      <Switch
                        label="autoplay"
                        hint="browsers may wait for the first click"
                        checked={profile.playerAutoplay}
                        onChange={(value) => patch("playerAutoplay", value)}
                      />
                      <Switch
                        label="loop the track"
                        checked={profile.playerLoop}
                        onChange={(value) => patch("playerLoop", value)}
                      />
                      <Switch
                        label="waveform bars"
                        hint="off = a thin progress line"
                        checked={profile.playerBars}
                        onChange={(value) => patch("playerBars", value)}
                      />
                      <Switch
                        label="show time"
                        checked={profile.playerTime}
                        onChange={(value) => patch("playerTime", value)}
                      />
                      <Switch
                        label="hide the player"
                        hint="the track keeps playing with nothing on screen"
                        checked={profile.playerHidden}
                        disabled={!profile.showPlayer}
                        onChange={(value) => patch("playerHidden", value)}
                      />
                    </div>

                    {profile.playerAutoplay && (
                      <p className="mt-3 text-[12px] leading-relaxed text-faint">
                        visitors see a “click to enter...” screen first — that
                        click is what lets the browser start the track.
                      </p>
                    )}

                    {profile.playerHidden && !profile.playerAutoplay && (
                      <p className="mt-3 text-[12px] leading-relaxed text-faint">
                        hidden player + no autoplay leaves visitors no button to
                        start the track with — they would hear nothing.
                      </p>
                    )}
                  </div>

                  <div className="rounded-[16px] border border-line bg-white/5 p-4">
                    <Switch
                      label="audio-reactive visuals"
                      hint="card glow, avatar halo and cursor breathe with the track"
                      checked={profile.audioReact}
                      onChange={(value) => patch("audioReact", value)}
                    />

                    <div
                      className={`mt-3 transition-opacity ${
                        profile.audioReact ? "" : "pointer-events-none opacity-40"
                      }`}
                    >
                      <Range
                        label="reaction strength"
                        value={profile.audioReactStrength}
                        min={0}
                        max={200}
                        suffix="%"
                        onChange={(value) =>
                          patch("audioReactStrength", value)
                        }
                      />
                    </div>

                    <p className="mt-2 text-[11.5px] leading-relaxed text-faint">
                      uploaded and same-site tracks react; an external audio URL
                      can&apos;t be analysed without CORS.
                    </p>
                  </div>

                  <div className="rounded-[16px] border border-line bg-white/5 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[14px] font-medium">{t("play button")}</p>
                      <div className="flex items-center gap-2">
                        <span
                          className="size-6 rounded-full ring-1 ring-inset ring-white/30"
                          style={{
                            backgroundImage:
                              profile.playHue >= 0
                                ? `linear-gradient(135deg, oklch(0.92 0.13 ${profile.playHue}), oklch(0.8 0.17 ${(profile.playHue + 20) % 360}))`
                                : `linear-gradient(135deg, oklch(0.92 0.13 ${profile.hueA}), oklch(0.8 0.17 ${profile.hueB}))`,
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => patch("playHue", -1)}
                          disabled={profile.playHue < 0}
                          className="rounded-full border border-line px-2.5 py-1 text-[11.5px] text-muted transition-colors hover:bg-white/10 hover:text-ink disabled:opacity-40"
                        >
                          palette
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 space-y-3">
                      <Range
                        label="opacity"
                        value={profile.playOpacity}
                        min={0}
                        max={100}
                        suffix="%"
                        onChange={(value) => patch("playOpacity", value)}
                      />
                      <Range
                        label="blur"
                        value={profile.playBlur}
                        min={0}
                        max={20}
                        suffix="px"
                        onChange={(value) => patch("playBlur", value)}
                      />
                      <Range
                        label={
                          profile.playHue >= 0 ? "color" : "color (palette)"
                        }
                        value={
                          profile.playHue >= 0 ? profile.playHue : profile.hueA
                        }
                        min={0}
                        max={360}
                        onChange={(value) => patch("playHue", value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {tab === "links" && (
                <div>
                  <div>
                    <p className="text-[14px] text-muted">{t("link style")}</p>
                    <p className="mt-0.5 text-[12.5px] text-faint">
                      {t(
                        "auto keeps each preset's own look — any other style applies to the whole card",
                      )}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {LINK_STYLES.map((style) => {
                        const active = profile.linkStyle === style.id;
                        return (
                          <button
                            key={style.id}
                            type="button"
                            onClick={() => patch("linkStyle", style.id)}
                            title={t(style.hint)}
                            className={`rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
                              active
                                ? "border-accent/60 bg-accent/10 text-ink"
                                : "border-line bg-white/5 text-muted hover:bg-white/10 hover:text-ink"
                            }`}
                          >
                            {t(style.name)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-4">
                    <p className="text-[14px] text-muted">{t("hover effect")}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {LINK_HOVERS.map((effect) => {
                        const active = profile.linkHover === effect.id;
                        return (
                          <button
                            key={effect.id}
                            type="button"
                            onClick={() => patch("linkHover", effect.id)}
                            title={t(effect.hint)}
                            className={`rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
                              active
                                ? "border-accent/60 bg-accent/10 text-ink"
                                : "border-line bg-white/5 text-muted hover:bg-white/10 hover:text-ink"
                            }`}
                          >
                            {t(effect.name)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-3">
                    <Switch
                      label="hover previews"
                      hint="a floating card with the site favicon, or your own image"
                      checked={profile.linkPreviews}
                      onChange={(value) => patch("linkPreviews", value)}
                    />
                  </div>

                  <div>
                    <p className="mt-4 text-[14px] text-muted">{t("quick add")}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {QUICK_SOCIALS.map((item) => (
                        <button
                          key={item.icon}
                          type="button"
                          onClick={() => addQuickLink(item)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/5 px-3 py-1.5 text-[13px] text-ink/80 transition-colors hover:border-accent/50 hover:bg-white/10 hover:text-ink"
                        >
                          <LinkIcon name={item.icon} className="size-3.5" />
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    {profile.links.map((link) => (
                      <div
                        key={link.id}
                        className="grid grid-cols-1 gap-2 rounded-[16px] border border-line bg-white/5 p-3 sm:grid-cols-[110px_1fr_1fr_auto]"
                      >
                        <select
                          value={link.icon}
                          onChange={(event) =>
                            patchLink(link.id, {
                              icon: event.target.value as IconName,
                            })
                          }
                          className="rounded-[10px] border border-line bg-[#101b2e] px-2 py-2.5 text-[13.5px] text-ink/80 outline-none"
                        >
                          {ICON_OPTIONS.map((icon) => (
                            <option key={icon} value={icon}>
                              {icon}
                            </option>
                          ))}
                        </select>
                        <input
                          className={inputClass}
                          value={link.label}
                          onChange={(event) =>
                            patchLink(link.id, { label: event.target.value })
                          }
                        />
                        <input
                          className={`${inputClass} font-mono text-[13.5px]`}
                          value={link.url}
                          onChange={(event) =>
                            patchLink(link.id, { url: event.target.value })
                          }
                        />
                        <button
                          type="button"
                          onClick={() => removeLink(link.id)}
                          aria-label="Remove link"
                          className="grid place-items-center rounded-[10px] border border-line px-3 text-faint transition-colors hover:border-red-400/60 hover:text-red-400"
                        >
                          <Trash2 className="size-4" strokeWidth={1.8} />
                        </button>
                        <input
                          className={`${inputClass} font-mono text-[12.5px] sm:col-span-4`}
                          value={link.preview ?? ""}
                          placeholder="hover preview image url — empty = site favicon"
                          onChange={(event) =>
                            patchLink(link.id, { preview: event.target.value })
                          }
                        />
                        <div className="flex flex-wrap items-center gap-2 sm:col-span-4">
                          <input
                            className={`${inputClass} min-w-[160px] flex-1`}
                            value={link.group ?? ""}
                            maxLength={24}
                            placeholder={t("group — empty means no heading")}
                            onChange={(event) =>
                              patchLink(link.id, { group: event.target.value })
                            }
                          />
                          <button
                            type="button"
                            onClick={() => toggleFeaturedLink(link.id)}
                            className={`rounded-full border px-3 py-2 text-[12.5px] transition-colors ${
                              link.featured
                                ? "border-accent/60 bg-accent/10 text-ink"
                                : "border-line bg-white/5 text-muted hover:text-ink"
                            }`}
                          >
                            {link.featured ? t("featured") : t("make featured")}
                          </button>
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-white/5 px-3 py-2 text-[12.5px] text-ink/75 transition-colors hover:bg-white/10 hover:text-ink">
                            <Upload className="size-3.5" strokeWidth={2} />
                            {link.iconImage ? t("replace icon") : t("icon image")}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) void uploadLinkIcon(link.id, file);
                                event.target.value = "";
                              }}
                            />
                          </label>
                          {link.iconImage && (
                            <button
                              type="button"
                              onClick={() => clearLinkIcon(link.id)}
                              className="rounded-full px-2.5 py-2 text-[12.5px] text-muted transition-colors hover:text-ink"
                            >
                              {t("remove")}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {linkIconError && (
                    <p className="mt-2 text-[13px] text-err">{linkIconError}</p>
                  )}

                  <button
                    type="button"
                    onClick={addLink}
                    className="mt-3 inline-flex items-center gap-2 rounded-full border border-dashed border-line-strong px-4 py-2 text-[13.5px] text-muted transition-colors hover:border-accent/60 hover:text-ink"
                  >
                    <Plus className="size-3.5" strokeWidth={2.2} />{t("add link")}</button>
                </div>
              )}

              {tab === "card" && (
                <div className="space-y-6">
                  <div>
                    <p className="text-[14px] text-muted">{t("quick looks")}</p>
                    <p className="mt-0.5 text-[12.5px] text-faint">
                      one click restyles everything — your name, links and media
                      stay exactly as they are.
                    </p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {LOOKS.map((look) => (
                        <button
                          key={look.id}
                          type="button"
                          onClick={() => applyLook(look)}
                          className="group flex items-center gap-3 rounded-[14px] border border-line p-2.5 text-left transition-colors hover:border-accent/40 hover:bg-white/10"
                        >
                          <span
                            className="size-8 shrink-0 rounded-full border border-white/15"
                            style={{
                              background: `linear-gradient(135deg, oklch(0.84 0.15 ${
                                look.patch.hueA ?? 195
                              }), oklch(0.68 0.17 ${look.patch.hueB ?? 255}))`,
                            }}
                          />
                          <span className="min-w-0">
                            <span className="block text-[14px] font-semibold">
                              {t(look.name)}
                            </span>
                            <span className="block truncate text-[11.5px] text-faint">
                              {t(look.hint)}
                            </span>
                          </span>
                          <Sparkles
                            className="ml-auto size-3.5 shrink-0 text-faint transition-colors group-hover:text-accent"
                            strokeWidth={1.8}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[14px] text-muted">{t("card photo")}</p>
                    <p className="mt-0.5 text-[12.5px] text-faint">
                      {t(
                        "a full photo for the cover, canvas, polaroid and magazine layouts — separate from the avatar.",
                      )}
                    </p>

                    <div className="mt-3 flex items-center gap-3 rounded-[16px] border border-line bg-white/5 p-3">
                      {profile.photo ? (
                        <CardPhoto
                          profile={profile}
                          className="h-16 w-24 shrink-0 rounded-[10px]"
                        />
                      ) : (
                        <span className="grid h-16 w-24 shrink-0 place-items-center rounded-[10px] border border-line bg-white/5 text-faint">
                          <ImageIcon className="size-6" strokeWidth={1.5} />
                        </span>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] text-muted">
                          {t("photo")}{" "}
                          {uploading
                            ? `· ${t("uploading…")}`
                            : `· ${t("up to 15 mb")}`}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => photoInput.current?.click()}
                            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/5 px-3 py-1.5 text-[13px] text-ink/75 transition-colors hover:bg-white/10"
                          >
                            <Upload className="size-3.5" strokeWidth={2} />
                            {t("upload")}
                          </button>
                          {profile.photo && (
                            <button
                              type="button"
                              onClick={clearPhoto}
                              className="rounded-full px-2.5 py-1.5 text-[13px] text-muted transition-colors hover:text-ink"
                            >
                              {t("reset")}
                            </button>
                          )}
                        </div>
                        {photoError && (
                          <p className="mt-1.5 text-[12px] text-red-400">
                            {photoError}
                          </p>
                        )}
                      </div>

                      <input
                        ref={photoInput}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) void uploadPhoto(file);
                          event.target.value = "";
                        }}
                      />
                    </div>

                    {profile.photo && (
                      <div className="mt-3 rounded-[14px] border border-dashed border-line-strong p-3">
                        <div className="flex items-start gap-4">
                          <div
                            onPointerDown={startPhotoDrag}
                            title="drag to choose the center"
                            className="relative h-24 w-32 shrink-0 cursor-grab touch-none select-none overflow-hidden rounded-[10px] active:cursor-grabbing"
                          >
                            <CardPhoto
                              profile={profile}
                              className="absolute inset-0"
                            />
                            <span className="pointer-events-none absolute inset-x-4 top-1/2 h-px bg-white/25" />
                            <span className="pointer-events-none absolute inset-y-4 left-1/2 w-px bg-white/25" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-[13.5px] font-medium">
                                {t("photo framing")}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  patch("photoZoom", 100);
                                  patch("photoX", 50);
                                  patch("photoY", 50);
                                }}
                                className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted transition-colors hover:bg-white/10 hover:text-ink"
                              >
                                {t("reset")}
                              </button>
                            </div>

                            <div className="mt-2 space-y-2">
                              <Range
                                label="zoom"
                                value={profile.photoZoom}
                                min={100}
                                max={220}
                                suffix="%"
                                onChange={(value) => patch("photoZoom", value)}
                              />
                              <Range
                                label="horizontal"
                                value={profile.photoX}
                                min={0}
                                max={100}
                                suffix="%"
                                onChange={(value) => patch("photoX", value)}
                              />
                              <Range
                                label="vertical"
                                value={profile.photoY}
                                min={0}
                                max={100}
                                suffix="%"
                                onChange={(value) => patch("photoY", value)}
                              />
                            </div>

                            <div className="mt-2 flex gap-1.5">
                              {(["cover", "contain"] as const).map((fit) => (
                                <button
                                  key={fit}
                                  type="button"
                                  onClick={() => patch("photoFit", fit)}
                                  className={`rounded-full border px-3 py-1 text-[12px] transition-colors ${
                                    profile.photoFit === fit
                                      ? "border-accent/60 bg-accent/10 text-ink"
                                      : "border-line bg-white/5 text-muted hover:text-ink"
                                  }`}
                                >
                                  {t(fit === "cover" ? "fill the frame" : "fit the whole photo")}
                                </button>
                              ))}
                            </div>

                            <p className="mt-2 text-[11.5px] text-faint">
                              {t("or drag the preview to pick the center")}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="text-[14px] text-muted">{t("layout")}</p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {LAYOUTS.map((layout) => {
                        const active = profile.layout === layout.id;
                        return (
                          <button
                            key={layout.id}
                            type="button"
                            onClick={() => patch("layout", layout.id)}
                            className={`rounded-[16px] border p-2.5 text-left transition-colors ${
                              active
                                ? "border-accent/60 bg-accent/10"
                                : "border-line hover:bg-white/10"
                            }`}
                          >
                            <LayoutPreview id={layout.id} />
                            <span className="mt-2 flex items-baseline justify-between gap-2">
                              <span className="text-[14px] font-semibold">
                                {t(layout.name)}
                              </span>
                              <span className="text-[11.5px] text-faint">
                                {t(layout.hint)}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="text-[14px] text-muted">{t("card surface")}</p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {CARD_STYLES.map((style) => {
                        const active = profile.card === style.id;
                        return (
                          <button
                            key={style.id}
                            type="button"
                            onClick={() => patch("card", style.id)}
                            className={`rounded-[14px] border px-3.5 py-3 text-left transition-colors ${
                              active
                                ? "border-accent/60 bg-accent/10"
                                : "border-line hover:bg-white/10"
                            }`}
                          >
                            <span className="block text-[14px] font-medium">
                              {t(style.name)}
                            </span>
                            <span className="block text-[12px] text-faint">
                              {t(style.hint)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[12.5px] text-muted">
                      <span>{t("corner radius")}</span>
                      <span className="font-mono">{profile.cardRadius}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={44}
                      step={1}
                      value={profile.cardRadius}
                      onChange={(event) =>
                        patch("cardRadius", Number(event.target.value))
                      }
                      className="mt-2 w-full accent-[#87fbea]"
                    />
                  </div>

                  <div className="rounded-[16px] border border-line bg-white/5 p-4">
                    <label className="flex items-center justify-between gap-4">
                      <span>
                        <span className="block text-[14px] font-medium">
                          {t("corner glow")}
                        </span>
                        <span className="block text-[12.5px] text-faint">
                          {t("the soft light in the card's top corner")}
                        </span>
                      </span>
                      <input
                        type="checkbox"
                        checked={profile.cardGlow !== false}
                        onChange={(event) =>
                          patch("cardGlow", event.target.checked)
                        }
                        className="size-5 accent-[#87fbea]"
                      />
                    </label>
                  </div>

                  <div>
                    <p className="text-[14px] text-muted">{t("gradient border")}</p>
                    <p className="mt-0.5 text-[12.5px] text-faint">{t("a light that travels around the edge of the card")}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {CARD_BORDERS.map((mode) => {
                        const active = profile.cardBorder === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => patch("cardBorder", mode.id)}
                            title={t(mode.hint)}
                            className={`rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
                              active
                                ? "border-accent/60 bg-accent/10 text-ink"
                                : "border-line bg-white/5 text-muted hover:bg-white/10 hover:text-ink"
                            }`}
                          >
                            {t(mode.name)}
                          </button>
                        );
                      })}
                    </div>

                    <div
                      className={`mt-3 rounded-[16px] border border-line bg-white/5 p-4 ${
                        profile.cardBorder === "off"
                          ? "pointer-events-none opacity-40"
                          : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[13.5px] font-medium">{t("border tuning")}</p>
                        <button
                          type="button"
                          onClick={() => patch("cardBorderHue", -1)}
                          disabled={profile.cardBorderHue < 0}
                          className="rounded-full border border-line px-2.5 py-1 text-[11.5px] text-muted transition-colors hover:bg-white/10 hover:text-ink disabled:opacity-40"
                        >
                          palette
                        </button>
                      </div>
                      <div className="mt-3 grid gap-3 sm:grid-cols-3">
                        <Range
                          label="width"
                          value={profile.cardBorderWidth}
                          min={1}
                          max={6}
                          suffix="px"
                          onChange={(value) => patch("cardBorderWidth", value)}
                        />
                        <Range
                          label="speed"
                          value={profile.cardBorderSpeed}
                          min={2}
                          max={20}
                          suffix="s"
                          onChange={(value) => patch("cardBorderSpeed", value)}
                        />
                        <Range
                          label="opacity"
                          value={profile.cardBorderOpacity}
                          min={0}
                          max={100}
                          suffix="%"
                          onChange={(value) =>
                            patch("cardBorderOpacity", value)
                          }
                        />
                      </div>
                      <div className="mt-3">
                        <Range
                          label={
                            profile.cardBorderHue >= 0
                              ? "color"
                              : "color (palette)"
                          }
                          value={
                            profile.cardBorderHue >= 0
                              ? profile.cardBorderHue
                              : profile.hueA
                          }
                          min={0}
                          max={360}
                          onChange={(value) => patch("cardBorderHue", value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[16px] border border-line bg-white/5 p-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Range
                        label="name size"
                        value={Math.round((profile.nameScale ?? 1) * 100)}
                        min={80}
                        max={140}
                        suffix="%"
                        onChange={(value) => patch("nameScale", value / 100)}
                      />
                      <Range
                        label="card width"
                        value={profile.cardWidth}
                        min={CARD_WIDTH_MIN}
                        max={CARD_WIDTH_MAX}
                        step={10}
                        suffix="px"
                        onChange={(value) => patch("cardWidth", value)}
                      />
                    </div>
                    <p className="mt-2 text-[11.5px] text-faint">{t("card width applies to the public page and /me")}</p>
                    {isSpreadLayout(profile.layout) && (
                      <p className="mt-1 text-[11.5px] text-faint">
                        {t(
                          "wall and rail lay panels across the page from 1000px and only widen from there.",
                        )}
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="text-[14px] text-muted">{t("font")}</p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {PROFILE_FONTS.map((font) => {
                        const active = profile.font === font.id;
                        return (
                          <button
                            key={font.id}
                            type="button"
                            onClick={() => patch("font", font.id)}
                            className={`rounded-[14px] border px-3 py-2.5 text-left transition-colors ${
                              active
                                ? "border-accent/60 bg-accent/10"
                                : "border-line hover:bg-white/10"
                            }`}
                          >
                            <span className="block text-[13.5px] font-medium">
                              {t(font.name)}
                            </span>
                            <span className="block text-[11.5px] text-faint">
                              {t(font.hint)}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-2 rounded-[16px] border border-dashed border-line-strong p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fontInput.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/5 px-3 py-1.5 text-[13px] text-ink/80 transition-colors hover:bg-white/10"
                        >
                          <Upload className="size-3.5" strokeWidth={2} />
                          {profile.customFont ? "replace font" : "upload font"}
                        </button>
                        {profile.customFont && (
                          <button
                            type="button"
                            onClick={clearFont}
                            className="rounded-full px-2.5 py-1.5 text-[13px] text-muted transition-colors hover:text-ink"
                          >{t("remove")}</button>
                        )}
                        <span className="text-[12px] text-faint">
                          woff2 · woff · ttf · otf · up to{" "}
                          {maxUploadMb("font", hasPro(profile))} MB
                        </span>
                      </div>

                      <p className="mt-1.5 font-mono text-[11.5px] text-faint">
                        {profile.customFontName ||
                          (profile.font === "custom"
                            ? "no custom font uploaded"
                            : "optional")}
                      </p>

                      <input
                        ref={fontInput}
                        type="file"
                        accept={FONT_ACCEPT}
                        className="hidden"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) void uploadFont(file);
                          event.target.value = "";
                        }}
                      />

                      {fontError && (
                        <p className="mt-1.5 text-[12px] text-err">{fontError}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="text-[14px] text-muted">{t("name effect")}</p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {NAME_EFFECTS.map((effect) => {
                        const active = profile.nameEffect === effect.id;
                        return (
                          <button
                            key={effect.id}
                            type="button"
                            onClick={() => patch("nameEffect", effect.id)}
                            className={`rounded-[14px] border px-3.5 py-3 text-left transition-colors ${
                              active
                                ? "border-accent/60 bg-accent/10"
                                : "border-line hover:bg-white/10"
                            }`}
                          >
                            <span className="block text-[14px] font-medium">
                              {t(effect.name)}
                            </span>
                            <span className="block text-[12px] text-faint">
                              {t(effect.hint)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="text-[14px] text-muted">{t("text animation")}</p>
                    <p className="mt-0.5 text-[12.5px] text-faint">
                      {t(
                        "how the text arrives when the page opens. pick what it applies to below.",
                      )}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {TEXT_ANIMS.map((item) => {
                        const active = profile.textAnim === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            title={t(item.hint)}
                            onClick={() => patch("textAnim", item.id)}
                            className={`rounded-full border px-3 py-1.5 text-[12.5px] transition-colors ${
                              active
                                ? "border-accent/60 bg-accent/10 text-ink"
                                : "border-line bg-white/5 text-muted hover:text-ink"
                            }`}
                          >
                            {t(item.name)}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          ["bio", "description"],
                          ["all", "all text"],
                        ] as const
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          disabled={profile.textAnim === "none"}
                          onClick={() => patch("textAnimTarget", id)}
                          className={`rounded-full border px-3 py-1.5 text-[12.5px] transition-colors disabled:opacity-40 ${
                            profile.textAnimTarget === id
                              ? "border-accent/60 bg-accent/10 text-ink"
                              : "border-line bg-white/5 text-muted hover:text-ink"
                          }`}
                        >
                          {t(label)}
                        </button>
                      ))}
                    </div>

                    <div className="mt-3 max-w-[260px]">
                      <Range
                        label="speed"
                        value={profile.textAnimSpeed}
                        min={20}
                        max={140}
                        step={5}
                        suffix="ms"
                        disabled={profile.textAnim === "none"}
                        onChange={(value) => patch("textAnimSpeed", value)}
                      />
                    </div>
                  </div>

                  <div>
                    <p className="text-[14px] text-muted">{t("cursor effect — hover the preview to feel it")}</p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {CURSORS.map((cursor) => {
                        const Icon = CURSOR_ICONS[cursor.id];
                        const active = profile.cursor === cursor.id;
                        return (
                          <button
                            key={cursor.id}
                            type="button"
                            onClick={() => patch("cursor", cursor.id)}
                            className={`flex items-center gap-3 rounded-[14px] border px-3.5 py-3 text-left transition-colors ${
                              active
                                ? "border-accent/60 bg-accent/10"
                                : "border-line hover:bg-white/10"
                            }`}
                          >
                            <Icon
                              className={`size-4 ${active ? "text-accent" : "text-muted"}`}
                              strokeWidth={1.8}
                            />
                            <span className="min-w-0">
                              <span className="block text-[14px] font-medium">
                                {t(cursor.name)}
                              </span>
                              <span className="block truncate text-[12px] text-faint">
                                {t(cursor.hint)}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div
                      className={`mt-3 rounded-[16px] border border-line bg-white/5 p-4 ${
                        profile.cursor === "none"
                          ? "pointer-events-none opacity-40"
                          : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-[14px] font-medium">{t("cursor tuning")}</p>
                        <button
                          type="button"
                          onClick={() => patch("cursorHue", -1)}
                          disabled={profile.cursorHue < 0}
                          className="rounded-full border border-line px-2.5 py-1 text-[11.5px] text-muted transition-colors hover:bg-white/10 hover:text-ink disabled:opacity-40"
                        >
                          palette
                        </button>
                      </div>

                      <div className="mt-3 space-y-3">
                        <Range
                          label="opacity"
                          value={profile.cursorOpacity}
                          min={0}
                          max={100}
                          suffix="%"
                          onChange={(value) => patch("cursorOpacity", value)}
                        />
                        <Range
                          label="size"
                          value={profile.cursorSize}
                          min={40}
                          max={220}
                          suffix="%"
                          onChange={(value) => patch("cursorSize", value)}
                        />
                        <Range
                          label="blur"
                          value={profile.cursorBlur}
                          min={0}
                          max={40}
                          suffix="px"
                          onChange={(value) => patch("cursorBlur", value)}
                        />
                        <Range
                          label={
                            profile.cursorHue >= 0
                              ? "color"
                              : "color (palette)"
                          }
                          value={
                            profile.cursorHue >= 0
                              ? profile.cursorHue
                              : profile.hueA
                          }
                          min={0}
                          max={360}
                          onChange={(value) => patch("cursorHue", value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="text-[14px] text-muted">{t("cursor trail")}</p>
                    <p className="mt-0.5 text-[12.5px] text-faint">{t("particles that follow the pointer")}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {CURSOR_TRAILS.map((trail) => {
                        const active = profile.cursorTrail === trail.id;
                        return (
                          <button
                            key={trail.id}
                            type="button"
                            onClick={() => patch("cursorTrail", trail.id)}
                            title={t(trail.hint)}
                            className={`rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
                              active
                                ? "border-accent/60 bg-accent/10 text-ink"
                                : "border-line bg-white/5 text-muted hover:bg-white/10 hover:text-ink"
                            }`}
                          >
                            {t(trail.name)}
                          </button>
                        );
                      })}
                    </div>

                    <div
                      className={`mt-3 space-y-3 rounded-[16px] border border-line bg-white/5 p-4 ${
                        profile.cursorTrail === "none"
                          ? "pointer-events-none opacity-40"
                          : ""
                      }`}
                    >
                      <Range
                        label="size"
                        value={profile.cursorTrailSize}
                        min={50}
                        max={200}
                        suffix="%"
                        onChange={(value) => patch("cursorTrailSize", value)}
                      />
                      <Range
                        label={
                          profile.cursorTrailHue >= 0
                            ? "color"
                            : "color (palette)"
                        }
                        value={
                          profile.cursorTrailHue >= 0
                            ? profile.cursorTrailHue
                            : profile.hueA
                        }
                        min={0}
                        max={360}
                        onChange={(value) => patch("cursorTrailHue", value)}
                      />
                    </div>

                    <div className="mt-3">
                      <Switch
                        label="custom cursor dot"
                        hint="hide the system cursor and draw a glowing dot"
                        checked={profile.cursorDot}
                        onChange={(value) => patch("cursorDot", value)}
                      />
                    </div>
                  </div>

                  <div className="rounded-[16px] border border-line bg-white/5 p-4">
                    <label className="flex items-center justify-between gap-4">
                      <span>
                        <span className="block text-[14px] font-medium">
                          3d tilt
                        </span>
                        <span className="block text-[12.5px] text-faint">{t("the card leans toward the cursor")}</span>
                      </span>
                      <input
                        type="checkbox"
                        checked={profile.tilt}
                        onChange={(event) => patch("tilt", event.target.checked)}
                        className="size-5 accent-[#87fbea]"
                      />
                    </label>

                    <div
                      className={`mt-4 transition-opacity ${profile.tilt ? "" : "pointer-events-none opacity-40"}`}
                    >
                      <div className="flex items-center justify-between text-[12.5px] text-muted">
                        <span>{t("strength")}</span>
                        <span className="font-mono">
                          {profile.tiltStrength}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={14}
                        step={1}
                        value={profile.tiltStrength}
                        onChange={(event) =>
                          patch("tiltStrength", Number(event.target.value))
                        }
                        className="mt-2 w-full accent-[#87fbea]"
                      />
                    </div>
                  </div>

                  <div className="rounded-[16px] border border-line bg-white/5 p-4">
                    <label className="flex items-center justify-between gap-4">
                      <span>
                        <span className="block text-[14px] font-medium">{t("magnetic links")}</span>
                        <span className="block text-[12.5px] text-faint">{t("every link leans toward the cursor")}</span>
                      </span>
                      <input
                        type="checkbox"
                        checked={profile.magnet}
                        onChange={(event) =>
                          patch("magnet", event.target.checked)
                        }
                        className="size-5 accent-[#87fbea]"
                      />
                    </label>

                    <div
                      className={`mt-3 transition-opacity ${profile.magnet ? "" : "pointer-events-none opacity-40"}`}
                    >
                      <Range
                        label="pull"
                        value={profile.magnetStrength}
                        min={0}
                        max={20}
                        suffix="px"
                        onChange={(value) => patch("magnetStrength", value)}
                      />
                    </div>
                  </div>

                  <div className="rounded-[16px] border border-line bg-white/5 p-4">
                    <p className="text-[14px] font-medium">{t("what shows on the card")}</p>
                    <div className="mt-3 space-y-2">
                      <Switch
                        label="avatar"
                        checked={profile.showAvatar}
                        onChange={(value) => patch("showAvatar", value)}
                      />
                      <Switch
                        label="role"
                        checked={profile.showRole}
                        onChange={(value) => patch("showRole", value)}
                      />
                      <Switch
                        label="bio"
                        checked={profile.showBio}
                        onChange={(value) => patch("showBio", value)}
                      />
                      <Switch
                        label="badges"
                        checked={profile.showBadges}
                        onChange={(value) => patch("showBadges", value)}
                      />
                      <Switch
                        label="badge labels"
                        hint="off = icon-only chips"
                        checked={profile.badgeLabels}
                        disabled={!profile.showBadges}
                        onChange={(value) => patch("badgeLabels", value)}
                      />
                      <Switch
                        label="blue check"
                        hint={
                          hasVerification(profile)
                            ? "next to your name — hover says you are an official representative"
                            : "the r1x.lol team grants this tag"
                        }
                        checked={hasVerification(profile) && !profile.hideVerified}
                        disabled={!hasVerification(profile)}
                        onChange={(value) => patch("hideVerified", !value)}
                      />
                      {hasVerification(profile) && (
                        <p className="-mt-1 px-4 font-mono text-[11px] text-faint">
                          {t("team tags")}:{" "}
                          {verificationLabels(profile).join(" · ")}
                        </p>
                      )}
                      <Switch
                        label="stats row"
                        checked={profile.showStats}
                        onChange={(value) => patch("showStats", value)}
                      />
                      <Switch
                        label="view count"
                        hint="part of the stats row"
                        checked={profile.showViews}
                        disabled={!profile.showStats}
                        onChange={(value) => patch("showViews", value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {tab === "badges" && (
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <p className="max-w-[52ch] text-[14px] leading-relaxed text-muted">
                      {t(
                        "earned automatically from your page. click an earned badge to pin it — up to {max}. with nothing pinned, the first {max} show up automatically.",
                        { max: pinnedBadgeLimit(profile) },
                      )}
                    </p>
                    <span className="shrink-0 font-mono text-[12px] text-faint">
                      {earned.length}/{BADGES.length}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {BADGES.map((badge) => {
                      const isGranted = (profile.grantedBadges ?? []).includes(
                        badge.id,
                      );
                      const isEarned = isGranted || badge.earned(profile);
                      const isPinned =
                        profile.pinnedBadges?.includes(badge.id) ?? false;
                      const progress = badge.progress?.(profile);
                      const percent = progress
                        ? Math.min(
                            100,
                            Math.round(
                              (progress.current / progress.target) * 100,
                            ),
                          )
                        : 0;

                      return (
                        <button
                          key={badge.id}
                          type="button"
                          disabled={!isEarned}
                          onClick={() => toggleBadge(badge.id)}
                          title={
                            isEarned
                              ? isPinned
                                ? "unpin from card"
                                : "pin to card"
                              : badge.description
                          }
                          className={`rounded-[16px] border p-3 text-left transition-colors ${
                            isPinned
                              ? "border-accent/60 bg-accent/10"
                              : isEarned
                                ? "border-line bg-white/5 hover:bg-white/10"
                                : "border-dashed border-line bg-transparent"
                          }`}
                        >
                          <span className="flex items-start gap-3">
                            <span
                              className={`grid size-9 shrink-0 place-items-center rounded-full border ${
                                isEarned
                                  ? "border-accent/40 bg-accent/10 text-accent"
                                  : "border-line bg-ink/5 text-faint"
                              }`}
                            >
                              <BadgeIcon name={badge.icon} className="size-4" />
                            </span>

                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-2">
                                <span
                                  className={`text-[14px] font-semibold ${
                                    isEarned ? "text-ink" : "text-muted"
                                  }`}
                                >
                                  {badge.label}
                                </span>
                                {isPinned && (
                                  <Check
                                    className="size-3.5 text-accent"
                                    strokeWidth={2.6}
                                  />
                                )}
                                {isGranted && (
                                  <span className="rounded-full border border-accent/40 bg-accent/10 px-1.5 py-0.5 font-mono text-[9.5px] tracking-[0.02em] text-accent">
                                    {t("granted")}
                                  </span>
                                )}
                                {!isEarned && (
                                  <Lock
                                    className="ml-auto size-3.5 text-faint"
                                    strokeWidth={1.8}
                                  />
                                )}
                              </span>
                              <span className="mt-0.5 block text-[12.5px] leading-relaxed text-faint">
                                {t(badge.description)}
                              </span>
                              {!isEarned && badge.manual && (
                                <span className="mt-1 block text-[11.5px] text-faint/80">
                                  {t("only the r1x.lol team can grant this.")}
                                </span>
                              )}

                              {progress && !isEarned && (
                                <span className="mt-2 block">
                                  <span className="block h-1 overflow-hidden rounded-full bg-ink/10">
                                    <span
                                      className="block h-full rounded-full bg-accent/70"
                                      style={{ width: `${percent}%` }}
                                    />
                                  </span>
                                  <span className="mt-1 block font-mono text-[11px] text-faint">
                                    {progress.current.toLocaleString("en-US")} /{" "}
                                    {progress.target.toLocaleString("en-US")}
                                  </span>
                                </span>
                              )}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === "page" && (
                <div className="space-y-5">
                  <div>
                    <p className="text-[14px] text-muted">
                      the little things visitors notice before you say a word
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <Field label="browser tab title">
                        <input
                          className={inputClass}
                          value={profile.pageTitle}
                          placeholder={`@${profile.handle} · r1x.lol`}
                          onChange={(event) =>
                            patch("pageTitle", event.target.value.slice(0, 60))
                          }
                        />
                      </Field>

                      <Field label="favicon emoji">
                        <div className="flex items-center gap-2 rounded-[12px] border border-line bg-white/5 px-3.5 py-2.5">
                          <span className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-white/10 text-[16px]">
                            {profile.faviconEmoji || "·"}
                          </span>
                          <input
                            className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-faint"
                            value={profile.faviconEmoji}
                            placeholder="✨"
                            maxLength={4}
                            onChange={(event) =>
                              patch("faviconEmoji", event.target.value)
                            }
                          />
                          {profile.faviconEmoji && (
                            <button
                              type="button"
                              onClick={() => patch("faviconEmoji", "")}
                              className="text-[12px] text-faint transition-colors hover:text-ink"
                            >{t("clear")}</button>
                          )}
                        </div>
                      </Field>
                    </div>
                  </div>

                  <div>
                    <p className="text-[14px] text-muted">{t("card entrance")}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {ENTER_EFFECTS.map((effect) => {
                        const active = profile.enterEffect === effect.id;
                        return (
                          <button
                            key={effect.id}
                            type="button"
                            onClick={() => patch("enterEffect", effect.id)}
                            title={t(effect.hint)}
                            className={`rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
                              active
                                ? "border-accent/60 bg-accent/10 text-ink"
                                : "border-line bg-white/5 text-muted hover:bg-white/10 hover:text-ink"
                            }`}
                          >
                            {t(effect.name)}
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-3 rounded-[16px] border border-line bg-white/5 p-4">
                      <Range
                        label="entrance speed"
                        value={profile.enterDuration}
                        min={120}
                        max={2000}
                        step={20}
                        suffix="ms"
                        disabled={profile.enterEffect === "none"}
                        onChange={(value) => patch("enterDuration", value)}
                      />
                    </div>
                  </div>

                  <Switch
                    label="loading curtain"
                    hint="avatar and name for a second, then the page"
                    checked={profile.intro}
                    onChange={(value) => patch("intro", value)}
                  />

                  {profile.playerAutoplay && (
                    <div className="rounded-[16px] border border-line bg-white/5 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-[14px] font-medium">{t("click-to-enter screen")}</p>
                        <span className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 font-mono text-[10.5px] tracking-[0.02em] text-accent">{t("autoplay")}</span>
                      </div>
                      <p className="mt-0.5 text-[12.5px] leading-relaxed text-faint">
                        {t(
                          "shown before the page — the click is what lets the browser start your track.",
                        )}
                      </p>

                      <div className="mt-3">
                        <Field label="text">
                          <input
                            className={inputClass}
                            value={profile.gateText}
                            maxLength={48}
                            placeholder="click to enter..."
                            onChange={(event) =>
                              patch("gateText", event.target.value)
                            }
                          />
                        </Field>
                      </div>

                      <div className="mt-3 space-y-3">
                        <Range
                          label="text size"
                          value={profile.gateTextSize}
                          min={16}
                          max={72}
                          suffix="px"
                          onChange={(value) => patch("gateTextSize", value)}
                        />
                        <Range
                          label="glow"
                          value={profile.gateGlow}
                          min={0}
                          max={100}
                          suffix="%"
                          onChange={(value) => patch("gateGlow", value)}
                        />
                        <Range
                          label="darkness"
                          value={profile.gateDim}
                          min={0}
                          max={100}
                          suffix="%"
                          onChange={(value) => patch("gateDim", value)}
                        />
                        <Range
                          label="blur behind"
                          value={profile.gateBlur}
                          min={0}
                          max={24}
                          suffix="px"
                          onChange={(value) => patch("gateBlur", value)}
                        />
                      </div>

                      <div className="mt-3">
                        <Switch
                          label="progress line"
                          checked={profile.gateBar}
                          onChange={(value) => patch("gateBar", value)}
                        />
                      </div>

                      <div
                        className="relative mt-3 grid h-24 place-items-center overflow-hidden rounded-[14px] border border-line"
                        style={{
                          backgroundColor: `rgba(5,7,11,${(
                            profile.gateDim / 100
                          ).toFixed(2)})`,
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="absolute inset-0"
                          style={{
                            background: `radial-gradient(46% 40% at 50% 50%, oklch(0.34 0.08 ${profile.hueA} / ${(
                              (profile.gateGlow / 100) *
                              0.5
                            ).toFixed(2)}), transparent 70%)`,
                          }}
                        />
                        <span
                          className="relative max-w-[85%] text-center font-semibold leading-tight"
                          style={{
                            fontSize: Math.min(
                              34,
                              Math.max(
                                12,
                                Math.round(profile.gateTextSize * 0.55),
                              ),
                            ),
                          }}
                        >
                          {profile.gateText || "click to enter..."}
                        </span>
                      </div>
                      <p className="mt-1.5 font-mono text-[10.5px] text-faint">{t("scaled preview")}</p>
                    </div>
                  )}

                  <div>
                    <p className="text-[14px] text-muted">{t("click effect")}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {CLICK_FX.map((effect) => {
                        const active = profile.clickFx === effect.id;
                        return (
                          <button
                            key={effect.id}
                            type="button"
                            onClick={() => patch("clickFx", effect.id)}
                            title={t(effect.hint)}
                            className={`rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
                              active
                                ? "border-accent/60 bg-accent/10 text-ink"
                                : "border-line bg-white/5 text-muted hover:bg-white/10 hover:text-ink"
                            }`}
                          >
                            {t(effect.name)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {mediaError && (
            <p className="mt-3 text-[13px] text-err">{mediaError}</p>
          )}

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={save}
              className="shine grad-brand rounded-full px-6 py-3 text-[14.5px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5"
            >
              {saved ? t("saved") : t("save page")}
            </button>
            <button
              type="button"
              onClick={resetProfile}
              className="rounded-full px-4 py-3 text-[14px] text-muted transition-colors hover:text-ink"
            >
              {t("reset")}
            </button>
            {uploadProgress !== null && (
              <span className="text-[13px] text-muted">
                {t("uploading {percent}%", { percent: uploadProgress })}
              </span>
            )}
            {dirty && (
              <span className="text-[13px] text-muted">{t("saving…")}</span>
            )}
            {saved && !dirty && (
              <span className="inline-flex items-center gap-1.5 text-[13px] text-ok">
                <Check className="size-4" strokeWidth={2.4} />
                {t("live")}
              </span>
            )}
            {saveError && !dirty && (
              <span className="text-[13px] text-err">{saveError}</span>
            )}
          </div>
        </div>

        <aside className="h-fit min-w-0 lg:sticky lg:top-6">
          <div
            ref={previewRef}
            className={`relative aspect-[4/5] w-full overflow-hidden rounded-[28px] border border-line ${
              profile.cursorDot ? "cursor-hidden" : ""
            }`}
          >
            <ProfileBackground profile={profile} />
            <StickerLayer
              stickers={profile.stickers}
              interactive
              selectedId={activeSticker?.id ?? null}
              onMove={(id, x, y) => patchSticker(id, { x, y })}
            />
            <CursorFx
              mode={profile.cursor}
              containerRef={previewRef}
              hue={profile.cursorHue >= 0 ? profile.cursorHue : profile.hueA}
              opacity={profile.cursorOpacity}
              scale={profile.cursorSize}
              blur={profile.cursorBlur}
              reactive={profile.audioReact}
              reactStrength={profile.audioReactStrength}
            />
            <CursorTrailLayer
              mode={profile.cursorTrail}
              containerRef={previewRef}
              hue={
                profile.cursorTrailHue >= 0
                  ? profile.cursorTrailHue
                  : profile.hueA
              }
              size={profile.cursorTrailSize}
            />
            {profile.cursorDot && (
              <CursorDot
                containerRef={previewRef}
                hue={
                  profile.cursorHue >= 0 ? profile.cursorHue : profile.hueA
                }
              />
            )}
            <ClickFxLayer
              mode={profile.clickFx}
              hueA={profile.hueA}
              containerRef={previewRef}
            />
            {previewCorner && profile.showPlayer && !profile.playerHidden && (
              <>
                {previewCorner === "free" ? (
                  <div
                    className="absolute z-20 w-[calc(100%-1rem)] max-w-[300px]"
                    style={{
                      left: `clamp(10.5rem, ${Math.min(95, Math.max(5, profile.playerX))}%, calc(100% - 10.5rem))`,
                      top: `clamp(4.5rem, ${Math.min(95, Math.max(5, profile.playerY))}%, calc(100% - 6rem))`,
                      transform: "translate(-50%, -50%)",
                    }}
                  >
                    <div
                      onPointerDown={startPlayerDrag}
                      className="mb-1 flex cursor-grab touch-none select-none items-center justify-center gap-1 rounded-full border border-line bg-[#0b1220]/85 py-1 font-mono text-[10px] tracking-[0.02em] text-faint active:cursor-grabbing"
                    >
                      <GripVertical className="size-3" strokeWidth={2} />{t("drag")}</div>
                    <PlayerDock profile={profile} />
                  </div>
                ) : (
                  <div
                    className={`absolute z-20 w-[calc(100%-1rem)] max-w-[300px] ${PREVIEW_CORNER[previewCorner]}`}
                  >
                    <PlayerDock profile={profile} />
                  </div>
                )}
              </>
            )}            <div className="relative flex h-full items-center justify-center p-4">
              <ProfileCard profile={profile} />
            </div>
          </div>
          <p className="mt-3 text-center text-[12.5px] text-faint">{t("live preview")}</p>
        </aside>
      </div>
    </div>
  );
}
