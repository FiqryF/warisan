"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookMarked,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  History,
  MessageCircle,
  Play,
  Sparkles,
  Volume2,
} from "lucide-react";
import { Badge, Card } from "@/components/ui/surfaces";
import type { LanguageMeta, LessonContent } from "../schemas";
import type { LessonLockState } from "../engine";
import { ExerciseSession } from "./exercise-session";
import { MascotCompanionBanner, resolveMascotId } from "./nusantara-mascot";
import { playSyllableCadence } from "../audio";

export function LessonWorkspace({
  course,
  lesson,
  quiz,
  recentAttempts,
  nextLesson,
}: Readonly<{
  course: {
    id: string;
    slug: string;
    title: string;
    language: LanguageMeta;
  };
  lesson: {
    id: string;
    title: string;
    sort_order: number;
    content: LessonContent;
    state: LessonLockState;
    completed_at: string | null;
  };
  quiz: {
    id: string;
    version: number;
    passing_score: number;
  } | null;
  recentAttempts: Array<{
    id: string;
    quiz_version: number;
    score: number;
    passed: boolean;
    completed_at: string;
  }>;
  nextLesson: {
    id: string;
    title: string;
    unlocked: boolean;
  } | null;
}>) {
  const [mode, setMode] = useState<"study" | "exercise">("study");
  const [starting, setStarting] = useState(false);

  async function handleStartExercises() {
    if (!quiz) return;
    setStarting(true);
    try {
      if (lesson.state === "available") {
        await fetch(`/api/v1/lessons/${lesson.id}/progress`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "in_progress" }),
        });
      }
    } catch {
      // Starting the exercise session still proceeds; completion persists on submit.
    } finally {
      setStarting(false);
      setMode("exercise");
    }
  }

  return (
    <div className="grid gap-6">
      <nav aria-label="Breadcrumb pelajaran" className="text-sm">
        <ol className="flex flex-wrap items-center gap-2 text-muted-foreground">
          <li>
            <Link
              href="/belajar-bahasa"
              className="ui-focus font-semibold text-primary hover:underline"
            >
              Pembelajaran Bahasa Daerah
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href={`/belajar-bahasa/${course.slug}`}
              className="ui-focus font-semibold text-primary hover:underline"
            >
              {course.title}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-semibold text-foreground">
            Pelajaran {lesson.sort_order}
          </li>
        </ol>
      </nav>

      <header className="studio-cover grid gap-4 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="rounded-full bg-white/15 text-[#f5d08a] border border-white/20">
              Unit {lesson.content.unit.number} · {lesson.content.unit.title}
            </Badge>
            <span className="stitch-mono rounded-full bg-[#f5b841] px-3 py-1 text-xs font-extrabold text-[#1c1b18]">
              Hadiah +{lesson.content.xp_reward} XP
            </span>
            <span className="stitch-mono text-xs text-[#e4dfd4]">
              Pelajaran {lesson.sort_order} · ±
              {lesson.content.estimated_minutes} menit
            </span>
          </div>
          {lesson.state === "completed" && (
            <Badge className="rounded-full bg-[#2e7d52] text-white">
              <CheckCircle2 size={14} aria-hidden="true" className="mr-1" />
              Selesai
            </Badge>
          )}
        </div>
        <h1 className="stitch-display text-white">{lesson.title}</h1>
        <p className="max-w-3xl text-sm leading-6 text-[#f4e9de]">
          {lesson.content.objective}
        </p>
        <p className="text-xs text-[#f5d08a]">
          <strong>Varian &amp; tingkat tutur:</strong> {course.language.variant}{" "}
          · {course.language.register}
        </p>
        <MascotCompanionBanner
          id={resolveMascotId(course.slug)}
          dark
          mood={
            lesson.state === "completed"
              ? "celebrate"
              : mode === "exercise"
                ? "cheer"
                : "happy"
          }
          message={
            mode === "exercise"
              ? "Fokus dan baca tiap ungkapan dengan teliti. Kamu pasti bisa menjawab dengan tepat!"
              : lesson.state === "completed"
                ? "Pelajaran ini sudah tuntas! Kamu tetap bisa mengulang kosakata dan latihan kapan saja."
                : `Pelajari ${lesson.content.vocabulary.length} kosakata di bawah, lalu mulai latihan interaktif untuk meraih +${lesson.content.xp_reward} XP!`
          }
        />
      </header>

      {mode === "exercise" && quiz ? (
        <ExerciseSession
          quizId={quiz.id}
          courseSlug={course.slug}
          onBackToContent={() => setMode("study")}
        />
      ) : (
        <div className="grid gap-6">
          <Card className="grid gap-3 rounded-2xl border-2 border-[#f5b841]/60 bg-[#fffaf0] p-5">
            <div className="flex items-start gap-3">
              <div
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f5b841] text-[#1c1b18]"
                aria-hidden="true"
              >
                <Sparkles size={19} />
              </div>
              <div className="grid gap-1">
                <h2 className="font-display text-base font-extrabold text-primary">
                  Catatan Budaya &amp; Etiket Bahasa
                </h2>
                <p className="text-sm leading-6 text-foreground">
                  {lesson.content.cultural_note}
                </p>
              </div>
            </div>
            <p className="flex items-center gap-2 border-t border-[#e4dfd4] pt-3 text-xs text-muted-foreground">
              <Volume2
                size={15}
                aria-hidden="true"
                className="shrink-0 text-[#2e7d52]"
              />
              Audio efek latihan &amp; ketukan suku kata menggunakan sintesis
              pentatonis Nusantara open-source (Web Audio API, tanpa Google
              TTS). Audio pelafalan penutur asli belum tersedia.
            </p>
          </Card>

          <section aria-labelledby="kosakata-heading" className="grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="kosakata-heading"
                className="flex items-center gap-2 font-display text-xl font-extrabold text-primary"
              >
                <BookOpen
                  size={20}
                  aria-hidden="true"
                  className="text-[#2e7d52]"
                />
                Kosakata &amp; Ungkapan ({lesson.content.vocabulary.length})
              </h2>
              {quiz && (
                <button
                  type="button"
                  disabled={starting}
                  onClick={() => void handleStartExercises()}
                  className="ui-focus studio-tactile-btn-honey"
                >
                  <Play size={16} aria-hidden="true" />
                  {starting ? "Menyiapkan..." : "Mulai Latihan"}
                </button>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {lesson.content.vocabulary.map((item, idx) => (
                <Card
                  key={item.term}
                  className="studio-vocabulary-entry grid gap-3 rounded-2xl border-2 border-b-4 border-[#e4dfd4] bg-white p-5 transition-colors hover:border-[#2e7d52]/50"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <span className="stitch-mono grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#eaf5ee] text-xs font-extrabold text-[#1a3a2e]">
                        {idx + 1}
                      </span>
                      <div>
                        <h3
                          lang={course.language.code}
                          className="font-display text-xl font-extrabold text-primary"
                        >
                          {item.term}
                        </h3>
                        <p
                          lang={course.language.code}
                          className="stitch-mono text-xs text-[#9a3918]"
                        >
                          /{item.syllables}/
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => playSyllableCadence(item.syllables)}
                        aria-label={`Dengarkan irama suku kata ${item.term}`}
                        className="ui-focus inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e4dfd4] bg-[#faf8f3] text-[#1a3a2e] transition-colors hover:border-[#2e7d52] hover:bg-[#eaf5ee]"
                      >
                        <Volume2 size={14} aria-hidden="true" />
                      </button>
                      <Badge className="rounded-full bg-[#fef3dc] text-[#8c3a1e]">
                        {item.register}
                      </Badge>
                    </div>
                  </div>
                  <p className="rounded-xl bg-[#f3faf6] px-3.5 py-2 text-sm font-bold text-[#1a3a2e]">
                    Arti: {item.meaning}
                  </p>
                  <p className="text-sm leading-6 text-muted-foreground">
                    {item.usage}
                  </p>
                  <div className="studio-example rounded-r-xl bg-[#fffaf0] p-3 text-sm">
                    <p
                      lang={course.language.code}
                      className="font-bold text-primary"
                    >
                      “{item.example}”
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {item.example_translation}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          {lesson.content.dialogues.length > 0 && (
            <section aria-labelledby="dialog-heading" className="grid gap-3">
              <h2
                id="dialog-heading"
                className="flex items-center gap-2 font-display text-xl font-extrabold text-primary"
              >
                <MessageCircle
                  size={20}
                  aria-hidden="true"
                  className="text-[#9a3918]"
                />
                Contoh Percakapan Singkat
              </h2>
              <Card className="grid gap-3 rounded-2xl border-2 border-[#e4dfd4] bg-[#faf8f3] p-5">
                {lesson.content.dialogues.map((line, index) => {
                  const isAlternate = index % 2 === 1;
                  return (
                    <div
                      key={`${line.speaker}-${index}`}
                      className={
                        isAlternate
                          ? "ml-auto max-w-xl rounded-2xl rounded-br-sm border-2 border-[#2e7d52]/30 bg-[#eaf5ee] px-4 py-3"
                          : "mr-auto max-w-xl rounded-2xl rounded-bl-sm border-2 border-[#e4dfd4] bg-white px-4 py-3"
                      }
                    >
                      <p className="stitch-mono text-xs font-bold text-[#9a3918]">
                        {line.speaker}
                      </p>
                      <p
                        lang={course.language.code}
                        className="mt-1 text-base font-bold text-primary"
                      >
                        “{line.text}”
                      </p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {line.translation}
                      </p>
                    </div>
                  );
                })}
              </Card>
            </section>
          )}

          <Card className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-b-4 border-[#122b22] bg-[#1a3a2e] p-6 text-[#faf8f3]">
            <div className="grid gap-1">
              <p className="stitch-mono text-xs font-bold uppercase text-[#f5d08a]">
                Tantangan Interaktif · +{lesson.content.xp_reward} XP
              </p>
              <h2 className="font-display text-xl font-extrabold text-white">
                Siap menguji pemahamanmu?
              </h2>
              <p className="max-w-xl text-sm text-[#e4dfd4]">
                Selesaikan seluruh soal latihan interaktif (batas lulus{" "}
                {quiz?.passing_score ?? 60}%) untuk menuntaskan pelajaran ini
                dan membuka pelajaran berikutnya.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {quiz && (
                <button
                  type="button"
                  disabled={starting}
                  onClick={() => void handleStartExercises()}
                  className="ui-focus studio-tactile-btn-honey"
                >
                  <Play size={16} aria-hidden="true" />
                  {starting ? "Menyiapkan..." : "Mulai Latihan Interaktif"}
                </button>
              )}
              {nextLesson?.unlocked && (
                <Link
                  href={`/belajar-bahasa/${course.slug}/pelajaran/${nextLesson.id}`}
                  className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-white/30 bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/20"
                >
                  Pelajaran berikutnya
                </Link>
              )}
            </div>
          </Card>

          {recentAttempts.length > 0 && (
            <details className="group rounded-2xl border-2 border-b-4 border-[#e4dfd4] bg-white p-5">
              <summary className="ui-focus flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl text-left">
                <span className="flex items-center gap-3">
                  <span
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eaf5ee] text-[#2e7d52]"
                    aria-hidden="true"
                  >
                    <History size={19} />
                  </span>
                  <span className="grid gap-0.5">
                    <span className="font-display text-base font-extrabold text-primary">
                      Riwayat Latihan Pelajaran Ini
                    </span>
                    <span className="stitch-mono text-xs text-muted-foreground">
                      {recentAttempts.length} percobaan tersimpan
                    </span>
                  </span>
                </span>
                <ChevronDown
                  size={18}
                  aria-hidden="true"
                  className="shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-180"
                />
              </summary>

              <ul className="mt-4 grid gap-2.5 border-t border-[#e4dfd4] pt-4 text-sm">
                {recentAttempts.map((attempt) => {
                  const roundedScore = Math.round(attempt.score);
                  const isPerfect = attempt.passed && roundedScore === 100;
                  return (
                    <li
                      key={attempt.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#e4dfd4] bg-[#faf8f3] px-4 py-3"
                    >
                      <span className="flex items-center gap-2.5">
                        <Badge
                          className={
                            isPerfect
                              ? "rounded-full bg-[#f5b841] px-3 py-1 text-xs font-extrabold text-[#1c1b18]"
                              : attempt.passed
                                ? "rounded-full bg-[#1a3a2e] px-3 py-1 text-xs font-extrabold text-[#faf8f3]"
                                : "rounded-full bg-[#fdebe4] px-3 py-1 text-xs font-extrabold text-[#9a3918]"
                          }
                        >
                          Skor {roundedScore}% ·{" "}
                          {attempt.passed ? "Lulus" : "Belum lulus"}
                        </Badge>
                      </span>
                      <span className="stitch-mono flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock size={13} aria-hidden="true" />
                        {new Intl.DateTimeFormat("id-ID", {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: "Asia/Jakarta",
                        }).format(new Date(attempt.completed_at))}{" "}
                        WIB
                      </span>
                    </li>
                  );
                })}
              </ul>
            </details>
          )}

          <details className="group rounded-2xl border-2 border-b-4 border-[#e4dfd4] bg-[#fffdf7] p-5">
            <summary className="ui-focus flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl text-left">
              <span className="flex items-center gap-3">
                <span
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#fef3dc] text-[#8c3a1e]"
                  aria-hidden="true"
                >
                  <BookMarked size={19} />
                </span>
                <span className="grid gap-0.5">
                  <span className="font-display text-base font-extrabold text-primary">
                    Sumber Rujukan &amp; Status Peninjauan Materi
                  </span>
                  <span className="stitch-mono text-xs text-muted-foreground">
                    {lesson.content.sources.length} referensi publik
                    terverifikasi
                  </span>
                </span>
              </span>
              <ChevronDown
                size={18}
                aria-hidden="true"
                className="shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-180"
              />
            </summary>

            <div className="mt-4 grid gap-3 border-t border-[#e4dfd4] pt-4 text-sm">
              <p className="rounded-xl bg-[#f2efe7] px-4 py-2.5 text-xs leading-5 text-muted-foreground">
                Materi disusun sebagai pratinjau edukasi berdasarkan rujukan
                publik berikut dan belum melalui sertifikasi penutur asli secara
                formal.
              </p>
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {lesson.content.sources.map((source) => (
                  <li
                    key={source.url}
                    className="grid gap-1 rounded-xl border-2 border-[#e4dfd4] bg-white p-3.5 transition-colors hover:border-[#2e7d52]/40"
                  >
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ui-focus inline-flex items-center gap-1.5 font-display text-sm font-extrabold text-primary hover:underline"
                    >
                      {source.title}
                      <ExternalLink
                        size={14}
                        aria-hidden="true"
                        className="shrink-0 text-[#2e7d52]"
                      />
                    </a>
                    <span className="text-xs leading-5 text-muted-foreground">
                      <strong className="text-[#9a3918]">
                        {source.publisher}
                      </strong>{" "}
                      · {source.note}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </details>
        </div>
      )}
    </div>
  );
}
