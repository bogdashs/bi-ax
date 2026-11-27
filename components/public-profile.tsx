"use client";

import { useEffect, useState } from "react";
import { FreeHandle } from "@/components/free-handle";
import { ProfileStage } from "@/components/profile-stage";
import { getDemo } from "@/lib/demos";
import {
  mergeProfile,
  STORAGE_KEY,
  toBiaProfile,
  type BiaProfile,
} from "@/lib/profile";
import { recordView } from "@/lib/views";

export function PublicProfile({ handle }: { handle: string }) {
  const [saved, setSaved] = useState<BiaProfile | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = mergeProfile(JSON.parse(raw));
        if (parsed.handle === handle && !getDemo(handle)) {
          setSaved({ ...parsed, views: parsed.views + recordView(handle) });
        } else {
          setSaved(parsed);
        }
      }
    } catch {
      setSaved(null);
    }
    setReady(true);
  }, [handle]);

  if (!ready) {
    return (
      <main className="grid min-h-dvh place-items-center">
        <span className="size-8 animate-spin rounded-full border-2 border-line-strong border-t-white/70" />
      </main>
    );
  }

  // Demo names are owned by the platform and always show the seeded page.
  const demo = getDemo(handle);
  if (demo) {
    return <ProfileStage profile={toBiaProfile(demo)} />;
  }

  if (saved && saved.handle === handle) {
    return <ProfileStage profile={saved} />;
  }

  return <FreeHandle handle={handle} />;
}
