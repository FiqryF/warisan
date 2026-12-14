"use client";

import { useId, useState, type ReactNode } from "react";
import { ArrowRight, Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { languageLessons, type Language } from "../language-lessons";

export function LanguagePreview() {
  const [open, setOpen] = useState(false);
  const quizId = useId();
  const [language, setLanguage] = useState<Language>("sunda");

  return (
    <div className="stitch-language-demo" data-open={open}>
      <button
        type="button"
        className="ui-focus stitch-button stitch-button-solid stitch-quiz-toggle"
        aria-controls={quizId}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "Tutup latihan" : "Mulai Belajar"}
      </button>
      <div className="language-demo" id={quizId}>
        <LanguageQuiz key={language} language={language}>
          <label className="flex flex-wrap items-center gap-2 text-xs font-bold text-primary">
            Bahasa
            <select
              value={language}
              onChange={(event) =>
                setLanguage(event.target.value === "jawa" ? "jawa" : "sunda")
              }
              className="ui-focus min-h-11 rounded-lg border border-border-strong bg-background px-3 text-sm text-primary"
            >
              <option value="sunda">Sunda</option>
              <option value="jawa">Jawa</option>
            </select>
          </label>
        </LanguageQuiz>
      </div>
    </div>
  );
}

export function LanguageQuiz({
  language,
  children,
}: Readonly<{ language: Language; children?: ReactNode }>) {
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState<number>();
  const { exercises, lang } = languageLessons[language];
  const lesson = exercises[step];
  const correct = answer === lesson.correct;
  const last = step + 1 === exercises.length;

  return (
    <>
      <div className="stitch-quiz-progress flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-muted-foreground">
        {children}
        <p>
          Soal {step + 1} dari {exercises.length}
        </p>
        {!children && (
          <p className="stitch-quiz-score">Skor: {step + Number(correct)}</p>
        )}
      </div>
      <fieldset className="mt-4 grid min-w-0 gap-2">
        <legend className="mb-1 text-sm text-muted-foreground">
          Apa artinya?
        </legend>
        <p
          lang={lang}
          className={cn(
            "stitch-quiz-word mb-1",
            children &&
              "font-display text-[clamp(1.5rem,4vw,2.2rem)] leading-tight font-extrabold text-primary",
          )}
        >
          {lesson.word}
        </p>
        {lesson.options.map((option, index) => (
          <button
            key={option}
            type="button"
            onClick={() => setAnswer(index)}
            aria-pressed={answer === index}
            className={cn(
              "ui-focus flex min-h-11 items-center justify-between rounded-lg border px-3 text-left text-sm font-semibold",
              answer === index
                ? "border-primary bg-secondary text-primary"
                : "border-border-strong bg-background text-foreground hover:bg-secondary",
            )}
          >
            {option}
            {answer === index && correct && (
              <Check size={17} aria-hidden="true" />
            )}
          </button>
        ))}
      </fieldset>
      <output className="mt-3 block min-h-5 text-sm font-semibold text-primary">
        {answer === undefined
          ? !children && "Pilih salah satu arti yang tepat."
          : correct
            ? "Tepat! " +
              lesson.word +
              " berarti " +
              lesson.options[lesson.correct].toLowerCase() +
              "."
            : "Belum tepat. Coba pilih jawaban lain."}
      </output>
      {correct && (
        <Button
          type="button"
          variant="outline"
          className="mt-3"
          onClick={() => {
            setStep(last ? 0 : step + 1);
            setAnswer(undefined);
          }}
        >
          {last ? "Ulangi latihan" : "Soal berikutnya"}
          {last ? (
            <RotateCcw size={16} aria-hidden="true" />
          ) : (
            <ArrowRight size={16} aria-hidden="true" />
          )}
        </Button>
      )}
    </>
  );
}
