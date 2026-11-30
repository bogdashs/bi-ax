import { SITE } from "@/lib/site";

/**
 * Wordmark. Keeps the name in the display face and quiets the TLD, so the mark
 * still reads as "r1x" at header size instead of a long domain string.
 */
export function BrandMark({ className = "" }: { className?: string }) {
  const dot = SITE.host.indexOf(".");
  const name = dot > 0 ? SITE.host.slice(0, dot) : SITE.host;
  const tld = dot > 0 ? SITE.host.slice(dot) : "";

  return (
    <span className={className}>
      {name}
      {tld && <span className="text-faint">{tld}</span>}
    </span>
  );
}
