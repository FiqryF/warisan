"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Flame,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import { Alert, Spinner } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/surfaces";
import { Input } from "@/components/ui/form-controls";
import { cn } from "@/lib/utils/cn";
import type {
  ExerciseGradeResult,
  PublicExercise,
  SubmittedAnswer,
} from "../schemas";
import { MascotCompanionBanner, resolveMascotId } from "./nusantara-mascot";
import {
  isLearningSoundEnabled,
  playCelebrationFanfare,
  playCorrectSound,
  playIncorrectSound,
  playNearMatchSound,
  playSelectSound,
  setLearningSoundEnabled,
} from "../audio";

type QuizPayload = {
  id: string;
  lesson_id: string;
  lesson_title: string;
  course_id: string;
  course_slug: string;
  course_title: string;
  version: number;
  passing_score: number;
  total_exercises: number;
  exercises: PublicExercise[];
};

export type AttemptSummaryResult = {
  attempt_id: string;
  quiz_id: string;
  quiz_version: number;
  score: number;
  passing_score: number;
  passed: boolean;
  correct_count: number;
  total_count: number;
  completed_at: string;
  xp_awarded: number;
  total_xp: number;
  streak: {
    current_streak: number;
    longest_streak: number;
    learned_today: boolean;
    active_days: number;
    timezone: string;
  };
  lesson_status: string;
  next_lesson_id: string | null;
  next_lesson_title: string | null;
  next_lesson_unlocked: boolean;
  results: ExerciseGradeResult[];
};

type DraftSession = {
  sessionKey: string;
  step: number;
  answers: Record<string, SubmittedAnswer>;
  checks: Record<string, ExerciseGradeResult>;
};

const EXERCISE_TYPE_LABELS: Record<PublicExercise["type"], string> = {
  multiple_choice: "Pilihan Ganda",
  matching: "Cocokkan Pasangan",
  sentence_arrangement: "Susun Kalimat",
  fill_blank: "Lengkapi Kalimat",
  translation: "Terjemahan",
};

function makeSessionKey() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return "warisan-" + crypto.randomUUID();
  }
  return (
    "warisan-" +
    Date.now().toString(36) +
    "-" +
    Math.random().toString(36).slice(2, 10)
  );
}

function storageKey(quizId: string, version: number) {
  return `warisan:learning:draft:${quizId}:v${version}`;
}

function readDraft(quizId: string, version: number): DraftSession | null {
  try {
    const raw = window.sessionStorage.getItem(storageKey(quizId, version));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DraftSession>;
    if (
      typeof parsed.sessionKey === "string" &&
      typeof parsed.step === "number" &&
      typeof parsed.answers === "object" &&
      parsed.answers !== null
    ) {
      return {
        sessionKey: parsed.sessionKey,
        step: parsed.step,
        answers: parsed.answers,
        checks: parsed.checks ?? {},
      };
    }
  } catch {
    // Ignore unavailable or malformed sessionStorage.
  }
  return null;
}

function saveDraft(quizId: string, version: number, draft: DraftSession) {
  try {
    window.sessionStorage.setItem(
      storageKey(quizId, version),
      JSON.stringify(draft),
    );
  } catch {
    // Session resume is best-effort only; DB remains authoritative.
  }
}

function clearDraft(quizId: string, version: number) {
  try {
    window.sessionStorage.removeItem(storageKey(quizId, version));
  } catch {
    // Ignore.
  }
}

function isAnswerComplete(
  exercise: PublicExercise,
  answer: SubmittedAnswer | undefined,
): boolean {
  if (!answer || answer.type !== exercise.type) return false;
  switch (exercise.type) {
    case "multiple_choice":
      return answer.type === "multiple_choice" && answer.selected_index >= 0;
    case "matching":
      return (
        answer.type === "matching" &&
        answer.pairs.length === exercise.left_items.length
      );
    case "sentence_arrangement":
      return (
        answer.type === "sentence_arrangement" &&
        answer.tokens.length === exercise.tokens.length
      );
    case "fill_blank":
      return answer.type === "fill_blank" && answer.text.trim().length > 0;
    case "translation":
      return answer.type === "translation" && answer.text.trim().length > 0;
  }
}

