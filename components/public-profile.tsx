"use client";

import { useEffect, useRef, useState } from "react";
import { FreeHandle } from "@/components/free-handle";
import { ProfileStage } from "@/components/profile-stage";
import type { BiaProfile } from "@/lib/profile";
import { VIEW_DWELL_MS } from "@/lib/view-constants";

/**
 * The page is resolved on the server (demo or Postgres profile); the public
 * counter is then recorded by POST /api/views/<handle>.
 *
 * The request is delayed until the page has been visible for a moment and it
 * carries the single-use token minted by the render. The server keeps a salted
 * IP + coarse browser-family hash in memory for 24 hours, so a reload does not
 * add a view; a different client or a later visit does. There is intentionally no
 * localStorage fallback: it would shadow every real profile with the visitor's
 * own draft.
 */
export function PublicProfile({
  handle,
  profile,
  viewToken,
  reportable = false,
}: {
  handle: string;
  profile: BiaProfile | null;
  /** Signed by the page render; the counter rejects anything else. */
  viewToken: string;
  /** False for demo pages: they are ours, not a user's. */
  reportable?: boolean;
}) {
  const [views, setViews] = useState(profile?.views ?? 0);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (!profile) return;
    setViews(profile.views);

    let timer: ReturnType<typeof setTimeout> | null = null;
    let sent = false;

    const send = () => {
      timer = null;
      if (sent) return;
      sent = true;

      const url = `/api/views/${encodeURIComponent(handle)}?t=${encodeURIComponent(
        viewToken,
      )}`;
      fetch(url, { method: "POST", cache: "no-store", keepalive: true })
        .then((response) =>
          response.ok && response.status !== 204 ? response.json() : null,
        )
        .then((data: { counted?: boolean } | null) => {
          if (!alive.current || data?.counted !== true) return;
          setViews((current) => current + 1);
        })
        .catch(() => {
          /* counting must never break the page */
        });
    };

    const start = () => {
      if (sent || timer) return;
      timer = setTimeout(send, VIEW_DWELL_MS);
    };

    const stop = () => {
      if (timer) clearTimeout(timer);
      timer = null;
    };

    // A background tab, a prefetch or a bounce is not a read.
    const onVisibility = () => {
      if (document.visibilityState === "visible") start();
      else stop();
    };

    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      stop();
    };
  }, [handle, profile, viewToken]);

  if (!profile) return <FreeHandle handle={handle} />;

  return (
    <ProfileStage
      reportable={reportable}
      profile={{ ...profile, views }}
    />
  );
}
