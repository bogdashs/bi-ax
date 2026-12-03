"use client";

import { memo, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, Clock3, Eye, Link2, MapPin } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { hasVerification } from "@/lib/badges";
import { BadgeRow } from "@/components/badge-row";
import { AnimatedText } from "@/components/animated-text";
import { LocalTime } from "@/components/local-time";
import { LinkIcon } from "@/components/link-icon";
import type { IconName } from "@/lib/demos";
import { useTr } from "@/components/locale-provider";
import { Player } from "@/components/player";
import { useCustomFont } from "@/components/use-custom-font";
import { useMediaSrc } from "@/components/use-media-src";
import { VerifiedCheck } from "@/components/verified-check";
import {
  addressText,
  formatViews,
  isBareLayout,
  LAYOUTS,
  type AddressStyle,
  type BiaProfile,
  type CardLayout,
  type CardStyle,
  type LinkStyle,
  type ProfileFont,
  type ProfileLink,
} from "@/lib/profile";

const CARD_SURFACE: Record<CardStyle, string> = {
  glass: "border-white/10 bg-white/5 backdrop-blur-2xl",
  solid: "border-white/15 bg-[#0b1220]/90",
  outline: "border-white/30 bg-transparent",
  minimal: "border-transparent bg-[#070d18]/80",
};

const FONT_CLASS: Record<ProfileFont, string> = {
  display: "font-display",
  sans: "font-sans",
  mono: "font-mono",
  custom: "",
};

const NAME_EFFECT_CLASS = {
  gradient: "grad-text",
  glow: "name-glow",
  glitch: "name-glitch",
  shine: "name-shine",
} as const;

const NAME_SIZE = {
  sm: 21,
  md: 26,
  lg: 34,
} as const;

/** Layouts keep their own link style until the user overrides it. */
const NATIVE_LINKS: Record<CardLayout, LinkStyle> = {
  classic: "pill",
  compact: "icon",
  showcase: "row",
  projects: "block",
  terminal: "row",
  poster: "grid",
  split: "row",
  bento: "grid",
  duo: "row",
  ticket: "grid",
  cover: "row",
  canvas: "pill",
  polaroid: "grid",
  magazine: "row",
  wall: "tiles",
  rail: "row",
  text: "row",
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function avatarProps(profile: BiaProfile, size: number) {
  const scale = clamp(profile.avatarScale || 1, 0.7, 1.4);
  return {
    name: profile.name,
    hueA: profile.hueA,
    hueB: profile.hueB,
    size: Math.round(size * scale),
    src: profile.avatar,
    shape: profile.avatarShape,
    zoom: profile.avatarZoom,
    focusX: profile.avatarX,
    focusY: profile.avatarY,
    ring: profile.avatarRing,
    ringSpeed: profile.avatarRingSpeed,
    ringHue: profile.avatarRingHue,
    frame: profile.avatarFrame,
    frameScale: profile.avatarFrameScale,
    frameSpin: profile.avatarFrameSpin,
    frameBehind: profile.avatarFrameBehind,
    halo: profile.avatarHalo,
    online: profile.avatarOnline,
    reactive: profile.audioReact,
    reactStrength: profile.audioReactStrength,
  };
}

/**
 * The card photo — a full image that belongs to the card itself, not to the
 * avatar. Falls back to the avatar so an unset photo never renders an empty
 * block, and to a palette gradient when neither is uploaded.
 */
export function CardPhoto({
  profile,
  className = "",
}: {
  profile: BiaProfile;
  className?: string;
}) {
  const url = useMediaSrc(profile.photo || profile.avatar);
  const zoom = clamp(profile.photoZoom || 100, 100, 220) / 100;
  const fit =
    profile.photoFit === "contain" ? "object-contain" : "object-cover";
  const focusX = clamp(profile.photoX ?? 50, 0, 100);
  const focusY = clamp(profile.photoY ?? 50, 0, 100);

  return (
    <div className={`overflow-hidden bg-[#0a111d] ${className}`}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          aria-hidden="true"
          className={`h-full w-full ${fit}`}
          style={{
            objectPosition: `${focusX}% ${focusY}%`,
            transform:
              profile.photoFit === "contain" ? undefined : `scale(${zoom})`,
          }}
        />
      ) : (
        <span
          aria-hidden="true"
          className="block h-full w-full"
          style={{
            background: `radial-gradient(120% 120% at 30% 0%, oklch(0.5 0.12 ${profile.hueA} / 0.85), transparent 65%), linear-gradient(150deg, oklch(0.3 0.07 ${profile.hueA}), oklch(0.16 0.05 ${profile.hueB}))`,
          }}
        />
      )}
    </div>
  );
}

function ProfileName({
  profile,
  className = "",
  size = "md",
}: {
  profile: BiaProfile;
  className?: string;
  size?: keyof typeof NAME_SIZE;
}) {
  const t = useTr();
  const effectClass =
    profile.nameEffect === "plain"
      ? ""
      : NAME_EFFECT_CLASS[profile.nameEffect];
  const scale = clamp(profile.nameScale || 1, 0.8, 1.4);
  const fontSize = Math.round(NAME_SIZE[size] * scale);
  const verified = hasVerification(profile) && !profile.hideVerified;
  // A solid hue would kill the clipped gradient, so those two effects keep
  // their own palette.
  const nameTint =
    profile.nameHue >= 0 &&
    profile.nameEffect !== "gradient" &&
    profile.nameEffect !== "shine"
      ? `oklch(0.93 0.12 ${profile.nameHue})`
      : undefined;

  return (
    <h1
      className={`flex min-w-0 max-w-full items-center gap-1.5 font-semibold leading-none tracking-[-0.02em] ${effectClass} ${className}`}
      style={{
        fontSize,
        color: nameTint,
      }}
    >
      <span className="truncate">
        <AnimatedText
          text={profile.name}
          effect={profile.textAnimTarget === "all" ? profile.textAnim : "none"}
          speed={profile.textAnimSpeed}
        />
      </span>
      {verified && (
        <VerifiedCheck
          size={Math.max(13, Math.round(fontSize * 0.48))}
          label={t("official r1x.lol representative")}
        />
      )}
    </h1>
  );
}

function Role({
  profile,
  className = "",
}: {
  profile: BiaProfile;
  className?: string;
}) {
  if (!profile.showRole || !profile.role.trim()) return null;
  return (
    <p className={className}>
      <AnimatedText
        text={profile.role}
        effect={profile.textAnimTarget === "all" ? profile.textAnim : "none"}
        speed={profile.textAnimSpeed}
      />
    </p>
  );
}

function Bio({
  profile,
  className = "",
}: {
  profile: BiaProfile;
  className?: string;
}) {
  if (!profile.showBio || !profile.bio.trim()) return null;
  return (
    <p
      className={className}
      style={
        profile.bioHue >= 0
          ? { color: `oklch(0.88 0.08 ${profile.bioHue})` }
          : undefined
      }
    >
      <AnimatedText
        text={profile.bio}
        effect={profile.textAnim}
        speed={profile.textAnimSpeed}
      />
    </p>
  );
}

