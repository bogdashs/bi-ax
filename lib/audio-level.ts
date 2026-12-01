/**
 * Routes the profile track through a Web Audio analyser and exposes the
 * smoothed loudness as the `--bx-level` CSS variable (0–1) on <html>.
 *
 * Only same-origin sources can be analysed: a cross-origin <audio> without
 * CORS headers would go silent once it is turned into a MediaElementSource.
 */

let context: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let source: MediaElementAudioSourceNode | null = null;
let samples: Uint8Array<ArrayBuffer> | null = null;
let frequency: Uint8Array<ArrayBuffer> | null = null;
let frame = 0;
let level = 0;

// An element can only be wrapped in one MediaElementSource per context, and
// creating it twice throws. Keep the wrapped node so toggling the analyser
// off and on again reuses it instead of going silent.
const elementSources = new WeakMap<
  HTMLAudioElement,
  { context: AudioContext; node: MediaElementAudioSourceNode }
>();

function writeLevel(value: number) {
  if (typeof document === "undefined") return;
  document.documentElement.style.setProperty("--bx-level", value.toFixed(3));
}

export function canAnalyzeAudio(url: string | null | undefined): boolean {
  if (!url) return false;
  if (url.startsWith("blob:") || url.startsWith("data:")) return true;
  try {
    return new URL(url, window.location.href).origin === window.location.origin;
  } catch {
    return false;
  }
}

export function resumeAudioLevel() {
  void context?.resume().catch(() => {});
}

export function detachAudioLevel() {
  cancelAnimationFrame(frame);
  frame = 0;
  try {
    source?.disconnect();
  } catch {
    /* already disconnected */
  }
  try {
    analyser?.disconnect();
  } catch {
    /* already disconnected */
  }
  source = null;
  analyser = null;
  samples = null;
  frequency = null;
  level = 0;
  writeLevel(0);
}

/** Returns a cleanup function. Safe to call on unsupported browsers. */
export function attachAudioLevel(audio: HTMLAudioElement): () => void {
  if (typeof window === "undefined") return () => {};

  detachAudioLevel();

  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return () => {};

    if (!context || context.state === "closed") context = new Ctor();

    const cached = elementSources.get(audio);
    if (cached && cached.context === context) {
      source = cached.node;
    } else {
      source = context.createMediaElementSource(audio);
      elementSources.set(audio, { context, node: source });
    }

    analyser = context.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.75;
    source.connect(analyser);
    analyser.connect(context.destination);
    samples = new Uint8Array(new ArrayBuffer(analyser.fftSize));
    frequency = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));

    const resume = () => {
      void context?.resume().catch(() => {});
      // A paused element produces no sound, so the analyser is pure waste.
      // Start the loop again the moment playback resumes.
      if (!frame) frame = requestAnimationFrame(tick);
    };
    audio.addEventListener("play", resume);

    const tick = () => {
      const node = analyser;
      const buffer = samples;
      if (!node || !buffer) return;

      if (audio.paused) {
        /*
         * Keep the exact decay the old always-on loop produced for a paused
         * element (silence → target 0, the slow branch of the smoothing) and
         * stop once it has settled. Same pixels, no per-frame FFT.
         */
        if (level <= 0.002) {
          level = 0;
          writeLevel(0);
          frame = 0;
          return;
        }
        level += (0 - level) * 0.12;
        writeLevel(level);
        frame = requestAnimationFrame(tick);
        return;
      }

      node.getByteTimeDomainData(buffer);
      let sum = 0;
      for (let index = 0; index < buffer.length; index += 1) {
        const value = (buffer[index] - 128) / 128;
        sum += value * value;
      }
      const rms = Math.sqrt(sum / buffer.length);
      const target = Math.min(1, rms * 3.4);
      level += (target - level) * (target > level ? 0.5 : 0.12);
      writeLevel(level);

      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      audio.removeEventListener("play", resume);
      detachAudioLevel();
    };
  } catch {
    return () => {};
  }
}

/**
 * Averages the analyser into `count` log-spaced bands (0–1).
 * Returns null when no track is connected.
 */
export function readSpectrum(count: number): number[] | null {
  const node = analyser;
  if (!node) return null;
  if (!frequency) {
    frequency = new Uint8Array(new ArrayBuffer(node.frequencyBinCount));
  }

  node.getByteFrequencyData(frequency);
  const bins = frequency.length;
  if (bins === 0) return null;

  const minBin = 1;
  const maxBin = Math.max(minBin + 1, Math.floor(bins * 0.72));
  const result: number[] = [];

  for (let index = 0; index < count; index += 1) {
    const start = Math.floor(
      minBin * Math.pow(maxBin / minBin, index / count),
    );
    const end = Math.max(
      start + 1,
      Math.floor(minBin * Math.pow(maxBin / minBin, (index + 1) / count)),
    );
    let sum = 0;
    let used = 0;
    for (let bin = start; bin < end && bin < bins; bin += 1) {
      sum += frequency[bin];
      used += 1;
    }
    result.push(used ? sum / used / 255 : 0);
  }

  return result;
}
