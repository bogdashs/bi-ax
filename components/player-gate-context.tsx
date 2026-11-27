"use client";

import { createContext, useContext } from "react";

/**
 * True while the "click to enter" gate covers the page. Players read this so
 * autoplay does not start before the visitor makes the unlocking click.
 */
export const PlayerGateContext = createContext(false);

export function usePlayerGate(): boolean {
  return useContext(PlayerGateContext);
}
