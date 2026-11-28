"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTr } from "@/components/locale-provider";
import { ProfileStage } from "@/components/profile-stage";
import { mergeProfile, STORAGE_KEY, type BiaProfile } from "@/lib/profile";

/**
 * Local-only view of the saved profile. Unlike /<handle>, this ignores the
 * handle and demo reservations, so you can always see your own edits.
 */
export function MyProfile() {
  const t = useTr();
  const [saved, setSaved] = useState<BiaProfile | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setSaved(mergeProfile(JSON.parse(raw)));
    } catch {
      setSaved(null);
    }
    setReady(true);
  }, []);

  if (!ready) {
    return (
      <main className="grid min-h-dvh place-items-center">
        <span className="size-8 animate-spin rounded-full border-2 border-line-strong border-t-white/70" />
      </main>
    );
  }

  if (saved) return <ProfileStage profile={saved} />;

  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <div className="glass w-full max-w-[420px] rounded-[28px] p-7 text-center">
        <p className="font-mono text-[11px] text-faint">{t("my page")}</p>
        <h1 className="mt-3 font-display text-[30px] font-semibold leading-tight">
          {t("nothing saved yet")}
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          {t("Open the editor, customize your page and save it.")}
        </p>
        <Link
          href="/dashboard"
          className="shine grad-brand mt-5 inline-flex items-center justify-center rounded-full px-5 py-3 text-[13.5px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5"
        >
          {t("open editor")}
        </Link>
      </div>
    </main>
  );
}
