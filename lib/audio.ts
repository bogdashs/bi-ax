import { MEDIA_KINDS } from "@/lib/media-kinds";

/** Fired by the "click to enter" gate so players can start inside the gesture. */
export const AUDIO_ENTER_EVENT = "biax:audio-enter";

export const MAX_AUDIO_MB = MEDIA_KINDS.audio.maxMb;
export const AUDIO_ACCEPT = "audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac";

export function isAudioFile(file: File): boolean {
  if (file.type.startsWith("audio/")) return true;
  return /\.(mp3|wav|ogg|oga|m4a|aac|flac)$/i.test(file.name);
}
