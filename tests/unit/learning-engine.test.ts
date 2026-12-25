import { describe, expect, it } from "vitest";
import {
  computeCourseProgression,
  computeGamificationStats,
  computeStreak,
  gradeExercise,
  gradeQuizSubmission,
  LESSON_COMPLETION_XP,
  normalizeAnswerText,
  PERFECT_QUIZ_BONUS_XP,
  sanitizeExerciseForClient,
  toJakartaDateKey,
  UNIT_COMPLETION_BONUS_XP,
} from "@/features/learning/engine";
import type { StoredExercise } from "@/features/learning/schemas";
import { learningCourses } from "../../supabase/seed/learning-preview.mjs";
import { validateLearningPreview } from "../../supabase/seed/validate-learning-preview.mjs";

const firstLessonExercises = learningCourses[0].units[0].lessons[0].quiz
  .exercises as StoredExercise[];

describe("learning dataset validation", () => {
  it("validates 4 languages, 16 units (including Aksara), 48 lessons, 48 quizzes, and 264 exercises", () => {
    const summary = validateLearningPreview(learningCourses);
    expect(summary.languages).toBe(4);
    expect(summary.units).toBe(16);
    expect(summary.lessons).toBe(48);
    expect(summary.quizzes).toBe(48);
    expect(summary.exercises).toBe(264);
    expect(summary.vocabulary_items).toBeGreaterThanOrEqual(250);
    expect(summary.exercise_types).toEqual({
      multiple_choice: 60,
      matching: 48,
      sentence_arrangement: 48,
      fill_blank: 48,
      translation: 60,
    });
    expect(summary.audio_available).toBe(false);
  });

  it("rejects duplicate lesson ids or invalid structure", () => {
    const broken = structuredClone(learningCourses);
    broken[0].units[0].lessons[1].id = broken[0].units[0].lessons[0].id;
    expect(() => validateLearningPreview(broken)).toThrow();
  });
});

describe("answer normalization and sanitization", () => {
  it("normalizes casing, diacritics, punctuation, and whitespace", () => {
    expect(normalizeAnswerText("  Hatur   Nuhun! ")).toBe("hatur nuhun");
    expect(normalizeAnswerText("Baa kaba?")).toBe("baa kaba");
    expect(normalizeAnswerText("Om Swastiastu.")).toBe("om swastiastu");
  });

  it("strips every answer key and grading explanation from all 5 exercise types", () => {
    expect(firstLessonExercises).toHaveLength(5);

    for (const exercise of firstLessonExercises) {
      const sanitized = sanitizeExerciseForClient(exercise);
      const serialized = JSON.stringify(sanitized);
      expect(serialized).not.toContain("correct_index");
      expect(serialized).not.toContain("accepted_answers");
      expect(serialized).not.toContain("accepted_sentences");
      expect(serialized).not.toContain("explanation");
      if (sanitized.type === "matching") {
        expect(sanitized.left_items.length).toBeGreaterThanOrEqual(3);
        expect(sanitized.right_items.length).toBe(sanitized.left_items.length);
        expect(serialized).not.toContain('"pairs"');
      }
      if (sanitized.type === "sentence_arrangement") {
        expect(sanitized.tokens.length).toBeGreaterThanOrEqual(2);
      }
    }
  });
});

