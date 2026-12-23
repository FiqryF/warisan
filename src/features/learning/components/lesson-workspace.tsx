"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Info,
  Play,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/surfaces";
import { Disclosure } from "@/components/ui/disclosure";
import type { LanguageMeta, LessonContent } from "../schemas";
import type { LessonLockState } from "../engine";
import { ExerciseSession } from "./exercise-session";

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

      <header className="studio-lesson-heading grid gap-3 bg-surface-sage p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>
            Unit {lesson.content.unit.number} · {lesson.content.unit.title}
          </Badge>
          <span className="stitch-mono text-xs text-muted-foreground">
            Pelajaran {lesson.sort_order} · ±{lesson.content.estimated_minutes}{" "}
            menit · +{lesson.content.xp_reward} XP
          </span>
          {lesson.state === "completed" && (
            <Badge className="bg-primary text-primary-foreground">
              <CheckCircle2 size={14} aria-hidden="true" className="mr-1" />
              Selesai
            </Badge>
          )}
        </div>
        <h1 className="font-display text-2xl font-extrabold text-primary sm:text-3xl">
          {lesson.title}
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-foreground">
          {lesson.content.objective}
        </p>
        <p className="text-xs text-muted-foreground">
          <strong>Varian &amp; tingkat tutur:</strong> {course.language.variant}{" "}
          · {course.language.register}
        </p>
      </header>

      {mode === "exercise" && quiz ? (
        <ExerciseSession
          quizId={quiz.id}
          courseSlug={course.slug}
          onBackToContent={() => setMode("study")}
        />
      ) : (
        <div className="grid gap-6">
          <Card className="grid gap-3 border-primary/20 bg-background p-5">
            <div className="flex items-start gap-2.5">
              <Info
                size={18}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-primary"
              />
              <div className="grid gap-1">
                <h2 className="font-display text-base font-bold text-primary">
                  Catatan Budaya &amp; Etiket Bahasa
                </h2>
                <p className="text-sm leading-6 text-foreground">
                  {lesson.content.cultural_note}
                </p>
              </div>
            </div>
            <p className="flex items-center gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
              <VolumeX size={15} aria-hidden="true" className="shrink-0" />
              Audio pelafalan penutur asli belum tersedia; gunakan panduan suku
              kata sebagai rujukan baca awal.
            </p>
          </Card>

          <section aria-labelledby="kosakata-heading" className="grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="kosakata-heading"
                className="flex items-center gap-2 font-display text-xl font-bold text-primary"
              >
                <BookOpen size={20} aria-hidden="true" />
                Kosakata &amp; Ungkapan ({lesson.content.vocabulary.length})
              </h2>
              {quiz && (
                <Button
                  type="button"
                  pending={starting}
                  onClick={() => void handleStartExercises()}
                >
                  <Play size={16} aria-hidden="true" />
                  Mulai Latihan (5 Soal)
                </Button>
              )}
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {lesson.content.vocabulary.map((item) => (
                <Card
                  key={item.term}
                  className="studio-vocabulary-entry grid gap-2.5 bg-background p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3
                        lang={course.language.code}
                        className="font-display text-lg font-extrabold text-primary"
                      >
                        {item.term}
                      </h3>
                      <p
                        lang={course.language.code}
                        className="stitch-mono text-xs text-muted-foreground"
                      >
                        {item.syllables}
                      </p>
                    </div>
                    <Badge>{item.register}</Badge>
                  </div>
                  <p className="text-sm font-semibold text-foreground">
                    Arti: {item.meaning}
                  </p>
                  <p className="text-sm text-muted-foreground">{item.usage}</p>
                  <div className="studio-example bg-surface-sage p-3 text-sm">
                    <p
                      lang={course.language.code}
                      className="font-semibold text-primary"
                    >
                      “{item.example}”
                    </p>
                    <p className="text-xs text-muted-foreground">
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
                className="font-display text-xl font-bold text-primary"
              >
                Contoh Percakapan Singkat
              </h2>
              <Card className="grid gap-3 bg-background p-5">
                {lesson.content.dialogues.map((line, index) => (
                  <div
                    key={`${line.speaker}-${index}`}
                    className="grid gap-0.5 border-b border-border pb-3 last:border-b-0 last:pb-0"
                  >
                    <p className="stitch-mono text-xs font-bold text-primary">
                      {line.speaker}
                    </p>
                    <p
                      lang={course.language.code}
                      className="text-base font-semibold text-foreground"
                    >
                      “{line.text}”
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {line.translation}
                    </p>
                  </div>
                ))}
              </Card>
            </section>
          )}

          <Card className="flex flex-wrap items-center justify-between gap-4 border-primary/20 bg-surface-sage p-5">
            <div className="grid gap-1">
              <h2 className="font-display text-lg font-bold text-primary">
                Siap menguji pemahamanmu?
              </h2>
              <p className="text-sm text-muted-foreground">
                Selesaikan 5 soal latihan interaktif (batas lulus{" "}
                {quiz?.passing_score ?? 60}%) untuk menuntaskan pelajaran ini
                dan membuka pelajaran berikutnya.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {quiz && (
                <Button
                  type="button"
                  pending={starting}
                  onClick={() => void handleStartExercises()}
                >
                  <Play size={16} aria-hidden="true" />
                  Mulai Latihan Interaktif
                </Button>
              )}
              {nextLesson?.unlocked && (
                <Link
                  href={`/belajar-bahasa/${course.slug}/pelajaran/${nextLesson.id}`}
                  className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full border border-border-strong bg-background px-4 text-sm font-semibold text-primary hover:bg-secondary"
                >
                  Pelajaran berikutnya
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              )}
            </div>
          </Card>

          {recentAttempts.length > 0 && (
            <Disclosure
              title={`Riwayat latihan pelajaran ini (${recentAttempts.length} percobaan)`}
            >
              <ul className="grid gap-2 pt-2 text-sm">
                {recentAttempts.map((attempt) => (
                  <li
                    key={attempt.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"
                  >
                    <span className="font-semibold text-foreground">
                      Skor {Math.round(attempt.score)}% (
                      {attempt.passed ? "Lulus" : "Belum lulus"})
                    </span>
                    <span className="stitch-mono text-xs text-muted-foreground">
                      {new Intl.DateTimeFormat("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Asia/Jakarta",
                      }).format(new Date(attempt.completed_at))}{" "}
                      WIB
                    </span>
                  </li>
                ))}
              </ul>
            </Disclosure>
          )}

          <Disclosure title="Sumber rujukan dan status peninjauan materi">
            <div className="grid gap-3 pt-2 text-sm">
              <p className="text-muted-foreground">
                Materi disusun sebagai pratinjau edukasi berdasarkan rujukan
                publik berikut dan belum melalui sertifikasi penutur asli secara
                formal.
              </p>
              <ul className="grid gap-2">
                {lesson.content.sources.map((source) => (
                  <li
                    key={source.url}
                    className="grid gap-0.5 rounded-lg border border-border p-3"
                  >
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ui-focus inline-flex items-center gap-1.5 font-semibold text-primary underline"
                    >
                      {source.title}
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                    <span className="text-xs text-muted-foreground">
                      {source.publisher} · {source.note}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Disclosure>

          <div>
            <Link
              href={`/belajar-bahasa/${course.slug}`}
              className="ui-focus inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Kembali ke Jalur Belajar {course.language.name}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
