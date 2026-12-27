"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { BookOpen, Flame, Play, Sparkles } from "lucide-react";
import { LanguageQuiz } from "@/features/learning/components/language-preview";
import {
  MascotCompanionBanner,
  NusantaraMascot,
  NUSANTARA_MASCOTS,
  resolveMascotId,
} from "@/features/learning/components/nusantara-mascot";
import type { PublicLandingLanguageItem } from "@/features/learning/schemas";

type Course = {
  slug: string;
  region: string;
  nextLesson: string | null;
  progress: number;
  completed: number;
  total: number;
  href: string;
};

const featuredLanguages = ["sunda", "jawa", "minang"];

export function HomePractice({
  items,
  courses,
  streak,
  xp,
}: Readonly<{
  items: readonly PublicLandingLanguageItem[];
  courses: readonly Course[];
  streak: number;
  xp: number;
}>) {
  const options = featuredLanguages.flatMap((slug) => {
    const item = items.find((entry) => entry.slug === slug);
    const course = courses.find((entry) => entry.slug === slug);
    return item && course ? [{ item, course }] : [];
  });
  const [selected, setSelected] = useState<string>();
  const [playing, setPlaying] = useState(false);
  const quizPanel = useRef<HTMLDivElement>(null);
  const active =
    options.find(({ item }) => item.slug === selected) ?? options[0];
  if (!active) return null;
  const { item, course } = active;
  const activeMascotId = resolveMascotId(item.slug);
  const activeMascot = NUSANTARA_MASCOTS[activeMascotId];

  function startQuiz() {
    setPlaying(true);
    quizPanel.current?.focus({ preventScroll: true });
  }

  return (
    <div className="home-practice">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4 lg:mb-7 lg:gap-6">
        <div className="grid gap-2">
          <p className="hidden font-mono text-xs font-semibold tracking-widest uppercase text-[#f5d08a] lg:block">
            Studio Bahasa WARISAN
          </p>
          <p className="home-title">
            Dari sapaan ke <em>percakapan</em>
          </p>
          <p className="max-w-lg text-sm leading-6 text-[#e4dfd4]">
            Pilih bahasa, lanjutkan pelajaran bersama teman Nusantara, atau coba
            latihan kosakata singkat.
          </p>
        </div>

        <MascotCompanionBanner
          id={activeMascotId}
          mood={playing ? "cheer" : "happy"}
          dark
          className="w-full lg:w-auto"
        />
      </header>

      <div className="mb-5 flex flex-col items-stretch gap-3 border-b border-white/20 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="flex flex-nowrap gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-wrap lg:gap-2.5 lg:overflow-visible lg:pb-0"
          aria-label="Pilihan bahasa"
        >
          {options.map(({ item: optItem, course: optCourse }) => (
            <button
              key={optItem.slug}
              type="button"
              className="practice-tab ui-focus shrink-0 whitespace-nowrap"
              aria-pressed={active.item.slug === optItem.slug}
              onClick={() => {
                setSelected(optItem.slug);
                setPlaying(false);
              }}
            >
              Bahasa {optItem.label} <span>{optCourse.progress}%</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f5b841] px-3 py-1 font-mono text-xs font-bold tabular-nums text-[#1c1b18]">
            <Sparkles size={13} aria-hidden="true" />
            {xp} XP
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 font-mono text-xs font-semibold tabular-nums text-[#faf8f3]">
            <Flame size={13} aria-hidden="true" className="text-[#f5b841]" />
            {streak} hari beruntun
          </span>
        </div>
      </div>

      <div className="studio-home-spread grid grid-cols-1 lg:grid-cols-2">
        <div className="studio-home-index">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-semibold tracking-wider uppercase text-[#9a3918]">
                {course.region}
              </p>
              <h3>Bahasa {item.label}</h3>
            </div>
            <NusantaraMascot
              id={activeMascotId}
              mood={course.progress > 0 ? "cheer" : "happy"}
              size="md"
              showName
            />
          </div>

          <div className="mt-5 flex justify-between gap-3 text-sm tabular-nums text-[var(--ink-primary)]">
            <span>
              {course.completed} dari {course.total} pelajaran selesai
            </span>
            <strong className="font-mono text-[#2e7d52]">
              {course.progress}%
            </strong>
          </div>
          <progress
            className="practice-meter mt-2"
            max={100}
            value={course.progress}
            aria-label="Kemajuan pelajaran"
          />
          <div className="mt-6 grid gap-2 border-t border-[var(--border-hairline)] pt-4">
            <p className="font-mono text-xs font-semibold tracking-wider uppercase text-[var(--ink-secondary)]">
              Jalur belajar berikutnya
            </p>
            <Link
              className="ui-focus inline-flex min-h-11 w-fit items-center rounded-full border border-[var(--border-hairline)] bg-white px-4 text-sm font-semibold text-[#1a3a2e] transition-colors hover:border-[#1a3a2e] hover:bg-[#f2efe7]"
              href={course.href}
            >
              {course.nextLesson ?? "Buka Kursus"}
            </Link>
          </div>
        </div>

        <div
          className="practice-quiz"
          ref={quizPanel}
          tabIndex={-1}
          aria-label="Latihan kosakata singkat"
        >
          {playing ? (
            <LanguageQuiz key={item.slug} item={item}>
              <strong className="text-[#1a3a2e]">Bahasa {item.label}</strong>
            </LanguageQuiz>
          ) : (
            <div className="grid content-start gap-3">
              <p className="flex items-center gap-2 font-mono text-xs font-semibold tracking-wider uppercase text-[#9a3918]">
                <BookOpen size={15} aria-hidden="true" /> Latihan kosakata cepat
              </p>
              <h4 className="font-[family-name:var(--user-serif)] text-3xl text-[#1c1b18]">
                Apa artinya?
              </h4>
              <p className="text-sm leading-6 text-[#645e55]">
                Tebak arti kosakata Bahasa {item.label} dalam{" "}
                {item.exercises.length} soal seru bersama {activeMascot.name}!
              </p>
              <button
                className="practice-start ui-focus mt-2 justify-self-start"
                type="button"
                onClick={startQuiz}
              >
                <Play size={16} aria-hidden="true" /> Mulai Kuis
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="home-courses mt-5 gap-3 sm:mt-6 sm:grid sm:grid-cols-3 sm:gap-4">
        {options.map(({ item: cItem, course: cCourse }) => {
          const mId = resolveMascotId(cItem.slug);
          return (
            <article key={cItem.slug} className="grid gap-3">
              <div className="flex items-center gap-3">
                <NusantaraMascot id={mId} size="sm" />
                <div className="min-w-0">
                  <Link
                    href={cCourse.href}
                    className="ui-focus block font-semibold text-[#faf8f3] hover:underline"
                  >
                    Bahasa {cItem.label}
                  </Link>
                  <p className="stitch-mono text-xs text-[#e4dfd4]">
                    {cCourse.completed}/{cCourse.total} pelajaran ·{" "}
                    {cCourse.progress}%
                  </p>
                </div>
              </div>
              <progress
                className="practice-meter"
                max={100}
                value={cCourse.progress}
                aria-label={"Progres Bahasa " + cItem.label}
              />
            </article>
          );
        })}
      </div>
    </div>
  );
}