/** Addresses the owner chose for the card; [] hides the line entirely. */
function cardAddresses(profile: BiaProfile): string[] {
  if (Array.isArray(profile.cardHandles)) {
    return profile.cardHandles.filter((handle) => Boolean(handle));
  }
  return profile.handle ? [profile.handle] : [];
}

const ADDRESS_STYLE_CLASS: Record<AddressStyle, string> = {
  plain: "",
  mono: "font-mono",
  pills: "",
  accent: "text-accent",
};

function AddressLine({ profile }: { profile: BiaProfile }) {
  const addresses = cardAddresses(profile);
  if (addresses.length === 0) return null;

  const style = profile.addressStyle ?? "mono";
  const stacked = profile.addressLayout === "stacked";
  const flow = stacked
    ? "flex flex-col items-start gap-1"
    : style === "pills"
      ? "flex flex-wrap items-center gap-1.5"
      : "break-all";

  return (
    <span
      className={`min-w-0 ${flow} ${
        style === "pills" ? "" : (ADDRESS_STYLE_CLASS[style] ?? "")
      }`}
    >
      {addresses.map((handle, index) =>
        style === "pills" ? (
          <span
            key={handle}
            className="rounded-full border border-line bg-white/10 px-2 py-0.5"
          >
            {addressText(profile, handle)}
          </span>
        ) : (
          <span key={handle}>
            {!stacked && index > 0 ? " · " : ""}
            {addressText(profile, handle)}
          </span>
        ),
      )}
    </span>
  );
}