describe("server-side grading across all 5 exercise types", () => {
  const mcq = firstLessonExercises.find((e) => e.type === "multiple_choice")!;
  const matching = firstLessonExercises.find((e) => e.type === "matching")!;
  const arrange = firstLessonExercises.find(
    (e) => e.type === "sentence_arrangement",
  )!;
  const fill = firstLessonExercises.find((e) => e.type === "fill_blank")!;
  const translate = firstLessonExercises.find((e) => e.type === "translation")!;

  it("grades multiple_choice accurately", () => {
    if (mcq.type !== "multiple_choice") throw new Error("Expected mcq");
    const ok = gradeExercise(mcq, {
      type: "multiple_choice",
      selected_index: mcq.correct_index,
    });
    expect(ok.correct).toBe(true);
    expect(ok.explanation).toBe(mcq.explanation);

    const wrong = gradeExercise(mcq, {
      type: "multiple_choice",
      selected_index: (mcq.correct_index + 1) % mcq.options.length,
    });
    expect(wrong.correct).toBe(false);
  });

  it("grades matching exercises and rejects duplicate or swapped pairs", () => {
    if (matching.type !== "matching") throw new Error("Expected matching");
    const correctPairs = matching.pairs.map((pair) => ({
      left_id: pair.left_id,
      right_id: pair.right_id,
    }));
    expect(
      gradeExercise(matching, {
        type: "matching",
        pairs: correctPairs,
      }).correct,
    ).toBe(true);

    const swappedPairs = matching.pairs.map((pair, idx) => ({
      left_id: pair.left_id,
      right_id: matching.pairs[(idx + 1) % matching.pairs.length].right_id,
    }));
    expect(
      gradeExercise(matching, {
        type: "matching",
        pairs: swappedPairs,
      }).correct,
    ).toBe(false);

    const duplicateRight = matching.pairs.map((pair) => ({
      left_id: pair.left_id,
      right_id: matching.pairs[0].right_id,
    }));
    expect(
      gradeExercise(matching, {
        type: "matching",
        pairs: duplicateRight,
      }).correct,
    ).toBe(false);
  });

  it("grades sentence_arrangement with normalization and rejects wrong order", () => {
    if (arrange.type !== "sentence_arrangement") {
      throw new Error("Expected sentence_arrangement");
    }
    const tokens = arrange.accepted_sentences[0];
    expect(
      gradeExercise(arrange, {
        type: "sentence_arrangement",
        tokens,
      }).correct,
    ).toBe(true);

    expect(
      gradeExercise(arrange, {
        type: "sentence_arrangement",
        tokens: [...tokens].reverse(),
      }).correct,
    ).toBe(false);
  });

  it("grades fill_blank and translation with case and punctuation variants", () => {
    if (fill.type !== "fill_blank") throw new Error("Expected fill_blank");
    if (translate.type !== "translation") {
      throw new Error("Expected translation");
    }
    expect(
      gradeExercise(fill, {
        type: "fill_blank",
        text: `  ${fill.accepted_answers[0].toUpperCase()}! `,
      }).correct,
    ).toBe(true);
    expect(
      gradeExercise(fill, {
        type: "fill_blank",
        text: "jawaban salah",
      }).correct,
    ).toBe(false);

    expect(
      gradeExercise(translate, {
        type: "translation",
        text: `${translate.accepted_answers[0]}...`,
      }).correct,
    ).toBe(true);
  });

  it("accepts near-match fill_blank answers (e.g. punten -> Hapunten) with a helpful note", () => {
    const sampleFill: StoredExercise = {
      id: "near-match-fill",
      type: "fill_blank",
      language_code: "su",
      prompt: "Lengkapi kalimat permintaan maaf.",
      sentence_before: "",
      sentence_after: ", abdi telat.",
      translation_hint: "Maaf, saya terlambat.",
      display_answer: "Hapunten",
      accepted_answers: ["Hapunten"],
      explanation: "'Hapunten' adalah bentuk halus untuk meminta maaf.",
    };

    const nearResult = gradeExercise(sampleFill, {
      type: "fill_blank",
      text: "punten",
    });
    expect(nearResult.correct).toBe(true);
    expect(nearResult.near_match).toBe(true);
    expect(nearResult.note).toContain("Hapunten");

    const typoResult = gradeExercise(sampleFill, {
      type: "fill_blank",
      text: "hapuntn",
    });
    expect(typoResult.correct).toBe(true);
    expect(typoResult.near_match).toBe(true);

    const wrongResult = gradeExercise(sampleFill, {
      type: "fill_blank",
      text: "wilujeng",
    });
    expect(wrongResult.correct).toBe(false);
    expect(wrongResult.near_match).toBeUndefined();
  });

  it("calculates quiz score and pass/fail threshold accurately", () => {
    const perfectAnswers = firstLessonExercises.map((ex) => {
      switch (ex.type) {
        case "multiple_choice":
          return {
            exercise_id: ex.id,
            answer: {
              type: "multiple_choice" as const,
              selected_index: ex.correct_index,
            },
          };
        case "matching":
          return {
            exercise_id: ex.id,
            answer: {
              type: "matching" as const,
              pairs: ex.pairs.map((p) => ({
                left_id: p.left_id,
                right_id: p.right_id,
              })),
            },
          };
        case "sentence_arrangement":
          return {
            exercise_id: ex.id,
            answer: {
              type: "sentence_arrangement" as const,
              tokens: ex.accepted_sentences[0],
            },
          };
        case "fill_blank":
          return {
            exercise_id: ex.id,
            answer: {
              type: "fill_blank" as const,
              text: ex.accepted_answers[0],
            },
          };
        case "translation":
          return {
            exercise_id: ex.id,
            answer: {
              type: "translation" as const,
              text: ex.accepted_answers[0],
            },
          };
      }
    });

    const full = gradeQuizSubmission(firstLessonExercises, 60, perfectAnswers);
    expect(full.score).toBe(100);
    expect(full.passed).toBe(true);
    expect(full.correct_count).toBe(5);

    const partial = gradeQuizSubmission(
      firstLessonExercises,
      60,
      perfectAnswers.slice(0, 2),
    );
    expect(partial.score).toBe(40);
    expect(partial.passed).toBe(false);
    expect(partial.correct_count).toBe(2);
  });
});

