import { SITE } from "@/lib/site";

/**
 * Brand lockup: the sail mark, then the wordmark. The mark is decorative —
 * the name next to it already carries the meaning — and `w-auto` keeps the
 * source aspect on every surface (header pill, editor, profile footer).
 */
export function BrandMark({ className = "" }: { className?: string }) {
  const dot = SITE.host.indexOf(".");
  const name = dot > 0 ? SITE.host.slice(0, dot) : SITE.host;
  const tld = dot > 0 ? SITE.host.slice(dot) : "";

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/mark.png"
        alt=""
        aria-hidden="true"
        width={256}
        height={236}
        decoding="async"
        className="h-[26px] w-auto shrink-0 select-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]"
      />
      <span>
        {name}
        {tld && <span className="text-faint">{tld}</span>}
      </span>
    </span>
  );
}
