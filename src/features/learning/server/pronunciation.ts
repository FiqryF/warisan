import "server-only";

import { createHash } from "node:crypto";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";

const LANGUAGE_CODES = {
  su: "su",
  jv: "jv",
  ban: "ban",
  // ElevenLabs does not list Minangkabau as a supported language. Indonesian
  // is the closest available normalization hint; it cannot ensure Minang accent.
  min: "id",
} as const;

type Language = keyof typeof LANGUAGE_CODES;

const MODEL_ID = "eleven_v4";
const OUTPUT_FORMAT = "mp3_44100_128";
const pending = new Map<string, Promise<Blob>>();

function isSupportedLanguage(language: string): language is Language {
  return Object.hasOwn(LANGUAGE_CODES, language);
}

export function readPronunciation(language: string, term: string) {
  if (!isSupportedLanguage(language)) return null;

  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim();
  if (!apiKey || !voiceId) throw new Error("ElevenLabs is not configured");

  const languageCode = LANGUAGE_CODES[language];
  const digest = createHash("sha256")
    .update(
      JSON.stringify([MODEL_ID, voiceId, languageCode, OUTPUT_FORMAT, term]),
    )
    .digest("hex");
  const path = `pronunciation/elevenlabs/${language}/${digest}.mp3`;
  const existing = pending.get(path);
  if (existing) return existing;

  const result = loadOrCreate(
    path,
    languageCode,
    term,
    apiKey,
    voiceId,
  ).finally(() => pending.delete(path));
  pending.set(path, result);
  return result;
}

async function loadOrCreate(
  path: string,
  languageCode: string,
  term: string,
  apiKey: string,
  voiceId: string,
) {
  const bucket = createPrivilegedSupabaseClient().storage.from(
    "learning-media-private",
  );
  const { data: exists } = await bucket.exists(path);
  if (exists) {
    const { data, error } = await bucket.download(path);
    if (error) throw error;
    return data;
  }

  const audio = await synthesize(languageCode, term, apiKey, voiceId);
  const { error } = await bucket.upload(path, audio, {
    contentType: "audio/mpeg",
    upsert: false,
  });
  if (!error) return audio;

  // A concurrent instance may have saved the same immutable audio.
  const { data: stored, error: downloadError } = await bucket.download(path);
  if (downloadError) throw error;
  return stored;
}

async function synthesize(
  languageCode: string,
  term: string,
  apiKey: string,
  voiceId: string,
) {
  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=${OUTPUT_FORMAT}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "xi-api-key": apiKey,
      },
      body: JSON.stringify({
        text: term,
        model_id: MODEL_ID,
        language_code: languageCode,
      }),
      signal: AbortSignal.timeout(45_000),
    },
  );
  if (!response.ok)
    throw new Error(`ElevenLabs speech request failed (${response.status})`);

  const audio = await response.arrayBuffer();
  if (!audio.byteLength) throw new Error("ElevenLabs returned empty audio");
  return new Blob([audio], { type: "audio/mpeg" });
}