describe("progression locking, XP anti-duplication, and WIB streak", () => {
  const lessons = [
    {
      id: "l1",
      sort_order: 1,
      unit_number: 1,
      quiz_id: "q1",
      passing_score: 60,
    },
    {
      id: "l2",
      sort_order: 2,
      unit_number: 1,
      quiz_id: "q2",
      passing_score: 60,
    },
    {
      id: "l3",
      sort_order: 3,
      unit_number: 1,
      quiz_id: "q3",
      passing_score: 60,
    },
    {
      id: "l4",
      sort_order: 4,
      unit_number: 2,
      quiz_id: "q4",
      passing_score: 60,
    },
  ];

  it("unlocks only the first lesson initially and guards against division by zero", () => {
    const empty = computeCourseProgression([], new Map());
    expect(empty.progressPercent).toBe(0);
    expect(empty.nextLessonId).toBeNull();

    const initial = computeCourseProgression(lessons, new Map());
    expect(initial.enrolled).toBe(false);
    expect(initial.progressPercent).toBe(0);
    expect(initial.states.get("l1")).toBe("available");
    expect(initial.states.get("l2")).toBe("locked");
    expect(initial.states.get("l3")).toBe("locked");
    expect(initial.nextLessonId).toBe("l1");
  });

  it("unlocks next lesson upon completion and allows repeating completed lessons", () => {
    const progress = new Map([
      [
        "l1",
        {
          lesson_id: "l1",
          status: "completed" as const,
          completed_at: "2026-12-16T03:00:00Z",
        },
      ],
    ]);
    const state = computeCourseProgression(lessons, progress);
    expect(state.enrolled).toBe(true);
    expect(state.completedLessons).toBe(1);
    expect(state.progressPercent).toBe(25);
    expect(state.states.get("l1")).toBe("completed");
    expect(state.states.get("l2")).toBe("available");
    expect(state.states.get("l3")).toBe("locked");
    expect(state.nextLessonId).toBe("l2");
  });

  it("derives XP idempotently without duplicating rewards on repeated attempts", () => {
    const progressRows = [
      {
        lesson_id: "l1",
        status: "completed" as const,
        completed_at: "2026-12-16T02:00:00Z",
      },
      {
        lesson_id: "l2",
        status: "completed" as const,
        completed_at: "2026-12-16T02:10:00Z",
      },
      {
        lesson_id: "l3",
        status: "completed" as const,
        completed_at: "2026-12-16T02:20:00Z",
      },
    ];
    const attemptRows = [
      { quiz_id: "q1", score: 100, completed_at: "2026-12-16T02:00:00Z" },
      { quiz_id: "q1", score: 100, completed_at: "2026-12-16T02:05:00Z" },
      { quiz_id: "q2", score: 80, completed_at: "2026-12-16T02:10:00Z" },
      { quiz_id: "q3", score: 100, completed_at: "2026-12-16T02:20:00Z" },
    ];
    const stats = computeGamificationStats({
      courses: [{ id: "c1", lessons }],
      progressRows,
      attemptRows,
      now: new Date("2026-12-16T05:00:00Z"),
    });
    const expectedXp =
      3 * LESSON_COMPLETION_XP +
      1 * UNIT_COMPLETION_BONUS_XP +
      2 * PERFECT_QUIZ_BONUS_XP;
    expect(stats.total_xp).toBe(expectedXp);
    expect(stats.completed_lessons).toBe(3);
    expect(stats.completed_units).toBe(1);
    expect(stats.perfect_lessons).toBe(2);
    expect(
      stats.achievements.find((a) => a.id === "first_lesson")?.unlocked,
    ).toBe(true);
    expect(
      stats.achievements.find((a) => a.id === "unit_master")?.unlocked,
    ).toBe(true);
    expect(
      stats.achievements.find((a) => a.id === "perfect_score")?.unlocked,
    ).toBe(true);
  });

  it("computes Asia/Jakarta WIB streak across midnight boundaries and missed days", () => {
    expect(toJakartaDateKey("2026-12-15T16:59:59Z")).toBe("2026-12-15");
    expect(toJakartaDateKey("2026-12-15T17:00:01Z")).toBe("2026-12-16");

    const midnightConsecutive = computeStreak(
      ["2026-12-15T16:59:59Z", "2026-12-15T17:00:01Z", "2026-12-16T04:00:00Z"],
      new Date("2026-12-16T06:00:00Z"),
    );
    expect(midnightConsecutive.current_streak).toBe(2);
    expect(midnightConsecutive.longest_streak).toBe(2);
    expect(midnightConsecutive.active_days).toBe(2);
    expect(midnightConsecutive.learned_today).toBe(true);

    const broken = computeStreak(
      ["2026-12-10T05:00:00Z", "2026-12-11T05:00:00Z", "2026-12-12T05:00:00Z"],
      new Date("2026-12-16T05:00:00Z"),
    );
    expect(broken.current_streak).toBe(0);
    expect(broken.longest_streak).toBe(3);
    expect(broken.learned_today).toBe(false);
  });
});
