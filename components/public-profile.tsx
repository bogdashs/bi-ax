"use client";

import { useEffect, useState } from "react";
import { FreeHandle } from "@/components/free-handle";
import { ProfileStage } from "@/components/profile-stage";
import type { BiaProfile } from "@/lib/profile";
import { recordView } from "@/lib/views";

/**
 * The page is resolved on the server (demo or Postgres profile) and only the
 * device-local view boost is applied here. There is intentionally no
 * localStorage fallback: it would shadow every real profile.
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
  const [viewBoost, setViewBoost] = useState(0);

  useEffect(() => {
    if (profile) setViewBoost(recordView(handle));
  }, [handle, profile]);

  if (!profile) return <FreeHandle handle={handle} />;

  return (
    <ProfileStage
      reportable={reportable}
      profile={{ ...profile, views: profile.views + viewBoost }}
    />
  );
}