function MatchingControl({
  exercise,
  value,
  disabled,
  onChange,
}: Readonly<{
  exercise: Extract<PublicExercise, { type: "matching" }>;
  value: Array<{ left_id: string; right_id: string }>;
  disabled: boolean;
  onChange: (pairs: Array<{ left_id: string; right_id: string }>) => void;
}>) {
  const [selectedLeft, setSelectedLeft] = useState<string | null>(
    exercise.left_items[0]?.id ?? null,
  );

  const pairByLeft = new Map(value.map((p) => [p.left_id, p.right_id]));
  const pairIndexByLeft = new Map(value.map((p, idx) => [p.left_id, idx + 1]));
  const pairIndexByRight = new Map(
    value.map((p, idx) => [p.right_id, idx + 1]),
  );

  function selectRight(rightId: string) {
    if (disabled) return;
    const targetLeft =
      selectedLeft ??
      exercise.left_items.find((item) => !pairByLeft.has(item.id))?.id ??
      null;
    if (!targetLeft) return;

    const next = value.filter(
      (pair) => pair.left_id !== targetLeft && pair.right_id !== rightId,
    );
    next.push({ left_id: targetLeft, right_id: rightId });
    onChange(next);

    const nextUnpaired = exercise.left_items.find(
      (item) =>
        item.id !== targetLeft &&
        !next.some((pair) => pair.left_id === item.id),
    );
    setSelectedLeft(nextUnpaired?.id ?? null);
  }

  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">
        Pilih ungkapan di kiri, lalu pilih arti yang sesuai di kanan. Semua
        kontrol dapat dioperasikan dengan keyboard.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-xs font-bold tracking-wide text-primary uppercase">
            Ungkapan daerah
          </legend>
          {exercise.left_items.map((item) => {
            const pairNum = pairIndexByLeft.get(item.id);
            const active = selectedLeft === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                onClick={() => setSelectedLeft(item.id)}
                className={cn(
                  "ui-focus flex min-h-11 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm font-semibold",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : pairNum
                      ? "border-primary/40 bg-secondary text-primary"
                      : "border-border-strong bg-background text-foreground hover:bg-surface-sage",
                )}
              >
                <span lang={exercise.language_code}>{item.text}</span>
                {pairNum && (
                  <span className="stitch-mono rounded-full bg-background/90 px-2 py-0.5 text-xs text-primary">
                    #{pairNum}
                  </span>
                )}
              </button>
            );
          })}
        </fieldset>
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-xs font-bold tracking-wide text-primary uppercase">
            Arti Bahasa Indonesia
          </legend>
          {exercise.right_items.map((item) => {
            const pairNum = pairIndexByRight.get(item.id);
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                aria-pressed={Boolean(pairNum)}
                onClick={() => selectRight(item.id)}
                className={cn(
                  "ui-focus flex min-h-11 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm font-semibold",
                  pairNum
                    ? "border-primary/40 bg-secondary text-primary"
                    : "border-border-strong bg-background text-foreground hover:bg-surface-sage",
                )}
              >
                <span>{item.text}</span>
                {pairNum && (
                  <span className="stitch-mono rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                    #{pairNum}
                  </span>
                )}
              </button>
            );
          })}
        </fieldset>
      </div>
      {!disabled && value.length > 0 && (
        <div>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              onChange([]);
              setSelectedLeft(exercise.left_items[0]?.id ?? null);
            }}
          >
            <RotateCcw size={15} aria-hidden="true" />
            Atur ulang pasangan
          </Button>
        </div>
      )}
    </div>
  );
}

