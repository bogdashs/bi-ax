import {
  Award,
  Crown,
  Eye,
  EyeOff,
  Feather,
  Flame,
  Image,
  Link2,
  MousePointerClick,
  Music,
  Palette,
  Quote,
  Radar,
  Rocket,
  Shield,
  Sparkles,
  Type,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";
import type { BadgeIconName } from "@/lib/badges";

const ICONS: Record<BadgeIconName, LucideIcon> = {
  award: Award,
  click: MousePointerClick,
  crown: Crown,
  eye: Eye,
  "eye-off": EyeOff,
  feather: Feather,
  flame: Flame,
  image: Image,
  link: Link2,
  music: Music,
  palette: Palette,
  quote: Quote,
  radar: Radar,
  rocket: Rocket,
  shield: Shield,
  sparkles: Sparkles,
  type: Type,
  wand: WandSparkles,
};

export function BadgeIcon({
  name,
  className,
}: {
  name: BadgeIconName;
  className?: string;
}) {
  const Icon = ICONS[name] ?? Award;
  return <Icon className={className} strokeWidth={1.8} aria-hidden="true" />;
}
