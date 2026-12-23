"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight, BookOpen, Play } from "lucide-react";
import { LanguageQuiz } from "@/features/learning/components/language-preview";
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

  function startQuiz() {
    setPlaying(true);
    quizPanel.current?.focus({ preventScroll: true });
  }

  return (
    <div className="home-practice hidden lg:block">
      <header className="mb-7 grid gap-3">
        <p className="text-xs font-semibold tracking-widest uppercase text-[#eed1bf]">
          Studio Bahasa WARISAN
        </p>
        <p className="home-title">
          Dari sapaan ke <em>percakapan</em>
        </p>
        <p className="max-w-lg text-sm leading-6 text-[#e8e0ed]">
          Pilih bahasa, lanjutkan pelajaran, atau coba latihan kosakata singkat.
        </p>
      </header>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-white/30 pb-3">
        <div className="flex flex-wrap gap-2" aria-label="Pilihan bahasa">
          {options.map(({ item, course }) => (
            <button
              key={item.slug}
              type="button"
              className="practice-tab ui-focus"
              aria-pressed={active.item.slug === item.slug}
              onClick={() => {
                setSelected(item.slug);
                setPlaying(false);
              }}
            >
              Bahasa {item.label} <span>{course.progress}%</span>
            </button>
          ))}
        </div>
        <p className="text-xs font-semibold text-[#e8e0ed]">
          {xp} XP · {streak} hari beruntun
        </p>
      </div>

      <div className="studio-home-spread grid grid-cols-2">
        <div className="studio-home-index">
          <p className="text-xs font-semibold tracking-wider uppercase text-[#8c3b2a]">
            {course.region}
          </p>
          <h3>Bahasa {item.label}</h3>
          <div className="mt-5 flex justify-between gap-3 text-sm tabular-nums">
            <span>
              {course.completed} dari {course.total} pelajaran selesai
            </span>
            <strong>{course.progress}%</strong>
          </div>
          <progress
            className="practice-meter mt-2"
            max={100}
            value={course.progress}
            aria-label="Kemajuan pelajaran"
          />
          <div className="mt-6 grid gap-2 border-t border-[#b8aabc] pt-4">
            <p className="text-xs font-semibold tracking-wider uppercase">
              Jalur belajar
            </p>
            <Link
              className="ui-focus flex min-h-11 items-center justify-between gap-3 font-semibold hover:underline"
              href={course.href}
            >
              {course.nextLesson ?? "Buka Kursus"}{" "}
              <ArrowRight size={18} aria-hidden="true" />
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
              <strong className="text-[#302849]">Bahasa {item.label}</strong>
            </LanguageQuiz>
          ) : (
            <div className="grid content-start gap-3">
              <p className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#8c3b2a]">
                <BookOpen size={15} aria-hidden="true" /> Latihan kosakata
              </p>
              <h4 className="font-[family-name:var(--user-serif)] text-3xl">
                Apa artinya?
              </h4>
              <p className="text-sm leading-6 text-[#574d60]">
                Tebak arti kosakata Bahasa {item.label} dalam{" "}
                {item.exercises.length} soal.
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
      <div className="home-courses mt-6 grid grid-cols-3 gap-4">
        {options.map(({ item, course }) => (
          <article key={item.slug}>
            <Link
              href={course.href}
              className="ui-focus flex items-center justify-between gap-2 font-semibold hover:underline"
            >
              Bahasa {item.label} <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <p className="stitch-mono">
              {course.completed}/{course.total} pelajaran · {course.progress}%
            </p>
            <progress
              className="practice-meter"
              max={100}
              value={course.progress}
              aria-label={"Progres Bahasa " + item.label}
            />
          </article>
        ))}
      </div>
    </div>
  );
}
