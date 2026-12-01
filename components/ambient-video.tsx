"use client";

import { useEffect, useRef } from "react";

/**
 * Ambient, muted, looping decoration. The element is created on the server
 * render exactly like a plain `<video autoPlay>`, but it is paused once it is
 * more than a screen or so outside the viewport: a decoding video keeps the
 * GPU and the media pipeline busy the whole time a phone sits on the hero.
 *
 * `rootMargin` is deliberately generous, so the clip has already started by
 * the time the block scrolls in — the visible result is the same video the
 * design always showed.
 */
export function AmbientVideo({
  src,
  className = "",
  poster,
}: {
  src: string;
  className?: string;
  poster?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void video.play().catch(() => {
            /* autoplay may be blocked; the first frame still shows */
          });
        } else {
          video.pause();
        }
      },
      { rootMargin: "1000px 0px 1000px 0px" },
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      className={className}
      src={src}
      poster={poster}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden="true"
      tabIndex={-1}
    />
  );
}
