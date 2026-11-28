import {
  siApplemusic,
  siArtstation,
  siBandcamp,
  siBattledotnet,
  siBehance,
  siBluesky,
  siBoosty,
  siCurseforge,
  siDeezer,
  siDeviantart,
  siDiscord,
  siDribbble,
  siEpicgames,
  siFacebook,
  siFlickr,
  siGithub,
  siItchdotio,
  siKick,
  siKofi,
  siMastodon,
  siModrinth,
  siNamemc,
  siNpm,
  siPatreon,
  siPinterest,
  siReddit,
  siRiotgames,
  siRoblox,
  siSnapchat,
  siSoundcloud,
  siSpigotmc,
  siSpotify,
  siSteam,
  siTelegram,
  siThreads,
  siTiktok,
  siTumblr,
  siTwitch,
  siUnsplash,
  siVimeo,
  siVk,
  siX,
  siYoutube,
  siYoutubemusic,
  type SimpleIcon,
} from "simple-icons";
import { Camera, Code2, Globe, HandCoins, Mail, Palette, type LucideIcon } from "lucide-react";
import type { IconName } from "@/lib/demos";

const BRANDS: Partial<Record<IconName, SimpleIcon>> = {
  tiktok: siTiktok,
  youtube: siYoutube,
  twitch: siTwitch,
  x: siX,
  discord: siDiscord,
  spotify: siSpotify,
  soundcloud: siSoundcloud,
  telegram: siTelegram,
  github: siGithub,
  npm: siNpm,
  behance: siBehance,
  vk: siVk,
  boosty: siBoosty,
  patreon: siPatreon,
  namemc: siNamemc,
  modrinth: siModrinth,
  curseforge: siCurseforge,
  spigotmc: siSpigotmc,
  steam: siSteam,
  roblox: siRoblox,
  itchio: siItchdotio,
  epicgames: siEpicgames,
  battlenet: siBattledotnet,
  riotgames: siRiotgames,
  artstation: siArtstation,
  deviantart: siDeviantart,
  dribbble: siDribbble,
  unsplash: siUnsplash,
  facebook: siFacebook,
  reddit: siReddit,
  bluesky: siBluesky,
  threads: siThreads,
  mastodon: siMastodon,
  pinterest: siPinterest,
  snapchat: siSnapchat,
  kick: siKick,
  vimeo: siVimeo,
  tumblr: siTumblr,
  flickr: siFlickr,
  applemusic: siApplemusic,
  deezer: siDeezer,
  bandcamp: siBandcamp,
  youtubemusic: siYoutubemusic,
  kofi: siKofi,
};

const LINE: Partial<Record<IconName, LucideIcon>> = {
  camera: Camera,
  palette: Palette,
  code: Code2,
  globe: Globe,
  mail: Mail,
  // DonationAlerts is not in Simple Icons; a hand-with-coins reads clearly.
  donationalerts: HandCoins,
};

export function LinkIcon({
  name,
  className,
}: {
  name: IconName;
  className?: string;
}) {
  const brand = BRANDS[name];
  if (brand) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className={className}
      >
        <path d={brand.path} />
      </svg>
    );
  }

  const Icon = LINE[name] ?? Globe;
  return <Icon className={className} aria-hidden="true" strokeWidth={1.8} />;
}
