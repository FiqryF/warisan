"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { BookOpen, Play, Sparkles, Volume2 } from "lucide-react";
import type { PublicLandingLanguageItem } from "../schemas";
import { playSelectSound, playSyllableCadence } from "../audio";
import { LanguageQuiz } from "./language-preview";
import {
  MascotCompanionBanner,
  NusantaraMascot,
  NUSANTARA_MASCOTS,
  resolveMascotId,
} from "./nusantara-mascot";

const AKSARA_BADGES: Record<string, string> = {
  sunda: "ᮞᮥᮔ᮪ᮓ",
  jawa: "ꦗꦮ",
  minang: "جاوي",
  bali: "ᬩᬮᬶ",
};

export function LandingLanguagePreview({
  heading,
  items,
  unavailable = false,
}: Readonly<{
  heading: ReactNode;
  items: readonly PublicLandingLanguageItem[];
  unavailable?: boolean;
}>) {
  const [selectedSlug, setSelectedSlug] = useState<string>(
    items[0]?.slug ?? "",
  );
  const [playing, setPlaying] = useState(false);
  const quizPanel = useRef<HTMLDivElement>(null);

  const lesson =
    items.find((item) => item.slug === selectedSlug) ?? items[0] ?? null;
  const word = lesson?.exercises[0] ?? null;

  function selectLanguage(slug: string) {
    setSelectedSlug(slug);
    setPlaying(false);
    playSelectSound();
  }

  function startQuiz() {
    setPlaying(true);
    playSelectSound();
    quizPanel.current?.focus({ preventScroll: true });
  }

  if (!lesson || !word) {
    return (
      <div className="grid gap-6">
        <div className="stitch-language-intro">{heading}</div>
        <div
          id="latihan-bahasa"
          className="rounded-2xl border-2 border-white/20 bg-white/10 p-6"
        >
          <p role="status" className="text-sm text-[#e4dfd4]">
            {unavailable
              ? "Pratinjau kosakata bahasa daerah sementara tidak tersedia."
              : "Belum ada pratinjau bahasa daerah yang dipublikasikan."}
          </p>
        </div>
      </div>
    );
  }

  const mascotId = resolveMascotId(lesson.slug);
  const mascotInfo = NUSANTARA_MASCOTS[mascotId];
  const aksaraScript = AKSARA_BADGES[lesson.slug] ?? "";

  return (
    <div className="grid gap-7">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="stitch-language-intro max-w-2xl">
          <p className="mb-2 font-mono text-xs font-semibold tracking-widest uppercase text-[#f5d08a]">
            Studio Bahasa &amp; Aksara WARISAN
          </p>
          {heading}
        </div>
        <div className="w-full max-w-md lg:shrink-0">
          <MascotCompanionBanner
            id={mascotId}
            mood={playing ? "cheer" : "happy"}
            dark
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/20 pb-5">
        <fieldset className="flex flex-wrap gap-2.5 border-0 p-0">
          <legend className="sr-only">Pilihan bahasa daerah</legend>
          {items.map((item) => {
            const active = lesson.slug === item.slug;
            const script = AKSARA_BADGES[item.slug];
            return (
              <button
                key={item.slug}
                type="button"
                aria-pressed={active}
                onClick={() => selectLanguage(item.slug)}
                className={
                  active
                    ? "ui-focus inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-b-4 border-[#b87c14] bg-[#f5b841] px-4 text-sm font-bold text-[#1c1b18] transition-transform active:translate-y-0.5"
                    : "ui-focus inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-white/25 bg-white/10 px-4 text-sm font-semibold text-[#faf8f3] transition-colors hover:border-[#f5b841]/70 hover:bg-white/15"
                }
              >
                <span>Bahasa {item.label}</span>
                {script && (
                  <span
                    aria-hidden="true"
                    className={
                      active
                        ? "rounded-full bg-[#1c1b18]/10 px-2 py-0.5 text-xs font-bold"
                        : "rounded-full bg-white/10 px-2 py-0.5 text-xs text-[#f5d08a]"
                    }
                  >
                    {script}
                  </span>
                )}
              </button>
            );
          })}
        </fieldset>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f5b841] px-3 py-1 font-mono text-xs font-bold text-[#1c1b18]">
            <Sparkles size={13} aria-hidden="true" />
            {items.length} Bahasa &amp; Aksara
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 font-mono text-xs font-semibold text-[#faf8f3]">
            <Volume2 size={13} aria-hidden="true" className="text-[#f5b841]" />
            Audio Pentatonis
          </span>
        </div>
      </div>

      <div
        id="latihan-bahasa"
        className="grid overflow-hidden rounded-2xl border-2 border-b-[5px] border-[#122b22] bg-white text-[#1c1b18] lg:grid-cols-2"
      >
        <div className="grid content-between gap-5 border-b-2 border-[#e4dfd4] bg-[#faf8f3] p-6 sm:p-7 lg:border-r-2 lg:border-b-0">
          <div className="grid gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="grid gap-1">
                <p className="font-mono text-xs font-bold tracking-wider uppercase text-[#9a3918]">
                  Bahasa {lesson.label} · {lesson.register}
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3
                    lang={lesson.lang}
                    className="font-[family-name:var(--landing-serif,Fraunces,Georgia,serif)] text-3xl font-bold text-[#1a3a2e] sm:text-4xl"
                  >
                    {word.word}
                  </h3>
                  <button
                    type="button"
                    onClick={() => playSyllableCadence(lesson.syllables)}
                    aria-label={`Dengarkan irama suku kata ${word.word}`}
                    className="ui-focus inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#e4dfd4] bg-white text-[#1a3a2e] transition-colors hover:border-[#2e7d52] hover:bg-[#eaf5ee]"
                  >
                    <Volume2 size={16} aria-hidden="true" />
                  </button>
                </div>
                <p
                  lang={lesson.lang}
                  className="font-mono text-xs font-semibold text-[#645e55]"
                >
                  /{lesson.syllables}/{" "}
                  {aksaraScript ? `· Aksara ${aksaraScript}` : ""}
                </p>
              </div>
              <NusantaraMascot
                id={mascotId}
                mood={playing ? "cheer" : "happy"}
                size="sm"
              />
            </div>

            <p className="rounded-xl bg-[#eaf5ee] px-4 py-2.5 text-sm font-bold text-[#1a3a2e]">
              Artinya: {word.options[word.correct]}
            </p>

            <div className="stitch-language-example grid gap-1 rounded-r-xl border-l-4 border-[#f5b841] bg-white px-4 py-3">
              <p className="stitch-mono text-[11px] font-bold tracking-wider uppercase text-[#9a3918]">
                Contoh percakapan
              </p>
              <p
                lang={lesson.lang}
                className="text-base font-bold text-[#1a3a2e]"
              >
                “{lesson.example}”
              </p>
              <p className="text-sm text-[#645e55]">{lesson.translation}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e4dfd4] pt-4">
            <span className="text-xs font-semibold text-[#645e55]">
              Dipandu {mascotInfo.name} ({mascotInfo.species})
            </span>
            <Link
              href="/daftar"
              className="ui-focus inline-flex min-h-11 items-center justify-center rounded-full border-2 border-b-4 border-[#122b22] bg-[#1a3a2e] px-5 text-sm font-bold text-[#faf8f3] transition-transform hover:bg-[#234d3d] active:translate-y-0.5"
            >
              Mulai Belajar Bahasa
            </Link>
          </div>
        </div>

        <div
          ref={quizPanel}
          tabIndex={-1}
          aria-label="Coba kuis kosakata singkat"
          className="grid content-center bg-white p-6 sm:p-7"
        >
          {playing ? (
            <LanguageQuiz key={lesson.slug} item={lesson}>
              <strong className="text-[#1a3a2e]">Bahasa {lesson.label}</strong>
            </LanguageQuiz>
          ) : (
            <div className="grid content-start gap-3.5">
              <p className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider uppercase text-[#9a3918]">
                <BookOpen size={15} aria-hidden="true" />
                Coba Kuis Interaktif
              </p>
              <h4 className="font-[family-name:var(--landing-serif,Fraunces,Georgia,serif)] text-3xl text-[#1c1b18]">
                Apa artinya?
              </h4>
              <p className="text-sm leading-6 text-[#645e55]">
                Rasakan pengalaman belajar Bahasa {lesson.label} dalam{" "}
                {lesson.exercises.length} soal singkat bersama {mascotInfo.name}{" "}
                sebelum membuka 48 pelajaran lengkap &amp; latihan Aksara
                Nusantara.
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={startQuiz}
                  className="ui-focus inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 border-b-4 border-[#b87c14] bg-[#f5b841] px-6 text-sm font-bold text-[#1c1b18] transition-transform hover:bg-[#f8c660] active:translate-y-0.5"
                >
                  <Play size={16} aria-hidden="true" />
                  Uji Pemahaman
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