function SentenceArrangementControl({
  exercise,
  value,
  disabled,
  onChange,
}: Readonly<{
  exercise: Extract<PublicExercise, { type: "sentence_arrangement" }>;
  value: string[];
  disabled: boolean;
  onChange: (tokens: string[]) => void;
}>) {
  // Track used indices cleanly even if two tokens share text.
  const [selectedIndices, setSelectedIndices] = useState<number[]>(() => {
    const used: number[] = [];
    for (const token of value) {
      const idx = exercise.tokens.findIndex(
        (candidate, i) => candidate === token && !used.includes(i),
      );
      if (idx >= 0) used.push(idx);
    }
    return used;
  });

  function addToken(index: number) {
    if (disabled || selectedIndices.includes(index)) return;
    const nextIndices = [...selectedIndices, index];
    setSelectedIndices(nextIndices);
    onChange(nextIndices.map((i) => exercise.tokens[i]));
  }

  function removeAt(position: number) {
    if (disabled) return;
    const nextIndices = selectedIndices.filter((_, i) => i !== position);
    setSelectedIndices(nextIndices);
    onChange(nextIndices.map((i) => exercise.tokens[i]));
  }

  function reset() {
    if (disabled) return;
    setSelectedIndices([]);
    onChange([]);
  }

  return (
    <div className="grid gap-4">
      <div className="rounded-lg border border-border bg-surface-sage p-3">
        <p className="stitch-mono text-xs text-muted-foreground">
          Makna kalimat
        </p>
        <p className="mt-1 text-base font-semibold text-foreground">
          “{exercise.translation_hint}”
        </p>
      </div>
      <div
        aria-label="Susunan kalimat jawaban"
        className="flex min-h-14 flex-wrap items-center gap-2 rounded-lg border-2 border-dashed border-border-strong bg-background p-3"
      >
        {selectedIndices.length === 0 ? (
          <span className="text-sm text-muted-foreground">
            Pilih kata di bawah secara berurutan untuk menyusun kalimat.
          </span>
        ) : (
          selectedIndices.map((tokenIdx, pos) => (
            <button
              key={`${tokenIdx}-${pos}`}
              type="button"
              disabled={disabled}
              onClick={() => removeAt(pos)}
              aria-label={`Hapus kata ${exercise.tokens[tokenIdx]}`}
              lang={exercise.language_code}
              className="ui-focus min-h-10 rounded-full border border-primary bg-secondary px-3.5 text-sm font-semibold text-primary hover:bg-primary hover:text-primary-foreground"
            >
              {exercise.tokens[tokenIdx]}
            </button>
          ))
        )}
      </div>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-1 text-xs font-bold tracking-wide text-primary uppercase">
          Pilihan kata
        </legend>
        {exercise.tokens.map((token, idx) => {
          const used = selectedIndices.includes(idx);
          return (
            <button
              key={`${token}-${idx}`}
              type="button"
              disabled={disabled || used}
              onClick={() => addToken(idx)}
              lang={exercise.language_code}
              className={cn(
                "ui-focus min-h-11 rounded-full border px-4 text-sm font-semibold",
                used
                  ? "border-border bg-muted text-muted-foreground opacity-50"
                  : "border-border-strong bg-background text-foreground hover:border-primary hover:bg-secondary",
              )}
            >
              {token}
            </button>
          );
        })}
      </fieldset>
      {!disabled && selectedIndices.length > 0 && (
        <div>
          <Button type="button" variant="ghost" onClick={reset}>
            <RotateCcw size={15} aria-hidden="true" />
            Ulangi susunan
          </Button>
        </div>
      )}
    </div>
  );
}

