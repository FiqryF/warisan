"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Square, Volume2 } from "lucide-react";

export function PronunciationButton({
  lessonId,
  index,
  term,
  className,
  preview = false,
}: Readonly<{
  lessonId: string;
  index: number;
  term: string;
  className: string;
  preview?: boolean;
}>) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const loadingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "playing" | "error">(
    "idle",
  );
  const src = `/api/v1/lessons/${lessonId}/pronunciation?index=${index}${preview ? "&preview=1" : ""}`;

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (loadingTimeoutRef.current) clearTimeout(loadingTimeoutRef.current);
      audio?.pause();
    };
  }, []);

  function clearLoadingTimeout() {
    if (loadingTimeoutRef.current) clearTimeout(loadingTimeoutRef.current);
    loadingTimeoutRef.current = null;
  }

  function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (state === "playing" || state === "loading") {
      clearLoadingTimeout();
      audio.pause();
      audio.currentTime = 0;
      setState("idle");
      return;
    }

    if (state === "error") audio.load();
    setState("loading");
    // The first request can synthesize the clip (server timeout: 45 seconds).
    // Keep the UI from spinning forever if the request or media stream stalls.
    loadingTimeoutRef.current = setTimeout(() => {
      loadingTimeoutRef.current = null;
      audio.pause();
      setState("error");
    }, 55_000);
    void audio.play().catch((error: unknown) => {
      clearLoadingTimeout();
      if (!(error instanceof DOMException && error.name === "AbortError"))
        setState("error");
    });
  }

  return (
    <div className="grid justify-items-end gap-1">
      <audio
        ref={audioRef}
        src={src}
        preload="none"
        onPlaying={() => {
          clearLoadingTimeout();
          setState("playing");
        }}
        onEnded={() => {
          clearLoadingTimeout();
          setState("idle");
        }}
        onError={() => {
          clearLoadingTimeout();
          setState("error");
        }}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={`${state === "playing" || state === "loading" ? "Hentikan" : "Dengarkan"} pengucapan ${term}`}
        className={className}
      >
        {state === "loading" ? (
          <LoaderCircle
            size={16}
            className="motion-safe:animate-spin"
            aria-hidden="true"
          />
        ) : state === "playing" ? (
          <Square size={14} aria-hidden="true" />
        ) : (
          <Volume2 size={17} aria-hidden="true" />
        )}
      </button>
      {state === "error" && (
        <span
          role="status"
          className="max-w-32 text-right text-xs text-[#645e55]"
        >
          Audio gagal dimuat. Coba lagi.
        </span>
      )}
    </div>
  );
}
