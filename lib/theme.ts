export type Theme = "night" | "black";

export const THEME_COOKIE = "biax_theme";
export const THEME_KEY = "biax:theme:v1";
/** Pure black is the default; `night` is the opt-in blue variant. */
export const DEFAULT_THEME: Theme = "black";

/** Only an explicit "night" leaves black — a missing/unknown value is black. */
export function normalizeTheme(value: string | null | undefined): Theme {
  return value === "night" ? "night" : "black";
}

/** Runs before paint so a night-theme visitor never sees a black flash. */
export const THEME_INIT_SCRIPT = `(function(){try{var v=localStorage.getItem("${THEME_KEY}");if(v!=="night")v="black";document.documentElement.dataset.theme=v;}catch(e){}})();`;