export function ExerciseSession({
  quizId,
  courseSlug,
  onBackToContent,
  onCompleted,
}: Readonly<{
  quizId: string;
  courseSlug: string;
  onBackToContent: () => void;
  onCompleted?: (result: AttemptSummaryResult) => void;
}>) {
  const [quiz, setQuiz] = useState<QuizPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sessionKey, setSessionKey] = useState<string>(makeSessionKey);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, SubmittedAnswer>>({});
  const [checks, setChecks] = useState<Record<string, ExerciseGradeResult>>({});
  const [pendingCheck, setPendingCheck] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [result, setResult] = useState<AttemptSummaryResult | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    isLearningSoundEnabled(),
  );

  function toggleSound() {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setLearningSoundEnabled(next);
    if (next) playSelectSound();
  }

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetch(`/api/v1/quizzes/${quizId}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const body = (await res.json()) as {
          success: boolean;
          data?: QuizPayload;
          error?: { message: string };
        };
        if (!res.ok || !body.success || !body.data) {
          throw new Error(body.error?.message ?? "Gagal memuat soal latihan.");
        }
        const loaded = body.data;
        setQuiz(loaded);
        const draft = readDraft(loaded.id, loaded.version);
        if (draft) {
          setSessionKey(draft.sessionKey);
          setStep(Math.min(draft.step, loaded.exercises.length - 1));
          setAnswers(draft.answers);
          setChecks(draft.checks);
        } else {
          setSessionKey(makeSessionKey());
          setStep(0);
          setAnswers({});
          setChecks({});
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Latihan sementara tidak dapat dimuat.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [quizId, reloadToken]);

  useEffect(() => {
    if (!quiz || result) return;
    saveDraft(quiz.id, quiz.version, { sessionKey, step, answers, checks });
  }, [quiz, result, sessionKey, step, answers, checks]);

  if (loading) {
    return (
      <Card className="flex items-center gap-3 p-6">
        <Spinner />
        <p className="text-sm font-semibold text-primary">
          Menyiapkan sesi latihan dari server…
        </p>
      </Card>
    );
  }

  if (loadError || !quiz) {
    return (
      <Card className="grid gap-4 p-6">
        <Alert tone="error">
          <p className="font-bold">Latihan tidak dapat dimuat</p>
          <p>{loadError ?? "Terjadi kendala saat mengambil soal latihan."}</p>
        </Alert>
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            onClick={() => setReloadToken((value) => value + 1)}
          >
            Coba lagi
          </Button>
          <Button type="button" variant="outline" onClick={onBackToContent}>
            Kembali ke materi
          </Button>
        </div>
      </Card>
    );
  }

  if (result) {
    const incorrectItems = result.results.filter((item) => !item.correct);
    return (
      <section aria-labelledby="hasil-latihan-heading" className="grid gap-6">
        <Card
          className={cn(
            "grid gap-5 rounded-2xl border-2 border-b-4 p-6",
            result.passed
              ? "border-[#122b22] bg-[#1a3a2e] text-[#faf8f3]"
              : "border-[#d98a1e]/50 bg-[#fffaf0] text-foreground",
          )}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="grid gap-1">
              <p
                className={cn(
                  "stitch-mono text-xs font-bold uppercase",
                  result.passed ? "text-[#f5d08a]" : "text-[#9a3918]",
                )}
              >
                Hasil Sesi Latihan · {quiz.course_title}
              </p>
              <h2
                id="hasil-latihan-heading"
                className={cn(
                  "font-display text-2xl font-extrabold sm:text-3xl",
                  result.passed ? "text-white" : "text-primary",
                )}
              >
                {result.passed
                  ? "Selamat! Pelajaran selesai."
                  : "Belum mencapai batas lulus."}
              </h2>
              <p
                className={cn(
                  "text-sm",
                  result.passed ? "text-[#e4dfd4]" : "text-muted-foreground",
                )}
              >
                {result.passed
                  ? `Kamu menjawab ${result.correct_count} dari ${result.total_count} soal dengan tepat (batas lulus ${result.passing_score}%).`
                  : `Kamu menjawab ${result.correct_count} dari ${result.total_count} soal dengan tepat. Diperlukan minimal ${result.passing_score}% untuk membuka pelajaran berikutnya.`}
              </p>
            </div>
            <Badge
              className={cn(
                "rounded-full px-4 py-2 text-sm font-extrabold",
                result.passed
                  ? "bg-[#f5b841] text-[#1c1b18]"
                  : "bg-[#fdebe4] text-[#9a3918]",
              )}
            >
              Skor {Math.round(result.score)}%
            </Badge>
          </div>

          <MascotCompanionBanner
            id={resolveMascotId(courseSlug)}
            dark={result.passed}
            mood={result.passed ? "celebrate" : "cheer"}
            message={
              result.passed
                ? "Hebat sekali! Kamu berhasil menuntaskan latihan ini dan melangkah lebih dekat menjadi penutur andal!"
                : "Jangan menyerah! Tinjau penjelasan soal di bawah, lalu coba lagi untuk menuntaskan pelajaran ini."
            }
          />

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border-2 border-[#f5b841]/50 bg-[#fffaf0] p-4 text-[#1c1b18]">
              <p className="stitch-mono text-xs font-bold text-[#8c3a1e]">
                XP sesi ini
              </p>
              <p className="mt-1 flex items-center gap-1.5 font-display text-2xl font-extrabold text-[#1a3a2e]">
                <Sparkles
                  size={20}
                  aria-hidden="true"
                  className="text-[#d98a1e]"
                />
                +{result.xp_awarded} XP
              </p>
              <p className="mt-1 text-xs text-[#645e55]">
                {result.xp_awarded > 0
                  ? `Total XP akun: ${result.total_xp} XP`
                  : result.passed
                    ? "Pelajaran sudah selesai sebelumnya (tanpa XP ganda)."
                    : "Selesaikan latihan dengan lulus untuk meraih XP."}
              </p>
            </div>
            <div className="rounded-2xl border-2 border-[#c95b3b]/35 bg-[#fdebe4] p-4 text-[#1c1b18]">
              <p className="stitch-mono text-xs font-bold text-[#9a3918]">
                Streak aktif (WIB)
              </p>
              <p className="mt-1 flex items-center gap-1.5 font-display text-2xl font-extrabold text-[#9a3918]">
                <Flame size={20} aria-hidden="true" />
                {result.streak.current_streak} hari
              </p>
              <p className="mt-1 text-xs text-[#645e55]">
                Rekor terpanjang: {result.streak.longest_streak} hari
              </p>
            </div>
            <div className="rounded-2xl border-2 border-[#2e7d52]/35 bg-[#eaf5ee] p-4 text-[#1c1b18]">
              <p className="stitch-mono text-xs font-bold text-[#1a3a2e]">
                Status progres
              </p>
              <p className="mt-1 flex items-center gap-1.5 font-display text-2xl font-extrabold text-[#1a3a2e]">
                <Award
                  size={20}
                  aria-hidden="true"
                  className="text-[#2e7d52]"
                />
                {result.lesson_status === "completed"
                  ? "Tuntas"
                  : "Sedang dipelajari"}
              </p>
              <p className="mt-1 text-xs text-[#645e55]">
                {result.next_lesson_unlocked && result.next_lesson_title
                  ? `Terbuka: ${result.next_lesson_title}`
                  : result.passed
                    ? "Semua pelajaran dalam kursus ini telah terbuka."
                    : "Ulangi latihan setelah meninjau ulasan jawaban."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {result.next_lesson_unlocked && result.next_lesson_id && (
              <Link
                href={`/belajar-bahasa/${courseSlug}/pelajaran/${result.next_lesson_id}`}
                className="ui-focus studio-tactile-btn-honey"
              >
                Lanjut ke Pelajaran Berikutnya
              </Link>
            )}
            <Button
              type="button"
              variant={result.passed ? "outline" : "primary"}
              onClick={() => {
                setResult(null);
                setSessionKey(makeSessionKey());
                setStep(0);
                setAnswers({});
                setChecks({});
                setActionError(null);
              }}
            >
              <RotateCcw size={16} aria-hidden="true" />
              {result.passed ? "Ulangi latihan" : "Coba latihan lagi"}
            </Button>
            <Link
              href={`/belajar-bahasa/${courseSlug}`}
              className="ui-focus inline-flex min-h-11 items-center gap-2 rounded-full border border-border-strong bg-background px-5 text-sm font-semibold text-primary hover:bg-secondary"
            >
              Kembali ke Jalur Belajar
            </Link>
          </div>
        </Card>

        <Card className="grid gap-4 p-6">
          <div>
            <h3 className="font-display text-lg font-bold text-primary">
              {incorrectItems.length > 0
                ? `Ulasan Jawaban (${incorrectItems.length} perlu diperbaiki)`
                : "Ulasan Lengkap Semua Soal"}
            </h3>
            <p className="text-sm text-muted-foreground">
              Tinjau jawaban yang diterima serta catatan penggunaannya.
            </p>
          </div>
          <ol className="grid gap-3">
            {result.results.map((item, idx) => {
              const ex = quiz.exercises.find((e) => e.id === item.exercise_id);
              return (
                <li
                  key={item.exercise_id}
                  className={cn(
                    "grid gap-1.5 rounded-lg border p-4",
                    item.correct
                      ? "border-primary/25 bg-surface-sage/60"
                      : "border-destructive/30 bg-accent-container/40",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="stitch-mono text-xs text-muted-foreground">
                      Soal {idx + 1} · {EXERCISE_TYPE_LABELS[item.type]}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 text-xs font-bold",
                        item.correct ? "text-primary" : "text-destructive",
                      )}
                    >
                      {item.correct ? (
                        <CheckCircle2 size={15} aria-hidden="true" />
                      ) : (
                        <XCircle size={15} aria-hidden="true" />
                      )}
                      {item.correct ? "Tepat" : "Perlu diperbaiki"}
                    </span>
                  </div>
                  {ex && (
                    <p className="text-sm font-semibold text-foreground">
                      {ex.prompt}
                    </p>
                  )}
                  <p className="text-sm text-foreground">
                    <strong>Jawaban yang diterima:</strong>{" "}
                    {item.accepted_answer}
                  </p>
                  {item.note && (
                    <p className="rounded-lg bg-[#fff8e6] px-3 py-1.5 text-xs font-semibold text-[#8c3a1e]">
                      Catatan: {item.note}
                    </p>
                  )}
                  <p className="text-sm text-muted-foreground">
                    {item.explanation}
                  </p>
                </li>
              );
            })}
          </ol>
        </Card>
      </section>
    );
  }

  const exercise = quiz.exercises[step];
  const currentAnswer = answers[exercise.id];
  const currentCheck = checks[exercise.id];
  const isLast = step + 1 === quiz.exercises.length;
  const canCheck = isAnswerComplete(exercise, currentAnswer);

  function setAnswer(answer: SubmittedAnswer) {
    setAnswers((prev) => ({ ...prev, [exercise.id]: answer }));
    setActionError(null);
    if (
      answer.type === "multiple_choice" ||
      answer.type === "matching" ||
      answer.type === "sentence_arrangement"
    ) {
      playSelectSound();
    }
  }

  async function handleCheck() {
    if (!quiz || !currentAnswer || !canCheck || pendingCheck) return;
    setPendingCheck(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/v1/quizzes/${quiz.id}/check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exercise_id: exercise.id,
          quiz_version: quiz.version,
          answer: currentAnswer,
        }),
      });
      const body = (await res.json()) as {
        success: boolean;
        data?: ExerciseGradeResult;
        error?: { message: string };
      };
      if (!res.ok || !body.success || !body.data) {
        throw new Error(
          body.error?.message ?? "Gagal memeriksa jawaban di server.",
        );
      }
      setChecks((prev) => ({ ...prev, [exercise.id]: body.data! }));
      if (body.data.correct) {
        if (body.data.near_match) {
          playNearMatchSound();
        } else {
          playCorrectSound();
        }
      } else {
        playIncorrectSound();
      }
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Pemeriksaan jawaban gagal. Silakan coba lagi.",
      );
    } finally {
      setPendingCheck(false);
    }
  }

  async function handleSubmitAll() {
    if (!quiz || pendingSubmit) return;
    setPendingSubmit(true);
    setActionError(null);
    try {
      const payloadAnswers = quiz.exercises.map((ex) => ({
        exercise_id: ex.id,
        answer: answers[ex.id],
      }));
      const res = await fetch(`/api/v1/quizzes/${quiz.id}/attempts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": sessionKey,
        },
        body: JSON.stringify({
          quiz_version: quiz.version,
          idempotency_key: sessionKey,
          answers: payloadAnswers,
        }),
      });
      const body = (await res.json()) as {
        success: boolean;
        data?: AttemptSummaryResult;
        error?: { message: string };
      };
      if (!res.ok || !body.success || !body.data) {
        throw new Error(
          body.error?.message ?? "Gagal menyimpan hasil latihan.",
        );
      }
      clearDraft(quiz.id, quiz.version);
      setResult(body.data);
      if (body.data.passed) {
        playCelebrationFanfare();
      } else {
        playIncorrectSound();
      }
      onCompleted?.(body.data);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan hasil latihan. Coba lagi.",
      );
    } finally {
      setPendingSubmit(false);
    }
  }

  return (
    <section aria-labelledby="sesi-latihan-heading" className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="ghost" onClick={onBackToContent}>
          <ArrowLeft size={16} aria-hidden="true" />
          Kembali ke materi (draf tersimpan)
        </Button>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundEnabled}
            className="ui-focus inline-flex min-h-9 items-center gap-1.5 rounded-full border-2 border-[#e4dfd4] bg-white px-3 text-xs font-bold text-[#1a3a2e] transition-colors hover:border-[#2e7d52]"
          >
            {soundEnabled ? (
              <Volume2
                size={15}
                aria-hidden="true"
                className="text-[#2e7d52]"
              />
            ) : (
              <VolumeX
                size={15}
                aria-hidden="true"
                className="text-muted-foreground"
              />
            )}
            {soundEnabled ? "Suara Aktif" : "Suara Bisu"}
          </button>
          <p className="stitch-mono text-xs text-muted-foreground">
            Soal {step + 1} dari {quiz.exercises.length} ·{" "}
            {EXERCISE_TYPE_LABELS[exercise.type]}
          </p>
        </div>
      </div>

      <div
        role="progressbar"
        aria-label="Progres sesi latihan"
        aria-valuemin={0}
        aria-valuemax={quiz.exercises.length}
        aria-valuenow={step + (currentCheck ? 1 : 0)}
        className="h-3.5 w-full overflow-hidden rounded-full bg-[#e4dfd4]"
      >
        <div
          className="h-full rounded-full bg-[#2e7d52] motion-safe:transition-all"
          style={{
            width: `${Math.round(((step + (currentCheck ? 1 : 0)) / quiz.exercises.length) * 100)}%`,
          }}
        />
      </div>

      <MascotCompanionBanner
        id={resolveMascotId(courseSlug)}
        mood={
          currentCheck
            ? currentCheck.correct
              ? "celebrate"
              : "thinking"
            : "happy"
        }
        message={
          currentCheck
            ? currentCheck.correct
              ? currentCheck.near_match
                ? "Wah, jawabanmu hampir sempurna dan tetap dihitung benar! Yuk cek catatannya."
                : "Mantap! Jawabanmu tepat sekali. Lanjut ke tantangan berikutnya!"
              : "Tidak apa-apa, belajar memang butuh proses. Baca penjelasannya ya!"
            : `Tantangan #${step + 1} (${EXERCISE_TYPE_LABELS[exercise.type]}). Yuk jawab dengan percaya diri!`
        }
      />

      <Card className="studio-worksheet grid gap-5 p-5 sm:p-7">
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="rounded-full bg-[#fef3dc] text-[#8c3a1e]">
              {EXERCISE_TYPE_LABELS[exercise.type]}
            </Badge>
            {exercise.type === "multiple_choice" && exercise.register_note && (
              <span className="stitch-mono text-xs text-muted-foreground">
                Ragam: {exercise.register_note}
              </span>
            )}
          </div>
          <h2
            id="sesi-latihan-heading"
            className="font-display text-xl font-extrabold text-primary sm:text-2xl"
          >
            {exercise.prompt}
          </h2>
        </div>

        {exercise.type === "multiple_choice" && (
          <div className="grid gap-3">
            {exercise.expression && (
              <p
                lang={exercise.language_code}
                className="rounded-2xl border-2 border-[#f5b841]/50 bg-[#fffaf0] px-5 py-4 font-display text-2xl font-extrabold text-primary"
              >
                {exercise.expression}
              </p>
            )}
            <fieldset className="grid gap-2.5">
              <legend className="sr-only">Pilihan jawaban</legend>
              {exercise.options.map((option, idx) => {
                const selected =
                  currentAnswer?.type === "multiple_choice" &&
                  currentAnswer.selected_index === idx;
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={Boolean(currentCheck)}
                    aria-pressed={selected}
                    onClick={() =>
                      setAnswer({
                        type: "multiple_choice",
                        selected_index: idx,
                      })
                    }
                    className={cn(
                      "ui-focus studio-option-btn flex min-h-14 items-center justify-between gap-3 px-4 py-3 text-left text-sm font-bold",
                      selected ? "text-[#1a3a2e]" : "text-foreground",
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className={cn(
                          "stitch-mono grid h-7 w-7 shrink-0 place-items-center rounded-lg border text-xs font-extrabold",
                          selected
                            ? "border-[#1a3a2e] bg-[#1a3a2e] text-white"
                            : "border-[#e4dfd4] bg-[#f2efe7] text-[#645e55]",
                        )}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{option}</span>
                    </span>
                  </button>
                );
              })}
            </fieldset>
          </div>
        )}

        {exercise.type === "matching" && (
          <MatchingControl
            key={exercise.id}
            exercise={exercise}
            value={
              currentAnswer?.type === "matching" ? currentAnswer.pairs : []
            }
            disabled={Boolean(currentCheck)}
            onChange={(pairs) => setAnswer({ type: "matching", pairs })}
          />
        )}

        {exercise.type === "sentence_arrangement" && (
          <SentenceArrangementControl
            key={exercise.id}
            exercise={exercise}
            value={
              currentAnswer?.type === "sentence_arrangement"
                ? currentAnswer.tokens
                : []
            }
            disabled={Boolean(currentCheck)}
            onChange={(tokens) =>
              setAnswer({ type: "sentence_arrangement", tokens })
            }
          />
        )}

        {exercise.type === "fill_blank" && (
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (!currentCheck && canCheck) void handleCheck();
            }}
          >
            <div className="rounded-lg border border-border bg-surface-sage p-4">
              <p className="stitch-mono text-xs text-muted-foreground">
                Arti kalimat: “{exercise.translation_hint}”
              </p>
              <p
                lang={exercise.language_code}
                className="mt-2 font-display text-lg font-bold text-primary"
              >
                {exercise.sentence_before}
                <span className="mx-1 inline-block min-w-20 border-b-2 border-primary px-2 text-center">
                  {currentAnswer?.type === "fill_blank" && currentAnswer.text
                    ? currentAnswer.text
                    : "_____"}
                </span>
                {exercise.sentence_after}
              </p>
            </div>
            <label className="grid gap-1.5 text-sm font-semibold text-primary">
              <span>Ketik kata yang tepat untuk melengkapi kalimat</span>
              <Input
                value={
                  currentAnswer?.type === "fill_blank" ? currentAnswer.text : ""
                }
                disabled={Boolean(currentCheck)}
                autoComplete="off"
                placeholder="Tulis jawaban di sini..."
                onChange={(event) =>
                  setAnswer({ type: "fill_blank", text: event.target.value })
                }
              />
            </label>
          </form>
        )}

        {exercise.type === "translation" && (
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (!currentCheck && canCheck) void handleCheck();
            }}
          >
            <div className="rounded-lg border border-border bg-surface-sage p-4">
              <p className="stitch-mono text-xs text-muted-foreground">
                {exercise.direction === "regional_to_id"
                  ? "Terjemahkan ke Bahasa Indonesia"
                  : "Terjemahkan ke Bahasa Daerah"}
              </p>
              <p
                lang={
                  exercise.direction === "regional_to_id"
                    ? exercise.language_code
                    : "id"
                }
                className="mt-1 font-display text-xl font-extrabold text-primary"
              >
                {exercise.source_text}
              </p>
            </div>
            <label className="grid gap-1.5 text-sm font-semibold text-primary">
              <span>Jawaban terjemahan</span>
              <Input
                value={
                  currentAnswer?.type === "translation"
                    ? currentAnswer.text
                    : ""
                }
                disabled={Boolean(currentCheck)}
                autoComplete="off"
                placeholder="Ketik terjemahan yang tepat..."
                onChange={(event) =>
                  setAnswer({ type: "translation", text: event.target.value })
                }
              />
            </label>
          </form>
        )}

        {actionError && (
          <Alert tone="error">
            <p className="font-bold">Gagal memproses jawaban</p>
            <p>{actionError}</p>
          </Alert>
        )}

        <output aria-live="polite" className="block">
          {currentCheck && (
            <Alert
              tone={
                currentCheck.correct
                  ? currentCheck.near_match
                    ? "warning"
                    : "success"
                  : "error"
              }
            >
              <p className="font-bold">
                {currentCheck.correct
                  ? currentCheck.near_match
                    ? "Mendekati tepat — tetap dihitung benar!"
                    : "Jawaban tepat!"
                  : "Belum tepat — tinjau jawaban berikut"}
              </p>
              {currentCheck.note && (
                <p className="mt-1 text-sm font-medium">{currentCheck.note}</p>
              )}
              <p className="mt-1">
                <strong>Jawaban yang diterima:</strong>{" "}
                {currentCheck.accepted_answer}
              </p>
              <p className="mt-1">{currentCheck.explanation}</p>
            </Alert>
          )}
        </output>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="flex items-center gap-2">
            {step > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Soal sebelumnya
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {!currentCheck ? (
              <button
                type="button"
                disabled={!canCheck || pendingCheck}
                onClick={() => void handleCheck()}
                className="ui-focus studio-tactile-btn"
              >
                {pendingCheck ? "Memeriksa..." : "Periksa Jawaban"}
              </button>
            ) : !isLast ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="ui-focus studio-tactile-btn-honey"
              >
                Soal berikutnya
              </button>
            ) : (
              <button
                type="button"
                disabled={pendingSubmit}
                onClick={() => void handleSubmitAll()}
                className="ui-focus studio-tactile-btn-honey"
              >
                {pendingSubmit ? "Menyimpan..." : "Selesaikan & Simpan Hasil"}
                <CheckCircle2 size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </Card>
    </section>
  );
}
