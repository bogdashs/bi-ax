"use client";

import { useEffect, useState } from "react";
import { useMediaSrc } from "@/components/use-media-src";
import { CUSTOM_FONT_FAMILY } from "@/lib/fonts";

/**
 * Load an uploaded font from IndexedDB (or a URL) and expose its family name.
 * Returns null until the face is ready, so the card can keep its fallback.
 */
export function useCustomFont(ref: string | undefined): string | null {
  const src = useMediaSrc(ref);
  const [family, setFamily] = useState<string | null>(null);

  useEffect(() => {
    if (!src || typeof FontFace === "undefined") {
      setFamily(null);
      return;
    }

    let cancelled = false;
    const face = new FontFace(CUSTOM_FONT_FAMILY, `url("${src}")`);

    face
      .load()
      .then((loaded) => {
        if (cancelled) return;
        document.fonts.add(loaded);
        setFamily(CUSTOM_FONT_FAMILY);
      })
      .catch(() => {
        if (!cancelled) setFamily(null);
      });

    return () => {
      cancelled = true;
      document.fonts.delete(face);
    };
  }, [src]);

  return family;
}
