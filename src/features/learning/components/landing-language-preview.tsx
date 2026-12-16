"use client";

import { ArrowRight } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import type { PublicLandingLanguageItem } from "../schemas";
import { LanguageQuiz } from "./language-preview";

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
  const [mode, setMode] = useState<"card" | "quiz">("card");
  const panel = useRef<HTMLDivElement>(null);
  const quizSwitch = useRef<HTMLButtonElement>(null);

  const lesson =
    items.find((item) => item.slug === selectedSlug) ?? items[0] ?? null;
  const word = lesson?.exercises[0] ?? null;

  function startQuiz() {
    setMode("quiz");
    panel.current?.scrollIntoView({ block: "start" });
    quizSwitch.current?.focus({ preventScroll: true });
  }

  if (!lesson || !word) {
    return (
      <>
        <div className="stitch-language-intro">{heading}</div>
        <div id="latihan-bahasa" className="stitch-language-panel">
          <p role="status" className="stitch-intro">
            {unavailable
              ? "Pratinjau kosakata bahasa daerah sementara tidak tersedia."
              : "Belum ada pratinjau bahasa daerah yang dipublikasikan."}
          </p>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="stitch-language-intro">
        {heading}
        <fieldset className="stitch-language-choices">
          <legend className="sr-only">Pilihan bahasa daerah</legend>
          {items.map((item, index) => (
            <button
              className="ui-focus"
              type="button"
              key={item.slug}
              aria-pressed={lesson.slug === item.slug}
              onClick={() => setSelectedSlug(item.slug)}
            >
              <span className="stitch-mono" aria-hidden="true">
                0{index + 1}
              </span>
              {item.label}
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
              value={lesson.slug}
              onChange={(event) => setSelectedSlug(event.target.value)}
            >
              {items.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.label}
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
          <LanguageQuiz key={lesson.slug} item={lesson} />
        </div>
      </div>
    </>
  );
}
