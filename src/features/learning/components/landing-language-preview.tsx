"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Volume2 } from "lucide-react";
import type { PublicLandingLanguageItem } from "../schemas";
import { playSelectSound, playSyllableCadence } from "../audio";

function formatLanguageList(labels: readonly string[]): string {
  if (labels.length === 0) return "Bahasa Daerah Nusantara";
  if (labels.length === 1) return `Bahasa ${labels[0]}`;
  if (labels.length === 2) return `Bahasa ${labels[0]} dan ${labels[1]}`;
  const head = labels.slice(0, -1).join(", ");
  return `Bahasa ${head}, dan ${labels.at(-1)}`;
}

function shortRegion(region: string): string {
  const first = region.split(/[,&]/u)[0]?.trim();
  return first || region;
}

export function LandingLanguagePreview({
  items,
  unavailable = false,
}: Readonly<{
  items: readonly PublicLandingLanguageItem[];
  unavailable?: boolean;
}>) {
  const [selectedSlug, setSelectedSlug] = useState<string>(
    items[0]?.slug ?? "",
  );
  const [playingAudio, setPlayingAudio] = useState(false);
  const audioTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (audioTimerRef.current !== null) {
        window.clearTimeout(audioTimerRef.current);
      }
    };
  }, []);

  const lesson =
    items.find((item) => item.slug === selectedSlug) ?? items[0] ?? null;
  const word = lesson?.exercises[0] ?? null;

  function selectLanguage(slug: string) {
    setSelectedSlug(slug);
    setPlayingAudio(false);
    if (audioTimerRef.current !== null) {
      window.clearTimeout(audioTimerRef.current);
      audioTimerRef.current = null;
    }
    playSelectSound();
  }

  function handlePlayAudio(syllables: string) {
    playSyllableCadence(syllables);
    setPlayingAudio(true);
    if (audioTimerRef.current !== null) {
      window.clearTimeout(audioTimerRef.current);
    }
    audioTimerRef.current = window.setTimeout(() => {
      setPlayingAudio(false);
      audioTimerRef.current = null;
    }, 900);
  }

  const languageSummary = formatLanguageList(items.map((item) => item.label));
  const moduleCount = items[0]?.lessonCount ?? 12;

  return (
    <div className="landing-lang">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:gap-14">
        <div className="min-w-0">
          <p className="landing-lang-eyebrow text-[11px] font-semibold uppercase tracking-[0.14em] text-[#e6c47a]">
            Pembelajaran Bahasa Daerah
          </p>
          <h2 className="stitch-heading landing-lang-heading mt-3.5">
            Kenali budaya lewat bahasa daerah, mulai dari{" "}
            <em>sapaan hangat.</em>
          </h2>
          <p className="mt-4 max-w-[44ch] text-[15px] leading-[1.65] text-[#c2d1c8]">
            Pelajari {languageSummary} secara bertahap lewat sapaan harian,
            audio pelafalan, dan latihan interaktif.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link
              href="/daftar"
              className="ui-focus inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#eeb843] px-7 text-[14px] font-bold text-[#14261c] transition-colors duration-150 hover:bg-[#f4c65d]"
            >
              Mulai Belajar Gratis
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            {items.length > 0 && (
              <span className="text-[13px] tabular-nums text-[#9eb5a8]">
                {items.length} bahasa · {moduleCount} modul
              </span>
            )}
          </div>
        </div>

        <div
          id="latihan-bahasa"
          className="rounded-[16px] border border-[#e5dec9] bg-[#faf6ec] p-6 text-[#14261c] shadow-[0_24px_56px_-24px_rgba(0,0,0,0.42)] sm:p-7"
        >
          {!lesson || !word ? (
            <p
              role="status"
              className="py-8 text-center text-sm text-[#5e5a52]"
            >
              {unavailable
                ? "Contoh sapaan belum bisa dimuat. Coba lagi dalam beberapa saat."
                : "Belum ada contoh sapaan yang bisa dicoba."}
            </p>
          ) : (
            <>
              <div className="flex items-center justify-between gap-4 border-b border-[#e5dec9]">
                <div
                  className="flex items-center gap-4 sm:gap-5"
                  role="group"
                  aria-label="Pilihan bahasa daerah"
                >
                  {items.map((item) => {
                    const active = lesson.slug === item.slug;
                    return (
                      <button
                        key={item.slug}
                        type="button"
                        aria-pressed={active}
                        onClick={() => selectLanguage(item.slug)}
                        className={
                          active
                            ? "ui-focus -mb-px cursor-pointer border-b-2 border-[#142d22] pb-3 text-[13.5px] font-semibold text-[#14261c] transition-colors"
                            : "ui-focus -mb-px cursor-pointer border-b-2 border-transparent pb-3 text-[13.5px] font-medium text-[#5e5950] transition-colors hover:text-[#14261c]"
                        }
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
                <span className="hidden pb-3 text-[12px] text-[#5e5950] sm:inline">
                  {shortRegion(lesson.region)}
                </span>
              </div>

              <div className="pt-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8c3a1e]">
                      Ragam {lesson.register}
                    </p>
                    <h3 lang={lesson.lang} className="landing-lang-word mt-1">
                      {word.word}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePlayAudio(lesson.syllables)}
                    aria-label={`Dengarkan pengucapan ${word.word}`}
                    className={
                      playingAudio
                        ? "ui-focus inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#142d22] bg-[#142d22] text-[#faf8f3] transition-colors"
                        : "ui-focus inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#dcd4c3] bg-[#ffffff] text-[#14261c] transition-colors hover:border-[#142d22] hover:bg-[#142d22] hover:text-[#faf8f3]"
                    }
                  >
                    <Volume2 size={17} aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-semibold text-[#1a3a2e]">
                    {word.options[word.correct]}
                  </span>
                  <span aria-hidden="true" className="text-[#b8b0a0]">
                    ·
                  </span>
                  <span
                    lang={lesson.lang}
                    className="text-[13px] text-[#5e5950]"
                  >
                    /{lesson.syllables}/
                  </span>
                </p>
              </div>

              <div className="mt-5 rounded-[10px] bg-[#f0eadc] px-4 py-3.5">
                <p
                  lang={lesson.lang}
                  className="text-[14px] font-semibold leading-snug text-[#14261c]"
                >
                  “{lesson.example}”
                </p>
                <p className="mt-0.5 text-[12.5px] text-[#5e5950]">
                  {lesson.translation}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3">
                <span className="text-[12px] tabular-nums text-[#5e5950]">
                  {lesson.lessonCount} modul interaktif
                </span>
                <Link
                  href="/daftar"
                  className="ui-focus inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#14261c] underline-offset-4 hover:underline"
                >
                  Buka kelas
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </>
          )}
        </div>
      </div>

      {items.length > 0 && (
        <div className="mt-12 sm:mt-14">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#eeb843]">
                Jelajahi Bahasa
              </p>
              <p className="landing-lang-subheading">
                Pilih jalur belajar sesuai daerahmu
              </p>
            </div>
            <p className="text-[12.5px] font-medium tabular-nums text-[#c4d2c9]">
              {moduleCount} modul per bahasa
            </p>
          </div>

          <div
            className={
              items.length <= 3
                ? "mt-5 grid grid-cols-1 gap-4 md:grid-cols-3"
                : "mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
            }
          >
            {items.map((item) => (
              <article
                key={item.slug}
                className="flex flex-col rounded-[14px] border border-white/10 bg-[#172e23] p-5 transition-colors hover:border-white/20 hover:bg-[#1d382b] sm:p-6"
              >
                <div className="min-h-[60px]">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#b4c6bc]">
                      {item.region}
                    </span>
                    <span className="shrink-0 text-[12px] font-semibold tabular-nums text-[#eeb843]">
                      {item.lessonCount} modul
                    </span>
                  </div>
                  <h3 className="landing-lang-card-title mt-2">
                    Bahasa {item.label}
                  </h3>
                </div>
                <p className="mt-2.5 line-clamp-3 text-[13px] leading-[1.6] text-[#c4d2c9]">
                  {item.description}
                </p>
                <div className="mt-auto pt-5">
                  <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                    <span className="truncate text-[12px] text-[#b4c6bc]">
                      Contoh: {item.exercises[0]?.word}
                    </span>
                    <Link
                      href="/daftar"
                      className="ui-focus inline-flex shrink-0 items-center gap-1.5 text-[12.5px] font-bold text-[#eeb843] underline-offset-4 hover:underline"
                    >
                      Lihat materi
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
