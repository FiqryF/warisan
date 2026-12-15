"use client";

import { ArrowRight } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { LanguageQuiz } from "./language-preview";
import { languages, languageLessons, type Language } from "../language-lessons";

export function LandingLanguagePreview({
  heading,
}: Readonly<{ heading: ReactNode }>) {
  const [language, setLanguage] = useState<Language>("sunda");
  const [mode, setMode] = useState<"card" | "quiz">("card");
  const panel = useRef<HTMLDivElement>(null);
  const quizSwitch = useRef<HTMLButtonElement>(null);
  const lesson = languageLessons[language];
  const word = lesson.exercises[0];

  function startQuiz() {
    setMode("quiz");
    panel.current?.scrollIntoView({ block: "start" });
    quizSwitch.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <div className="stitch-language-intro">
        {heading}
        <fieldset className="stitch-language-choices">
          <legend className="sr-only">Pilihan bahasa daerah</legend>
          {languages.map((key, index) => (
            <button
              className="ui-focus"
              type="button"
              key={key}
              aria-pressed={language === key}
              onClick={() => setLanguage(key)}
            >
              <span className="stitch-mono" aria-hidden="true">
                0{index + 1}
              </span>
              {languageLessons[key].label}
            </button>
          ))}
        </fieldset>
        <button
          type="button"
          className="ui-focus stitch-button stitch-button-solid stitch-language-start"
          onClick={startQuiz}
        >
          Mulai Belajar Bahasa <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
      <div ref={panel} id="latihan-bahasa" className="stitch-language-panel">
        <div className="stitch-language-toolbar">
          <fieldset className="stitch-language-modes">
            <legend className="sr-only">Mode latihan</legend>
            <button
              type="button"
              className="ui-focus"
              aria-pressed={mode === "card"}
              onClick={() => setMode("card")}
            >
              Kartu Kosakata
            </button>
            <button
              ref={quizSwitch}
              type="button"
              className="ui-focus"
              aria-pressed={mode === "quiz"}
              onClick={() => setMode("quiz")}
            >
              Kuis Singkat{" "}
              <span className="stitch-mono">
                {lesson.exercises.length} soal
              </span>
            </button>
          </fieldset>
          <label className="stitch-language-select">
            <span>Bahasa</span>
            <select
              className="ui-focus"
              value={language}
              onChange={(event) => {
                const selected = languages.find(
                  (key) => key === event.target.value,
                );
                if (selected) setLanguage(selected);
              }}
            >
              {languages.map((key) => (
                <option key={key} value={key}>
                  {languageLessons[key].label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div hidden={mode !== "card"}>
          <div className="stitch-language-vocab">
            <p className="stitch-eyebrow">Bahasa {lesson.label} · Pratinjau</p>
            <h3 lang={lesson.lang}>{word.word}</h3>
            <p className="stitch-mono" lang={lesson.lang}>
              {lesson.syllables}
            </p>
          </div>
          <p className="stitch-language-meaning">
            Artinya <strong>{word.options[word.correct]}</strong>
          </p>
          <div className="stitch-language-example">
            <div>
              <p className="stitch-mono">Contoh percakapan</p>
              <p lang={lesson.lang}>
                <em>“{lesson.example}”</em>
              </p>
              <p className="stitch-intro">{lesson.translation}</p>
            </div>
            <button
              type="button"
              className="ui-focus stitch-button stitch-button-solid"
              onClick={startQuiz}
            >
              Uji Pemahaman <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="stitch-landing-quiz" hidden={mode !== "quiz"}>
          <LanguageQuiz key={language} language={language} />
        </div>
      </div>
    </>
  );
}
