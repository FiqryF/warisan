"use client";

import { useId, useState } from "react";
import { ArrowRight, Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

const exercises = {
  sunda: [
    {
      word: "Hatur nuhun",
      options: ["Selamat pagi", "Terima kasih", "Sampai jumpa"],
      correct: 1,
    },
    {
      word: "Punten",
      options: ["Permisi", "Terima kasih", "Selamat pagi"],
      correct: 0,
    },
  ],
  jawa: [
    {
      word: "Matur nuwun",
      options: ["Sampai jumpa", "Selamat pagi", "Terima kasih"],
      correct: 2,
    },
    {
      word: "Sugeng enjing",
      options: ["Selamat pagi", "Permisi", "Terima kasih"],
      correct: 0,
    },
  ],
} as const;

export function LanguagePreview({
  user = false,
}: Readonly<{ user?: boolean }>) {
  const [open, setOpen] = useState(false);
  const quizId = useId();
  const [language, setLanguage] = useState<keyof typeof exercises>("sunda");
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState<number>();
  const lesson = exercises[language][step];
  const answered = answer !== undefined;
  const correct = answer === lesson.correct;
  const last = step + 1 === exercises[language].length;

  function reset(next: keyof typeof exercises) {
    setLanguage(next);
    setStep(0);
    setAnswer(undefined);
  }

  return (
    <div className="stitch-language-demo" data-open={open}>
      <button
        type="button"
        className="ui-focus stitch-button stitch-button-solid stitch-quiz-toggle"
        aria-controls={quizId}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open
          ? "Tutup latihan"
          : user
            ? "Mulai Belajar"
            : "Mulai Belajar Bahasa"}
      </button>
      <div className="language-demo" id={quizId}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <label className="flex flex-wrap items-center gap-2 text-xs font-bold text-primary">
            Bahasa
            <select
              value={language}
              onChange={(event) =>
                reset(event.target.value === "jawa" ? "jawa" : "sunda")
              }
              className="ui-focus min-h-11 rounded-lg border border-border-strong bg-background px-3 text-sm text-primary"
            >
              <option value="sunda">Sunda</option>
              <option value="jawa">Jawa</option>
            </select>
          </label>
          <p className="text-xs font-semibold text-muted-foreground">
            Soal {step + 1} dari {exercises[language].length}
          </p>
        </div>
        <fieldset className="mt-4 grid min-w-0 gap-2">
          <legend className="mb-1 text-sm text-muted-foreground">
            Apa artinya?
          </legend>
          <p
            lang={language === "jawa" ? "jv" : "su"}
            className="mb-1 font-display text-[clamp(1.5rem,4vw,2.2rem)] leading-tight font-extrabold text-primary"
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
          {answered &&
            (correct
              ? "Tepat! " +
                lesson.word +
                " berarti " +
                lesson.options[lesson.correct].toLowerCase() +
                "."
              : "Belum tepat. Coba pilih jawaban lain.")}
        </output>
        {correct && (
          <Button
            type="button"
            variant="outline"
            className="mt-3"
            onClick={() => {
              if (last) reset(language);
              else {
                setStep(step + 1);
                setAnswer(undefined);
              }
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
      </div>
    </div>
  );
}
