import { afterEach, expect, it, vi } from "vitest";

const storage = vi.hoisted(() => ({
  exists: vi.fn(),
  upload: vi.fn(),
  download: vi.fn(),
  from: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({
  createPrivilegedSupabaseClient: () => ({ storage }),
}));

import { readPronunciation } from "@/features/learning/server/pronunciation";

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it.each([
  ["su", "su"],
  ["jv", "jv"],
  ["ban", "ban"],
  ["min", "id"],
])(
  "synthesizes and caches pronunciation for %s using language hint %s",
  async (language, languageCode) => {
    vi.stubEnv("ELEVENLABS_API_KEY", "test-api-key");
    vi.stubEnv("ELEVENLABS_VOICE_ID", "test-voice-id");
    storage.from.mockReturnValue(storage);
    storage.exists
      .mockResolvedValueOnce({ data: false })
      .mockResolvedValueOnce({ data: true });
    storage.upload.mockResolvedValue({ error: null });
    const responseAudio = new ArrayBuffer(5);
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(responseAudio, {
        status: 200,
        headers: { "Content-Type": "audio/mpeg" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const first = readPronunciation(language, "Frasa uji");
    expect(readPronunciation(language, "Frasa uji")).toBe(first);
    const audio = await first;
    expect(audio?.type).toBe("audio/mpeg");
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      "https://api.elevenlabs.io/v1/text-to-speech/test-voice-id?output_format=mp3_44100_128",
      expect.objectContaining({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "xi-api-key": "test-api-key",
        },
        body: JSON.stringify({
          text: "Frasa uji",
          model_id: "eleven_v4",
          language_code: languageCode,
        }),
      }),
    );
    expect(storage.from).toHaveBeenCalledWith("learning-media-private");
    const path = storage.upload.mock.calls[0][0];
    expect(path).toMatch(
      new RegExp(`^pronunciation/elevenlabs/${language}/[a-f0-9]{64}\\.mp3$`),
    );
    expect(storage.upload).toHaveBeenCalledExactlyOnceWith(path, audio, {
      contentType: "audio/mpeg",
      upsert: false,
    });

    storage.download.mockResolvedValue({ data: audio, error: null });
    expect(await readPronunciation(language, "Frasa uji")).toBe(audio);
    expect(storage.download).toHaveBeenCalledWith(path);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  },
);

it("leaves unsupported languages unavailable", () => {
  expect(readPronunciation("unknown", "Frasa uji")).toBeNull();
  expect(storage.from).not.toHaveBeenCalled();
});

it("requires server-only ElevenLabs credentials", () => {
  expect(() => readPronunciation("su", "Frasa uji")).toThrow(
    "ElevenLabs is not configured",
  );
});

it("rejects unsuccessful provider responses", async () => {
  vi.stubEnv("ELEVENLABS_API_KEY", "test-api-key");
  vi.stubEnv("ELEVENLABS_VOICE_ID", "test-voice-id");
  storage.from.mockReturnValue(storage);
  storage.exists.mockResolvedValue({ data: false });
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(null, { status: 429 })),
  );

  await expect(readPronunciation("su", "Frasa uji")).rejects.toThrow(
    "ElevenLabs speech request failed (429)",
  );
});
