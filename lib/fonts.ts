export const CUSTOM_FONT_FAMILY = "biax-custom";
export const MAX_FONT_MB = 5;
export const FONT_ACCEPT = ".woff2,.woff,.ttf,.otf,font/*";

export function isFontFile(file: File): boolean {
  if (file.type.startsWith("font/")) return true;
  return /\.(woff2?|ttf|otf)$/i.test(file.name);
}
