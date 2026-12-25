"use client";

/**
 * Open-source procedural sound engine for WARISAN Studio Bahasa Daerah.
 * Built purely on the W3C Web Audio API using Nusantara pentatonic (slendro-inspired)
 * harmonic tones — zero Google TTS, zero external API calls, zero proprietary audio files.
 */

const STORAGE_KEY = "warisan:learning:sound-enabled";

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx || sharedCtx.state === "closed") {
    sharedCtx = new Ctor();
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export function isLearningSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? true : raw === "1";
  } catch {
    return true;
  }
}

export function setLearningSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    // Ignore unavailable storage.
  }
}

function scheduleTone(
  ctx: AudioContext,
  frequency: number,
  startOffsetSec: number,
  durationSec: number,
  volume = 0.12,
  type: OscillatorType = "triangle",
) {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

/** Soft kenong-like tap when selecting an option or word tile. */
export function playSelectSound(): void {
  if (!isLearningSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  scheduleTone(ctx, 523.25, 0, 0.09, 0.08, "sine");
}

/** Bright ascending Nusantara pentatonic chime for exact correct answers. */
export function playCorrectSound(): void {
  if (!isLearningSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  // Slendro-inspired bright lift: C5 -> D5 -> G5
  scheduleTone(ctx, 523.25, 0, 0.16, 0.12, "triangle");
  scheduleTone(ctx, 587.33, 0.08, 0.18, 0.12, "triangle");
  scheduleTone(ctx, 783.99, 0.16, 0.28, 0.14, "sine");
}

/** Warm two-note chime for near-match answers that still count as correct. */
export function playNearMatchSound(): void {
  if (!isLearningSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  scheduleTone(ctx, 440, 0, 0.16, 0.11, "triangle");
  scheduleTone(ctx, 587.33, 0.1, 0.24, 0.12, "sine");
}

/** Gentle low kempul-like tone for incorrect answers (non-jarring). */
export function playIncorrectSound(): void {
  if (!isLearningSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  scheduleTone(ctx, 293.66, 0, 0.18, 0.1, "sine");
  scheduleTone(ctx, 246.94, 0.11, 0.24, 0.1, "sine");
}

/** Cheerful 4-note pentatonic fanfare when completing a quiz successfully. */
export function playCelebrationFanfare(): void {
  if (!isLearningSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  // Pentatonic fanfare: C5 -> D5 -> G5 -> A5 -> C6
  const notes = [523.25, 587.33, 783.99, 880.0, 1046.5];
  notes.forEach((freq, idx) => {
    scheduleTone(
      ctx,
      freq,
      idx * 0.085,
      idx === notes.length - 1 ? 0.42 : 0.18,
      0.12,
      "triangle",
    );
  });
}

/** Gentle rhythmic syllable cadence chime to help practice reading rhythm. */
export function playSyllableCadence(syllables: string): void {
  if (!isLearningSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const parts = syllables
    .split(/[-–\s]+/u)
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 8);
  const scale = [440, 523.25, 587.33, 659.25];
  parts.forEach((_, idx) => {
    const freq = scale[idx % scale.length];
    scheduleTone(ctx, freq, idx * 0.16, 0.13, 0.09, "sine");
  });
}
