"use client";

import { useEffect, useState } from "react";
import { FreeHandle } from "@/components/free-handle";
import { ProfileStage } from "@/components/profile-stage";
import type { BiaProfile } from "@/lib/profile";

/**
 * The page is resolved on the server (demo or Postgres profile); the public
 * counter is then recorded once per visitor per day by POST /api/views/<handle>.
 * There is intentionally no localStorage fallback: it would shadow every real
 * profile with the visitor's own draft.
 */
export function PublicProfile({
  handle,
  profile,
  reportable = false,
}: {
  handle: string;
  profile: BiaProfile | null;
  /** False for demo pages: they are ours, not a user's. */
  reportable?: boolean;
}) {
  const [views, setViews] = useState(profile?.views ?? 0);

  useEffect(() => {
    if (!profile) return;
    setViews(profile.views);

    let cancelled = false;
    const controller = new AbortController();

    fetch(`/api/views/${encodeURIComponent(handle)}`, {
      method: "POST",
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { views?: number } | null) => {
        if (cancelled || typeof data?.views !== "number") return;
        setViews(data.views);
      })
      .catch(() => {
        /* counting must never break the page */
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [handle, profile]);

  if (!profile) return <FreeHandle handle={handle} />;

  return (
    <ProfileStage
      reportable={reportable}
      profile={{ ...profile, views }}
    />
  );
}