function Stats({
  profile,
  className = "",
  inline = false,
}: {
  profile: BiaProfile;
  className?: string;
  /** One left-aligned line instead of counters spread across the card. */
  inline?: boolean;
}) {
  const t = useTr();
  const place = [profile.locationCity, profile.locationCountry]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(", ");
  const hasPlace = profile.showLocation && place.length > 0;
  const hasTime = profile.showTime;
  const hasMeta = hasPlace || hasTime;
  // `stats` keeps the place in the small facts row. The other two pull it out
  // into a block of its own, so it can sit above the counters.
  const blockMode = profile.locationDisplay !== "stats";
  const scale = Math.min(150, Math.max(90, profile.locationScale || 100)) / 100;
  const emoji = profile.locationEmoji?.trim() ?? "";
  const icon = emoji ? (
    <span aria-hidden="true" className="leading-none">
      {emoji}
    </span>
  ) : profile.locationIcon ? (
    <MapPin className="size-3.5 shrink-0" strokeWidth={1.8} />
  ) : null;

  if (!profile.showStats && !hasMeta) return null;

  const placeNode = hasPlace ? (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      {icon}
      <span className="truncate">{place}</span>
    </span>
  ) : null;
  const timeNode = hasTime ? (
    <span className="inline-flex items-center gap-1.5">
      <Clock3 className="size-3.5 shrink-0" strokeWidth={1.8} />
      <LocalTime timezone={profile.timezone} />
    </span>
  ) : null;
  const prefix = profile.locationPrefix?.trim() ?? "";

  return (
    <div className={className}>
      {blockMode && hasMeta && (
        <div
          className={
            profile.locationDisplay === "pill"
              ? "inline-flex max-w-full items-center rounded-full border border-line bg-ink/5 px-3 py-1.5 text-ink/75"
              : "flex flex-wrap items-center text-ink/70"
          }
          style={{ fontSize: `${(13 * scale).toFixed(1)}px` }}
        >
          <span className="inline-flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            {prefix && <span className="text-faint">{prefix}</span>}
            {placeNode}
            {hasPlace && hasTime && (
              <span aria-hidden="true" className="text-faint/60">
                ·
              </span>
            )}
            {timeNode}
          </span>
        </div>
      )}

      {profile.showStats && (
        <div
          className={`flex flex-wrap items-center text-[11px] text-faint ${
            inline ? "gap-x-4 gap-y-1" : "justify-between gap-3"
          } ${blockMode && hasMeta ? "mt-2.5" : ""}`}
        >
          {profile.showViews && (
            <span className="inline-flex items-center gap-1.5">
              <Eye className="size-3.5" strokeWidth={1.8} />
              {profile.views === 1
                ? t("1 view")
                : `${formatViews(profile.views)} ${t("views")}`}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Link2 className="size-3.5" strokeWidth={1.8} />
            {profile.links.length} {t("links")}
          </span>
          {!blockMode && placeNode}
          {!blockMode && timeNode}
          <AddressLine profile={profile} />
        </div>
      )}
    </div>
  );
}

function Header({
  profile,
  size = 62,
  badgeLimit = 3,
}: {
  profile: BiaProfile;
  size?: number;
  badgeLimit?: number;
}) {
  return (
    <div className="flex items-start gap-4">
      {profile.showAvatar && <Avatar {...avatarProps(profile, size)} />}
      <div className="min-w-0 flex-1">
        <ProfileName profile={profile} />
        <Role profile={profile} className="mt-1.5 truncate text-[13px] text-muted" />
        <BadgeRow profile={profile} limit={badgeLimit} className="mt-2" />
      </div>
      <span className="hidden shrink-0 rounded-full border border-line bg-ink/5 px-3 py-1 font-mono text-[10.5px] text-faint sm:inline">
        @{profile.handle}
      </span>
    </div>
  );
}

function linkHost(url: string) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

const HREF_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

/** Blocks `javascript:` and friends typed into the editor's link fields. */
function safeHref(url: string) {
  const value = url.trim();
  if (!value) return "#";
  try {
    const parsed = new URL(value, "https://biax.local");
    return HREF_PROTOCOLS.has(parsed.protocol) ? value : "#";
  } catch {
    return "#";
  }
}

function previewAttrs(link: ProfileLink) {
  return {
    "data-link-preview": "1",
    "data-preview-label": link.label,
    "data-preview-host": linkHost(link.url),
    "data-preview-src": link.preview ?? "",
    "data-preview-icon": link.icon,
  } as const;
}

/** The link icon: an uploaded image when the owner set one, a brand glyph otherwise. */
function LinkGlyph({
  link,
  className = "",
}: {
  link: ProfileLink;
  className?: string;
}) {
  const url = useMediaSrc(link.iconImage ?? "");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  if (url && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={`${className} object-contain`}
      />
    );
  }
  return <LinkIcon name={link.icon} className={className} />;
}

/** One link rendered as a wide tile above the rest. */
function FeaturedLink({ link, tint }: { link: ProfileLink; tint?: string }) {
  return (
    <a
      {...previewAttrs(link)}
      href={safeHref(link.url)}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center gap-3.5 rounded-[18px] border border-line bg-ink/5 p-4 transition-[border-color,background-color] duration-300 hover:border-line-strong hover:bg-ink/10"
    >
      <span
        className="grid size-11 shrink-0 place-items-center rounded-[14px] border border-line bg-white/5 text-ink/85"
        style={tint ? { color: tint } : undefined}
      >
        <LinkGlyph link={link} className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className="block truncate text-[15px] font-semibold text-ink"
          style={tint ? { color: tint } : undefined}
        >
          {link.label}
        </span>
        <span className="mt-0.5 block truncate font-mono text-[10.5px] text-faint">
          {linkHost(link.url)}
        </span>
      </span>
      <ArrowUpRight
        className="size-4 shrink-0 text-faint transition-colors group-hover:text-ink"
        strokeWidth={2}
      />
    </a>
  );
}

function LinkList({
  links,
  style,
  dense = false,
  className = "",
  tint,
}: {
  links: ProfileLink[];
  style: LinkStyle;
  dense?: boolean;
  className?: string;
  tint?: string;
}) {
  const pad = dense ? "px-2.5 py-1.5 text-[11.5px]" : "px-3.5 py-2 text-[12.5px]";
  const color = tint ? { color: tint } : undefined;

  if (style === "icon") {
    return (
      <div className={`flex flex-wrap gap-1.5 ${className}`}>
        {links.map((link) => (
          <a
            key={link.id}
            {...previewAttrs(link)}
            href={safeHref(link.url)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={link.label}
            title={link.label}
            className={`grid place-items-center rounded-full border border-line bg-ink/5 text-ink/80 transition-[transform,background-color] duration-300 hover:-translate-y-0.5 hover:bg-ink/10 ${
              dense ? "size-8" : "size-10"
            }`}
            style={color}
          >
            <LinkGlyph link={link} className={dense ? "size-3.5" : "size-4"} />
          </a>
        ))}
      </div>
    );
  }

  if (style === "grid") {
    return (
      <div
        className={`grid grid-cols-[repeat(2,minmax(0,1fr))] gap-1.5 ${className}`}
      >
        {links.map((link) => (
          <a
            key={link.id}
            {...previewAttrs(link)}
            href={safeHref(link.url)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-w-0 items-center gap-2 rounded-[10px] border border-line bg-ink/5 px-2.5 py-2 text-[12px] transition-colors duration-200 hover:border-line-strong hover:bg-ink/10"
            style={color}
          >
            <LinkGlyph link={link} className="size-3.5 shrink-0" />
            <span className="truncate">{link.label}</span>
          </a>
        ))}
      </div>
    );
  }

  if (style === "tiles") {
    return (
      <div
        className={`grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-2 ${className}`}
      >
        {links.map((link, index) => (
          <a
            key={link.id}
            {...previewAttrs(link)}
            href={safeHref(link.url)}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex min-h-[104px] min-w-0 flex-col justify-between gap-3 rounded-[18px] border border-line bg-ink/5 p-3.5 transition-[transform,border-color,background-color] duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:bg-ink/10"
          >
            <span className="flex items-start justify-between gap-2">
              <span
                className="grid size-9 place-items-center rounded-[11px] border border-line bg-white/5 text-ink/85"
                style={color}
              >
                <LinkGlyph link={link} className="size-4" />
              </span>
              <span className="font-mono text-[9.5px] text-faint/70">
                {String(index + 1).padStart(2, "0")}
              </span>
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-1">
                <span
                  className="truncate text-[13.5px] font-semibold text-ink"
                  style={color}
                >
                  {link.label}
                </span>
                <ArrowUpRight
                  className="size-3 shrink-0 text-faint transition-colors group-hover:text-ink"
                  strokeWidth={2.2}
                />
              </span>
              <span className="mt-0.5 block truncate font-mono text-[10.5px] text-faint">
                {linkHost(link.url)}
              </span>
            </span>
          </a>
        ))}
      </div>
    );
  }

  if (style === "block") {
    return (
      <div className={`space-y-2 ${className}`}>
        {links.map((link, index) => (
          <a
            key={link.id}
            {...previewAttrs(link)}
            href={safeHref(link.url)}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-3 rounded-[18px] border border-line bg-ink/5 p-3.5 transition-[transform,border-color,background-color] duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:bg-ink/10"
          >
            <span
              className="grid size-10 shrink-0 place-items-center rounded-[13px] border border-line bg-white/5 text-ink/85"
              style={color}
            >
              <LinkGlyph link={link} className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span
                className="block truncate text-[14px] font-semibold text-ink"
                style={color}
              >
                {link.label}
              </span>
              <span className="block truncate font-mono text-[10.5px] text-faint">
                {linkHost(link.url)}
              </span>
            </span>
            <span className="font-mono text-[10.5px] text-faint">
              {String(index + 1).padStart(2, "0")}
            </span>
            <ArrowUpRight
              className="size-4 text-faint transition-colors group-hover:text-ink"
              strokeWidth={2}
            />
          </a>
        ))}
      </div>
    );
  }

  if (style === "row") {
    return (
      <div className={`space-y-2 ${className}`}>
        {links.map((link) => (
          <a
            key={link.id}
            {...previewAttrs(link)}
            href={safeHref(link.url)}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-3 rounded-[16px] border border-line bg-ink/5 px-4 py-3 transition-[background-color,border-color] duration-300 hover:border-line-strong hover:bg-ink/10"
          >
            <span
              className="grid size-9 place-items-center rounded-full border border-line text-ink/80"
              style={color}
            >
              <LinkGlyph link={link} className="size-4" />
            </span>
            <span
              className="text-[13.5px] font-medium text-ink"
              style={color}
            >
              {link.label}
            </span>
            <ArrowUpRight
              className="ml-auto size-4 text-faint transition-colors group-hover:text-ink"
              strokeWidth={2}
            />
          </a>
        ))}
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {links.map((link) => (
        <a
          key={link.id}
          {...previewAttrs(link)}
          href={safeHref(link.url)}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-2 rounded-full border border-line bg-ink/5 font-medium text-ink transition-[transform,background-color,border-color] duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:bg-ink/10 ${pad}`}
          style={color}
        >
          <LinkGlyph link={link} className="size-3.5" />
          {link.label}
        </a>
      ))}
    </div>
  );
}

function Links({
  profile,
  layout,
  dense = false,
  className = "",
}: {
  profile: BiaProfile;
  layout: CardLayout;
  dense?: boolean;
  className?: string;
}) {
  const style = profile.linkStyle === "auto" ? NATIVE_LINKS[layout] : profile.linkStyle;
  const tint =
    profile.linkHue >= 0
      ? `oklch(0.88 0.12 ${profile.linkHue})`
      : undefined;
  const hover = profile.linkHover ?? "none";

  if (profile.links.length === 0) {
    return (
      <p className={`font-mono text-[11px] text-faint ${className}`}>
        no links yet
      </p>
    );
  }

  const featured = profile.links.find((link) => link.featured);
  const rest = featured
    ? profile.links.filter((link) => link.id !== featured.id)
    : profile.links;
  const grouped = rest.some((link) => (link.group ?? "").trim().length > 0);

  const body =
    !featured && !grouped ? (
      <LinkList
        links={rest}
        style={style}
        dense={dense}
        className={className}
        tint={tint}
      />
    ) : (
      <div className={`space-y-4 ${className}`}>
        {featured && <FeaturedLink link={featured} tint={tint} />}
        {groupLinks(rest).map((group, index) => (
          <div key={`${group.title}-${index}`}>
            {group.title && (
              <p className="mb-2 text-[11px] text-faint">{group.title}</p>
            )}
            <LinkList
              links={group.links}
              style={style}
              dense={dense}
              tint={tint}
            />
          </div>
        ))}
      </div>
    );

  return (
    <div
      className={`link-hover-${hover}`}
      style={{
        ["--bx-glow" as string]: `oklch(0.84 0.14 ${
          profile.linkHue >= 0 ? profile.linkHue : profile.hueA
        } / 0.45)`,
      }}
    >
      {body}
    </div>
  );
}

/** Keeps the owner's order and only starts a new heading when the name changes. */
function groupLinks(links: ProfileLink[]) {
  const groups: { title: string; links: ProfileLink[] }[] = [];
  for (const link of links) {
    const title = (link.group ?? "").trim();
    const last = groups[groups.length - 1];
    if (last && last.title === title) last.links.push(link);
    else groups.push({ title, links: [link] });
  }
  return groups;
}

/** The bare "text" layout: links are lines of words, no surfaces at all. */
function TextLinks({ profile }: { profile: BiaProfile }) {
  const tint =
    profile.linkHue >= 0 ? `oklch(0.9 0.1 ${profile.linkHue})` : undefined;

  if (profile.links.length === 0) {
    return (
      <p className="mt-6 font-mono text-[11px] text-faint">no links yet</p>
    );
  }

  const featured = profile.links.find((link) => link.featured);
  const rest = featured
    ? profile.links.filter((link) => link.id !== featured.id)
    : profile.links;

  const line = (link: ProfileLink, bold = false) => (
    <a
      key={link.id}
      {...previewAttrs(link)}
      href={safeHref(link.url)}
      target="_blank"
      rel="noopener noreferrer"
      className={`group inline-flex min-w-0 max-w-full items-baseline gap-2 text-[15px] transition-colors duration-200 hover:text-ink ${
        bold ? "font-semibold text-ink" : "text-ink/80"
      }`}
      style={tint ? { color: tint } : undefined}
    >
      <span className="truncate underline-offset-4 group-hover:underline">
        {link.label}
      </span>
      <ArrowUpRight
        className="size-3.5 shrink-0 text-faint transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:text-ink"
        strokeWidth={2}
      />
    </a>
  );

  return (
    <div className="mt-6 space-y-5">
      {featured && (
        <div className="flex flex-col items-start gap-2">
          {line(featured, true)}
        </div>
      )}
      {groupLinks(rest).map((group, index) => (
        <div key={`${group.title}-${index}`}>
          {group.title && (
            <p className="mb-1.5 text-[11px] text-faint">{group.title}</p>
          )}
          <div className="flex flex-col items-start gap-2">
            {group.links.map((link) => line(link))}
          </div>
        </div>
      ))}
    </div>
  );
}

export const ProfileCard = memo(function ProfileCard({
  profile,
  className = "",
}: {
  profile: BiaProfile;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const lastPointer = useRef({ x: 0, y: 0 });
  const t = useTr();
  const [preview, setPreview] = useState<{
    label: string;
    host: string;
    src: string;
    icon: IconName;
  } | null>(null);
  const [mounted, setMounted] = useState(false);
  const customFont = useCustomFont(
    profile.font === "custom" ? profile.customFont : "",
  );
  const layout = LAYOUTS.some((item) => item.id === profile.layout)
    ? profile.layout
    : "classic";
  // The spread layouts are page compositions, not a card: no surface, no
  // tilt, no border — their own panels carry the shape. `text` goes further
  // and draws no panels either.
  const bare = isBareLayout(layout);
  const addresses = cardAddresses(profile);
  const strength =
    !bare && profile.tilt
      ? Math.min(14, Math.max(0, profile.tiltStrength))
      : 0;
  const showInlinePlayer =
    profile.showPlayer &&
    !profile.playerHidden &&
    profile.playerCorner === "none";
  // The track keeps playing with no chrome at all: one player element mounts
  // outside every layout so no branch reserves space for it.
  const hiddenPlayer = profile.showPlayer && profile.playerHidden;
  const chroma = 0.4 + clamp(profile.colorIntensity || 70, 0, 100) / 100 * 0.85;
  const glow = `oklch(0.55 ${(0.12 * chroma).toFixed(3)} ${profile.hueA} / 0.55)`;
  const borderHue =
    profile.cardBorderHue >= 0 ? profile.cardBorderHue : profile.hueA;
  const reactStrength =
    clamp(profile.audioReactStrength ?? 100, 0, 200) / 100;

  useEffect(() => {
    setMounted(true);
  }, []);

  function positionPreview(x: number, y: number) {
    const node = previewRef.current;
    if (!node) return;
    const width = 236;
    const height = 176;
    let left = x + 18;
    if (left + width > window.innerWidth - 10) left = x - width - 18;
    let top = y + 18;
    if (top + height > window.innerHeight - 10) top = y - height - 10;
    node.style.transform = `translate3d(${Math.max(8, left)}px, ${Math.max(8, top)}px, 0)`;
  }

  useEffect(() => {
    if (!preview) return;
    positionPreview(lastPointer.current.x, lastPointer.current.y);
  }, [preview]);

  // Magnetic links: pull each anchor slightly toward the cursor.
  useEffect(() => {
    if (!profile.magnet) return;
    const host = ref.current;
    if (!host) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const strength = clamp(profile.magnetStrength ?? 8, 0, 20);
    let items: {
      node: HTMLElement;
      cx: number;
      cy: number;
      w: number;
      h: number;
    }[] = [];
    let frame = 0;
    let inside = false;
    let pointerX = 0;
    let pointerY = 0;

    const reset = () => {
      items.forEach((item) => {
        item.node.style.transform = "";
      });
    };

    const measure = () => {
      reset();
      items = Array.from(host.querySelectorAll<HTMLElement>("a[href]")).map(
        (node) => {
          const rect = node.getBoundingClientRect();
          node.style.transition = "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)";
          return {
            node,
            cx: rect.left + rect.width / 2,
            cy: rect.top + rect.height / 2,
            w: rect.width,
            h: rect.height,
          };
        },
      );
    };

    const apply = () => {
      frame = 0;
      if (!inside) return;
      items.forEach((item) => {
        const dx = pointerX - item.cx;
        const dy = pointerY - item.cy;
        const reach = 48;
        if (
          Math.abs(dx) > item.w / 2 + reach ||
          Math.abs(dy) > item.h / 2 + reach
        ) {
          item.node.style.transform = "";
          return;
        }
        const px = clamp(dx * 0.16, -strength, strength);
        const py = clamp(dy * 0.16, -strength, strength);
        item.node.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      });
    };

    const onEnter = () => {
      measure();
      inside = true;
    };
    const onMove = (event: PointerEvent) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      inside = false;
      reset();
    };

    let disposed = false;
    measure();
    host.addEventListener("pointerenter", onEnter);
    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", measure);
    void document.fonts?.ready.then(() => {
      if (!disposed) measure();
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      reset();
      items.forEach((item) => {
        item.node.style.transition = "";
      });
      host.removeEventListener("pointerenter", onEnter);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", measure);
    };
  }, [profile.magnet, profile.magnetStrength, profile.links.length]);

  function onMove(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && profile.linkPreviews) {
      const anchor = (event.target as Element).closest?.(
        "a[data-link-preview]",
      ) as HTMLElement | null;

      if (!anchor) {
        if (preview) setPreview(null);
      } else {
        lastPointer.current = { x: event.clientX, y: event.clientY };
        const next = {
          label: anchor.dataset.previewLabel ?? "",
          host: anchor.dataset.previewHost ?? "",
          src: anchor.dataset.previewSrc ?? "",
          icon: (anchor.dataset.previewIcon ?? "globe") as IconName,
        };
        setPreview((previous) =>
          previous &&
          previous.label === next.label &&
          previous.host === next.host &&
          previous.src === next.src &&
          previous.icon === next.icon
            ? previous
            : next,
        );
        positionPreview(event.clientX, event.clientY);
      }
    }

    const el = ref.current;
    if (!el || !strength || event.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rect = el.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;

    el.style.transform = `perspective(1000px) rotateX(${(-y * strength).toFixed(2)}deg) rotateY(${(x * strength).toFixed(2)}deg) scale3d(1.015,1.015,1.015)`;
  }

  function onLeave() {
    if (preview) setPreview(null);
    const el = ref.current;
    if (!el) return;
    el.style.transform =
      "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)";
  }

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={
        bare
          ? `relative w-full ${FONT_CLASS[profile.font]} ${className}`
          : `card-shell relative w-full overflow-hidden border shadow-[0_30px_70px_-30px_rgba(0,0,0,0.65)] transition-transform duration-300 ease-out ${CARD_SURFACE[profile.card]} ${FONT_CLASS[profile.font]} ${className}`
      }
      style={{
        borderRadius: bare ? undefined : profile.cardRadius,
        fontFamily: customFont
          ? `"${customFont}", var(--font-sans)`
          : undefined,
      }}
    >
      {!bare && profile.cardGlow !== false && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-28 size-80 rounded-full opacity-70"
          style={{
            background: `radial-gradient(circle, ${glow}, transparent 70%)`,
            transform: profile.audioReact
              ? `scale(calc(1 + var(--bx-level, 0) * ${(reactStrength * 0.5).toFixed(2)}))`
              : undefined,
            opacity: profile.audioReact
              ? `calc(0.7 + var(--bx-level, 0) * ${(reactStrength * 0.3).toFixed(2)})`
              : undefined,
          }}
        />
      )}

      {!bare && profile.cardBorder !== "off" && (
        <div
          aria-hidden="true"
          data-reveal={profile.cardBorder === "hover" ? "hover" : "always"}
          className="card-border pointer-events-none absolute inset-0 z-30"
          style={{
            borderRadius: "inherit",
            ["--card-border-width" as string]: `${clamp(profile.cardBorderWidth, 1, 6)}px`,
            ["--card-border-speed" as string]: `${clamp(profile.cardBorderSpeed, 2, 20)}s`,
            ["--card-border-opacity" as string]: (
              clamp(profile.cardBorderOpacity, 0, 100) / 100
            ).toFixed(2),
            ["--card-border-a" as string]: `oklch(0.9 0.13 ${borderHue})`,
            ["--card-border-b" as string]: `oklch(0.76 0.18 ${(borderHue + 70) % 360})`,
          }}
        />
      )}

      {mounted &&
        createPortal(
          <div
            ref={previewRef}
            aria-hidden="true"
            className={`pointer-events-none fixed left-0 top-0 z-[80] w-[236px] transition-opacity duration-150 ${
              preview ? "opacity-100" : "opacity-0"
            }`}
            style={{ transform: "translate3d(-999px, -999px, 0)" }}
          >
            <div className="overflow-hidden rounded-[15px] border border-white/15 bg-[#0b1220]/95 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)] backdrop-blur-xl">
              <div
                className="relative h-[104px] w-full overflow-hidden bg-[#101b2e]"
                style={{
                  backgroundImage: `radial-gradient(120% 120% at 20% 0%, oklch(0.42 0.09 ${profile.hueA} / 0.55), transparent 70%), linear-gradient(160deg, #101b2e, #0a111d)`,
                }}
              >
                {preview &&
                  (preview.src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={preview.src}
                      src={preview.src}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : (
                    <span className="absolute inset-0 grid place-items-center">
                      <span className="grid size-11 place-items-center rounded-[10px] bg-white/10 text-white/90 shadow-[0_10px_30px_-8px_rgba(0,0,0,0.8)]">
                        <LinkIcon name={preview.icon} className="size-6" />
                      </span>
                    </span>
                  ))}
                <span className="absolute inset-0 bg-gradient-to-t from-[#0b1220] via-transparent to-transparent" />
                {preview?.host && (
                  <span className="absolute bottom-2 left-3 font-mono text-[9px] tracking-[0.02em] text-white/65">
                    {preview.host.length > 28
                      ? `${preview.host.slice(0, 27)}…`
                      : preview.host}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 px-3 py-2.5">
                <span className="size-1.5 shrink-0 rounded-full bg-accent" />
                <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-ink">
                  {preview?.label || "link"}
                </span>
                <ArrowUpRight
                  className="size-3.5 shrink-0 text-faint"
                  strokeWidth={2}
                />
              </div>
            </div>
          </div>,
          document.body,
        )}

      {hiddenPlayer && (
        <Player
          chrome="hidden"
          profile={profile}
          title={profile.trackTitle}
          src={profile.trackUrl}
          hueA={profile.hueA}
          hueB={profile.hueB}
        />
      )}

      <div className="relative">
        {layout === "classic" && (
          <div className="p-5 sm:p-7">
            <Header profile={profile} />

            <Bio
              profile={profile}
              className="mt-4 text-[14px] leading-relaxed text-ink/80"
            />

            {showInlinePlayer && (
              <div className="mt-5">
                <Player
                  profile={profile}
                  title={profile.trackTitle}
                  src={profile.trackUrl}
                  hueA={profile.hueA}
                  hueB={profile.hueB}
                />
              </div>
            )}

            <Links profile={profile} layout={layout} className="mt-5" />

            <Stats className="mt-5 border-t border-line pt-4" profile={profile} />
          </div>
        )}

        {layout === "compact" && (
          <div className="p-4 sm:p-5">
            <Header profile={profile} size={44} badgeLimit={2} />

            <Bio
              profile={profile}
              className="mt-3 text-[13px] leading-relaxed text-ink/70"
            />

            {showInlinePlayer && (
              <div className="mt-3">
                <Player
                  profile={profile}
                  title={profile.trackTitle}
                  src={profile.trackUrl}
                  hueA={profile.hueA}
                  hueB={profile.hueB}
                />
              </div>
            )}

            <Links
              profile={profile}
              layout={layout}
              dense
              className="mt-4"
            />

            <Stats className="mt-4 border-t border-line pt-3" profile={profile} />
          </div>
        )}

        {layout === "showcase" && (
          <div className="p-5 text-center sm:p-7">
            <div className="flex flex-col items-center">
              {profile.showAvatar && <Avatar {...avatarProps(profile, 92)} />}
              <ProfileName
                profile={profile}
                className="mt-4"
                size="lg"
              />
              <Role profile={profile} className="mt-2 text-[13px] text-muted" />
              <BadgeRow profile={profile} className="mt-3 justify-center" />
              <Bio
                profile={profile}
                className="mt-3 max-w-[38ch] text-[13.5px] leading-relaxed text-ink/75"
              />
            </div>

            {showInlinePlayer && (
              <div className="mt-5 text-left">
                <Player
                  profile={profile}
                  title={profile.trackTitle}
                  src={profile.trackUrl}
                  hueA={profile.hueA}
                  hueB={profile.hueB}
                />
              </div>
            )}

            <Links profile={profile} layout={layout} className="mt-5 text-left" />

            <Stats className="mt-5 border-t border-line pt-4" profile={profile} />
          </div>
        )}

        {layout === "projects" && (
          <div className="p-5 sm:p-7">
            <Header profile={profile} size={54} />

            <Bio
              profile={profile}
              className="mt-4 text-[14px] leading-relaxed text-ink/80"
            />

            {showInlinePlayer && (
              <div className="mt-5">
                <Player
                  profile={profile}
                  title={profile.trackTitle}
                  src={profile.trackUrl}
                  hueA={profile.hueA}
                  hueB={profile.hueB}
                />
              </div>
            )}

            <Links profile={profile} layout={layout} className="mt-5" />

            <Stats className="mt-5 border-t border-line pt-4" profile={profile} />
          </div>
        )}

        {layout === "terminal" && (
          <div className="p-5 font-mono sm:p-6">
            <div className="flex items-center justify-between gap-3 text-[10.5px] text-faint">
              {addresses.length > 0 && (
                <span className="min-w-0 truncate">
                  {addresses.map((handle, index) => (
                    <span key={handle}>
                      {index > 0 ? " " : ""}~/{addressText(profile, handle)}
                    </span>
                  ))}
                </span>
              )}
              <Role profile={profile} className="truncate" />
            </div>

            <div className="mt-4 flex items-center gap-3">
              {profile.showAvatar && <Avatar {...avatarProps(profile, 40)} />}
              <div className="min-w-0">
                <ProfileName profile={profile} size="sm" />
                <BadgeRow profile={profile} limit={2} className="mt-2" />
              </div>
            </div>

            {profile.showBio && profile.bio.trim() && (
              <p className="mt-4 text-[12px] leading-relaxed text-ink/70">
                <span className="mr-1 text-accent">$</span>
                <AnimatedText
                  text={profile.bio}
                  effect={profile.textAnim}
                  speed={profile.textAnimSpeed}
                />
              </p>
            )}

            {showInlinePlayer && (
              <div className="mt-4">
                <Player
                  profile={profile}
                  title={profile.trackTitle}
                  src={profile.trackUrl}
                  hueA={profile.hueA}
                  hueB={profile.hueB}
                />
              </div>
            )}

            {profile.linkStyle === "auto" ? (
              <div className="mt-4 space-y-1">
                {profile.links.map((link) => (
                  <a
                    key={link.id}
                    {...previewAttrs(link)}
                    href={safeHref(link.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-2 rounded-[6px] px-1.5 py-1 text-[12px] text-ink/75 transition-colors hover:bg-ink/5 hover:text-ink"
                  >
                    <span className="text-accent">→</span>
                    <LinkIcon name={link.icon} className="size-3.5" />
                    <span className="truncate">{link.label}</span>
                    <span className="ml-auto text-[10px] text-faint opacity-0 transition-opacity group-hover:opacity-100">
                      open
                    </span>
                  </a>
                ))}
              </div>
            ) : (
              <Links profile={profile} layout={layout} className="mt-4" />
            )}

            <Stats className="mt-4 border-t border-line pt-3" profile={profile} />
          </div>
        )}

        {layout === "poster" && (
          <div className="p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                {addresses.length > 0 && (
                  <p className="truncate font-mono text-[10px] tracking-[0.02em] text-faint">
                    {addresses
                      .map((handle) => `r1x.lol/${handle}`)
                      .join(" · ")}
                  </p>
                )}
                <ProfileName profile={profile} className="mt-3" size="lg" />
                <Role
                  profile={profile}
                  className="mt-2 text-[12px] tracking-[0.02em] text-muted"
                />
                <BadgeRow profile={profile} className="mt-3" />
              </div>
              {profile.showAvatar && <Avatar {...avatarProps(profile, 64)} />}
            </div>

            <Bio
              profile={profile}
              className="mt-5 max-w-[44ch] text-[14.5px] leading-relaxed text-ink/80"
            />

            {showInlinePlayer && (
              <div className="mt-5">
                <Player
                  profile={profile}
                  title={profile.trackTitle}
                  src={profile.trackUrl}
                  hueA={profile.hueA}
                  hueB={profile.hueB}
                />
              </div>
            )}

            <Links profile={profile} layout={layout} className="mt-5" />

            <Stats className="mt-5 border-t border-line pt-4" profile={profile} />
          </div>
        )}

        {layout === "split" && (
          <div>
            <div className="grid sm:grid-cols-[0.9fr_1.1fr]">
              <div className="border-b border-line p-5 sm:border-b-0 sm:border-r sm:p-6">
                {profile.showAvatar && <Avatar {...avatarProps(profile, 68)} />}
                <ProfileName profile={profile} className="mt-4" />
                <Role
                  profile={profile}
                  className="mt-1.5 text-[13px] text-muted"
                />
                <BadgeRow profile={profile} limit={2} className="mt-3" />
                <Bio
                  profile={profile}
                  className="mt-4 text-[13px] leading-relaxed text-ink/75"
                />
              </div>

              <div className="p-5 sm:p-6">
                {showInlinePlayer && (
                  <div className="mb-4">
                    <Player
                      profile={profile}
                      title={profile.trackTitle}
                      src={profile.trackUrl}
                      hueA={profile.hueA}
                      hueB={profile.hueB}
                    />
                  </div>
                )}
                <Links profile={profile} layout={layout} />
              </div>
            </div>

            <Stats
              className="border-t border-line px-5 py-3"
              profile={profile}
            />
          </div>
        )}

        {layout === "bento" && (
          <div className="p-3 sm:p-4">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="rounded-[20px] border border-line bg-ink/5 p-4 sm:col-span-2">
                <Header profile={profile} size={52} badgeLimit={2} />
                <Bio
                  profile={profile}
                  className="mt-3 text-[13px] leading-relaxed text-ink/75"
                />
              </div>

              <div className="rounded-[20px] border border-line bg-ink/5 p-4 sm:col-span-2">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[10px] tracking-[0.02em] text-faint">
                    links
                  </p>
                  <span className="font-mono text-[10px] text-faint">
                    {profile.links.length}
                  </span>
                </div>
                <Links
                  profile={profile}
                  layout={layout}
                  dense
                  className="mt-2"
                />
              </div>

              {showInlinePlayer && (
                <div className="rounded-[20px] border border-line bg-ink/5 p-4">
                  <p className="text-[10px] tracking-[0.02em] text-faint">
                    now playing
                  </p>
                  <div className="mt-3">
                    <Player
                      profile={profile}
                      title={profile.trackTitle}
                      src={profile.trackUrl}
                      hueA={profile.hueA}
                      hueB={profile.hueB}
                    />
                  </div>
                </div>
              )}

              {profile.showStats && (
                <div
                  className={`rounded-[20px] border border-line bg-ink/5 p-4 ${
                    showInlinePlayer ? "" : "sm:col-span-2"
                  }`}
                >
                  <p className="text-[10px] tracking-[0.02em] text-faint">
                    stats
                  </p>
                  <Stats className="mt-3" profile={profile} />
                </div>
              )}
            </div>
          </div>
        )}

        {layout === "duo" && (
          <div className="space-y-2.5 p-2.5 sm:p-3">
            <div className="rounded-[24px] border border-line bg-white/5 p-5">
              <Header profile={profile} size={56} badgeLimit={3} />
              <Bio
                profile={profile}
                className="mt-3 text-[13px] leading-relaxed text-ink/75"
              />
            </div>

            <div className="rounded-[24px] border border-line bg-white/5 p-5">
              {showInlinePlayer && (
                <div className="mb-4">
                  <Player
                    profile={profile}
                    title={profile.trackTitle}
                    src={profile.trackUrl}
                    hueA={profile.hueA}
                    hueB={profile.hueB}
                  />
                </div>
              )}
              <Links profile={profile} layout={layout} />
              <Stats
                className="mt-4 border-t border-line pt-3"
                profile={profile}
              />
            </div>
          </div>
        )}

        {layout === "ticket" && (
          <div>
            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  {addresses.length > 0 && (
                    <p className="truncate font-mono text-[9.5px] tracking-[0.02em] text-faint">
                      admit one ·{" "}
                      {addresses
                        .map((handle) => `r1x.lol/${handle}`)
                        .join(" · ")}
                    </p>
                  )}
                  <ProfileName profile={profile} className="mt-2" />
                  <Role
                    profile={profile}
                    className="mt-1.5 text-[13px] text-muted"
                  />
                  <BadgeRow profile={profile} limit={2} className="mt-2" />
                </div>
                {profile.showAvatar && <Avatar {...avatarProps(profile, 52)} />}
              </div>

              <Bio
                profile={profile}
                className="mt-4 text-[13px] leading-relaxed text-ink/75"
              />
            </div>

            <div className="flex items-center gap-2 border-y border-dashed border-line-strong px-5 py-2 font-mono text-[9px] tracking-[0.02em] text-faint">
              <span>links</span>
              <span className="ml-auto">{profile.links.length} entries</span>
            </div>

            <div className="p-5 sm:p-6">
              {showInlinePlayer && (
                <div className="mb-4">
                  <Player
                    profile={profile}
                    title={profile.trackTitle}
                    src={profile.trackUrl}
                    hueA={profile.hueA}
                    hueB={profile.hueB}
                  />
                </div>
              )}
              <Links profile={profile} layout={layout} dense />
              <Stats
                className="mt-4 border-t border-line pt-3"
                profile={profile}
              />
            </div>
          </div>
        )}

        {layout === "cover" && (
          <div>
            <div className="relative h-[190px] overflow-hidden sm:h-[230px]">
              <CardPhoto profile={profile} className="absolute inset-0" />
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                <div className="min-w-0">
                  <ProfileName
                    profile={profile}
                    className="text-white"
                    size="lg"
                  />
                  <Role
                    profile={profile}
                    className="mt-1.5 truncate text-[12.5px] text-white/70"
                  />
                </div>
                {profile.showAvatar && <Avatar {...avatarProps(profile, 46)} />}
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <BadgeRow profile={profile} />

              <Bio
                profile={profile}
                className="mt-3 text-[13.5px] leading-relaxed text-ink/80"
              />

              {showInlinePlayer && (
                <div className="mt-4">
                  <Player
                    profile={profile}
                    title={profile.trackTitle}
                    src={profile.trackUrl}
                    hueA={profile.hueA}
                    hueB={profile.hueB}
                  />
                </div>
              )}

              <Links profile={profile} layout={layout} className="mt-4" />

              <Stats
                className="mt-4 border-t border-line pt-3"
                profile={profile}
              />
            </div>
          </div>
        )}

        {layout === "canvas" && (
          <div className="relative flex min-h-[560px] flex-col justify-end overflow-hidden">
            <CardPhoto profile={profile} className="absolute inset-0" />
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/10" />

            <div className="relative p-5 sm:p-7">
              <div className="flex items-center gap-3">
                {profile.showAvatar && <Avatar {...avatarProps(profile, 52)} />}
                <div className="min-w-0">
                  <p className="truncate font-mono text-[10px] tracking-[0.02em] text-white/60">
                    @{profile.handle}
                  </p>
                  <ProfileName profile={profile} className="mt-1 text-white" />
                  <Role
                    profile={profile}
                    className="mt-1 truncate text-[12.5px] text-white/70"
                  />
                </div>
              </div>

              <BadgeRow profile={profile} className="mt-3" />

              <Bio
                profile={profile}
                className="mt-3 max-w-[42ch] text-[13.5px] leading-relaxed text-white/80"
              />

              {showInlinePlayer && (
                <div className="mt-4">
                  <Player
                    profile={profile}
                    title={profile.trackTitle}
                    src={profile.trackUrl}
                    hueA={profile.hueA}
                    hueB={profile.hueB}
                  />
                </div>
              )}

              <Links profile={profile} layout={layout} className="mt-4" />

              <Stats
                className="mt-4 border-t border-white/15 pt-3"
                profile={profile}
              />
            </div>
          </div>
        )}

        {layout === "polaroid" && (
          <div className="p-3 sm:p-4">
            <div className="rounded-[18px] bg-[#f5f1e8] p-2.5 pb-3 text-[#141a24] shadow-[0_18px_40px_-20px_rgba(0,0,0,0.7)]">
              <div className="relative aspect-[16/11] overflow-hidden rounded-[10px] bg-[#d9d3c5]">
                <CardPhoto profile={profile} className="absolute inset-0" />
              </div>
              <div className="flex items-end justify-between gap-3 px-1.5 pt-3">
                <div className="min-w-0">
                  <ProfileName
                    profile={profile}
                    className="text-[#141a24]"
                    size="sm"
                  />
                  <Role
                    profile={profile}
                    className="mt-1 truncate text-[10.5px] tracking-[0.02em] text-[#5b6270]"
                  />
                </div>
                {profile.showAvatar && <Avatar {...avatarProps(profile, 40)} />}
              </div>
            </div>

            <div className="px-1 pt-4">
              <BadgeRow profile={profile} />

              <Bio
                profile={profile}
                className="mt-2.5 text-[13px] leading-relaxed text-ink/75"
              />

              {showInlinePlayer && (
                <div className="mt-4">
                  <Player
                    profile={profile}
                    title={profile.trackTitle}
                    src={profile.trackUrl}
                    hueA={profile.hueA}
                    hueB={profile.hueB}
                  />
                </div>
              )}

              <Links profile={profile} layout={layout} className="mt-4" />

              <Stats
                className="mt-4 border-t border-line pt-3"
                profile={profile}
              />
            </div>
          </div>
        )}

        {layout === "magazine" && (
          <div>
            <div className="grid sm:grid-cols-[0.85fr_1.15fr]">
              <div className="relative min-h-[210px] sm:min-h-[320px]">
                <CardPhoto profile={profile} className="absolute inset-0" />
              </div>

              <div className="p-5 sm:p-6">
                <p className="truncate font-mono text-[9.5px] tracking-[0.02em] text-faint">
                  issue 01 · @{profile.handle}
                </p>
                <ProfileName profile={profile} className="mt-2.5" size="lg" />
                <Role
                  profile={profile}
                  className="mt-1.5 text-[12.5px] text-muted"
                />
                <BadgeRow profile={profile} limit={2} className="mt-2" />

                <Bio
                  profile={profile}
                  className="mt-3 text-[13px] leading-relaxed text-ink/75"
                />

                {showInlinePlayer && (
                  <div className="mt-4">
                    <Player
                      profile={profile}
                      title={profile.trackTitle}
                      src={profile.trackUrl}
                      hueA={profile.hueA}
                      hueB={profile.hueB}
                    />
                  </div>
                )}

                <Links profile={profile} layout={layout} dense className="mt-4" />
              </div>
            </div>

            <Stats
              className="border-t border-line px-5 py-3"
              profile={profile}
            />
          </div>
        )}

        {/* The two spread layouts below are page compositions: the stage hands
            them the whole width and the shell above draws no card at all. */}
        {layout === "wall" && (
          <div>
            <section
              className={`rounded-[26px] border p-5 sm:p-6 ${CARD_SURFACE[profile.card]}`}
            >
              <Header profile={profile} size={64} badgeLimit={3} />
              <Bio
                profile={profile}
                className="mt-4 max-w-[62ch] text-[14px] leading-relaxed text-ink/80"
              />
              <Stats
                className="mt-5 border-t border-line pt-4"
                profile={profile}
              />
            </section>

            {showInlinePlayer && (
              <div className="mt-3">
                <Player
                  profile={profile}
                  title={profile.trackTitle}
                  src={profile.trackUrl}
                  hueA={profile.hueA}
                  hueB={profile.hueB}
                />
              </div>
            )}

            <Links profile={profile} layout={layout} className="mt-3" />
          </div>
        )}

        {layout === "rail" && (
          <div className="@container">
            <div className="grid gap-3 @3xl:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] @3xl:items-start">
              <section
                className={`rounded-[26px] border p-5 ${CARD_SURFACE[profile.card]}`}
              >
                {profile.showAvatar && <Avatar {...avatarProps(profile, 88)} />}
                <ProfileName profile={profile} className="mt-4" size="lg" />
                <Role
                  profile={profile}
                  className="mt-1.5 text-[13px] text-muted"
                />
                <BadgeRow profile={profile} limit={3} className="mt-3" />
                <Bio
                  profile={profile}
                  className="mt-4 text-[13.5px] leading-relaxed text-ink/75"
                />
                <Stats
                  profile={profile}
                  className="mt-5 border-t border-line pt-4"
                />
              </section>

              <section
                className={`rounded-[26px] border p-4 sm:p-5 ${CARD_SURFACE[profile.card]}`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[12px] text-muted">{t("all links")}</p>
                  <span className="font-mono text-[10.5px] text-faint">
                    {profile.links.length}
                  </span>
                </div>

                {showInlinePlayer && (
                  <div className="mt-3">
                    <Player
                      profile={profile}
                      title={profile.trackTitle}
                      src={profile.trackUrl}
                      hueA={profile.hueA}
                      hueB={profile.hueB}
                    />
                  </div>
                )}

                <Links profile={profile} layout={layout} className="mt-3" />
              </section>
            </div>
          </div>
        )}

        {/* No card, no panels, no pills — only words on the background. */}
        {layout === "text" && (
          <div className="px-1 sm:px-2">
            <div className="flex items-start gap-4">
              {profile.showAvatar && (
                <Avatar {...avatarProps(profile, 56)} />
              )}
              <div className="min-w-0 pt-0.5">
                <ProfileName profile={profile} size="lg" />
                <Role
                  profile={profile}
                  className="mt-2 text-[13px] text-muted"
                />
                <BadgeRow profile={profile} className="mt-2.5" />
              </div>
            </div>

            <Bio
              profile={profile}
              className="mt-5 max-w-[58ch] text-[14.5px] leading-relaxed text-ink/80"
            />

            {showInlinePlayer && (
              <div className="mt-5">
                <Player
                  profile={profile}
                  title={profile.trackTitle}
                  src={profile.trackUrl}
                  hueA={profile.hueA}
                  hueB={profile.hueB}
                />
              </div>
            )}

            {profile.linkStyle === "auto" ? (
              <TextLinks profile={profile} />
            ) : (
              <Links profile={profile} layout={layout} className="mt-6" />
            )}

            <Stats className="mt-6" profile={profile} inline />
          </div>
        )}
      </div>
    </div>
  );
});
