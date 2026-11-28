export type Theme = "night" | "black";

export const THEME_COOKIE = "biax_theme";
export const THEME_KEY = "biax:theme:v1";
export const DEFAULT_THEME: Theme = "night";

export function normalizeTheme(value: string | null | undefined): Theme {
  return value === "black" ? "black" : "night";
}

/** Runs before paint so a black-theme visitor never sees a dark-blue flash. */
export const THEME_INIT_SCRIPT = `(function(){try{var v=localStorage.getItem("${THEME_KEY}");if(v!=="black")v="night";document.documentElement.dataset.theme=v;}catch(e){}})();`;
