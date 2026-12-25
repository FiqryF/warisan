import type {
  ExerciseGradeResult,
  PublicExercise,
  StoredExercise,
  SubmittedAnswer,
} from "./schemas";

// DD-015: Server-authoritative XP & progression constants.
export const LESSON_COMPLETION_XP = 20;
export const UNIT_COMPLETION_BONUS_XP = 30;
export const PERFECT_QUIZ_BONUS_XP = 10;
export const LEARNING_TIMEZONE = "Asia/Jakarta";

export type LessonLockState =
  "locked" | "available" | "in_progress" | "completed";

export function normalizeAnswerText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .normalize("NFC")
    .toLocaleLowerCase("id")
    .replace(/[.,!?;:"'“”‘’()]/gu, " ")
    .replace(/-/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j += 1) prev[j] = curr[j];
  }
  return prev[b.length];
}

function isNearMatchText(
  normalizedSubmitted: string,
  normalizedCandidate: string,
): boolean {
  if (normalizedSubmitted.length < 3 || normalizedCandidate.length < 3) {
    return false;
  }
  if (normalizedSubmitted === normalizedCandidate) return false;

  // 1. Small typo tolerance via Levenshtein distance.
  const maxDist =
    normalizedCandidate.length >= 8
      ? Math.min(2, Math.floor(normalizedCandidate.length * 0.25))
      : normalizedCandidate.length >= 4
        ? 1
        : 0;
  if (
    maxDist > 0 &&
    levenshteinDistance(normalizedSubmitted, normalizedCandidate) <= maxDist
  ) {
    return true;
  }

  // 2. Common regional root / short-form match (e.g. "punten" vs "hapunten", "nuhun" vs "hatur nuhun").
  if (
    normalizedSubmitted.length >= 4 &&
    normalizedCandidate.includes(normalizedSubmitted) &&
    normalizedSubmitted.length / normalizedCandidate.length >= 0.6
  ) {
    return true;
  }
  if (
    normalizedCandidate.length >= 4 &&
    normalizedSubmitted.includes(normalizedCandidate) &&
    normalizedCandidate.length / normalizedSubmitted.length >= 0.6
  ) {
    return true;
  }

  return false;
}

function deterministicOrder<T>(items: readonly T[], seed: string): T[] {
  const scored = items.map((item, index) => {
    let hash = 2166136261;
    const key = `${seed}:${index}`;
    for (let i = 0; i < key.length; i += 1) {
      hash ^= key.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return { item, key: hash >>> 0, index };
  });
  scored.sort((a, b) => a.key - b.key || a.index - b.index);
  return scored.map(({ item }) => item);
}

export function sanitizeExerciseForClient(
  exercise: StoredExercise,
): PublicExercise {
  switch (exercise.type) {
    case "multiple_choice":
      return {
        id: exercise.id,
        type: "multiple_choice",
        language_code: exercise.language_code,
        prompt: exercise.prompt,
        expression: exercise.expression ?? null,
        options: [...exercise.options],
        register_note: exercise.register_note ?? null,
      };
    case "matching": {
      const left_items = exercise.pairs.map((pair) => ({
        id: pair.left_id,
        text: pair.left,
      }));
      const right_items = deterministicOrder(
        exercise.pairs.map((pair) => ({
          id: pair.right_id,
          text: pair.right,
        })),
        exercise.id + ":right",
      );
      return {
        id: exercise.id,
        type: "matching",
        language_code: exercise.language_code,
        prompt: exercise.prompt,
        left_items,
        right_items,
      };
    }
    case "sentence_arrangement":
      return {
        id: exercise.id,
        type: "sentence_arrangement",
        language_code: exercise.language_code,
        prompt: exercise.prompt,
        translation_hint: exercise.translation_hint,
        tokens: deterministicOrder(exercise.tokens, exercise.id + ":tokens"),
      };
    case "fill_blank":
      return {
        id: exercise.id,
        type: "fill_blank",
        language_code: exercise.language_code,
        prompt: exercise.prompt,
        sentence_before: exercise.sentence_before,
        sentence_after: exercise.sentence_after,
        translation_hint: exercise.translation_hint,
      };
    case "translation":
      return {
        id: exercise.id,
        type: "translation",
        language_code: exercise.language_code,
        prompt: exercise.prompt,
        source_text: exercise.source_text,
        direction: exercise.direction,
      };
  }
}

export function gradeExercise(
  exercise: StoredExercise,
  submitted: SubmittedAnswer | undefined,
): ExerciseGradeResult {
  if (!submitted || submitted.type !== exercise.type) {
    return {
      exercise_id: exercise.id,
      type: exercise.type,
      correct: false,
      accepted_answer: formatAcceptedAnswer(exercise),
      explanation: exercise.explanation,
    };
  }

  let correct = false;
  let nearMatch = false;
  switch (exercise.type) {
    case "multiple_choice":
      correct =
        submitted.type === "multiple_choice" &&
        submitted.selected_index === exercise.correct_index;
      break;
    case "matching": {
      if (
        submitted.type === "matching" &&
        submitted.pairs.length === exercise.pairs.length
      ) {
        const expected = new Map(
          exercise.pairs.map((pair) => [pair.left_id, pair.right_id]),
        );
        const seenLeft = new Set<string>();
        const seenRight = new Set<string>();
        correct = submitted.pairs.every((pair) => {
          if (seenLeft.has(pair.left_id) || seenRight.has(pair.right_id)) {
            return false;
          }
          seenLeft.add(pair.left_id);
          seenRight.add(pair.right_id);
          return expected.get(pair.left_id) === pair.right_id;
        });
      }
      break;
    }
    case "sentence_arrangement": {
      if (submitted.type === "sentence_arrangement") {
        const normalizedSubmitted = normalizeAnswerText(
          submitted.tokens.join(" "),
        );
        correct = exercise.accepted_sentences.some(
          (sentence) =>
            normalizeAnswerText(sentence.join(" ")) === normalizedSubmitted,
        );
      }
      break;
    }
    case "fill_blank": {
      if (submitted.type === "fill_blank") {
        const normalizedSubmitted = normalizeAnswerText(submitted.text);
        const exact = exercise.accepted_answers.some(
          (candidate) => normalizeAnswerText(candidate) === normalizedSubmitted,
        );
        if (exact) {
          correct = true;
        } else if (
          exercise.accepted_answers.some((candidate) =>
            isNearMatchText(
              normalizedSubmitted,
              normalizeAnswerText(candidate),
            ),
          )
        ) {
          correct = true;
          nearMatch = true;
        }
      }
      break;
    }
    case "translation": {
      if (submitted.type === "translation") {
        const normalizedSubmitted = normalizeAnswerText(submitted.text);
        const exact = exercise.accepted_answers.some(
          (candidate) => normalizeAnswerText(candidate) === normalizedSubmitted,
        );
        if (exact) {
          correct = true;
        } else if (
          exercise.accepted_answers.some((candidate) =>
            isNearMatchText(
              normalizedSubmitted,
              normalizeAnswerText(candidate),
            ),
          )
        ) {
          correct = true;
          nearMatch = true;
        }
      }
      break;
    }
  }

  const acceptedAnswer = formatAcceptedAnswer(exercise);
  return {
    exercise_id: exercise.id,
    type: exercise.type,
    correct,
    ...(nearMatch
      ? {
          near_match: true,
          note: `Jawabanmu mendekati tepat dan tetap dihitung benar! Perhatikan bentuk baku: "${acceptedAnswer}".`,
        }
      : {}),
    accepted_answer: acceptedAnswer,
    explanation: exercise.explanation,
  };
}

export function formatAcceptedAnswer(exercise: StoredExercise): string {
  switch (exercise.type) {
    case "multiple_choice":
      return exercise.options[exercise.correct_index] ?? "";
    case "matching":
      return exercise.pairs
        .map((pair) => `${pair.left} = ${pair.right}`)
        .join(" · ");
    case "sentence_arrangement":
      return exercise.accepted_sentences[0]?.join(" ") ?? "";
    case "fill_blank":
    case "translation":
      return exercise.display_answer;
  }
}

export function gradeQuizSubmission(
  exercises: readonly StoredExercise[],
  passingScore: number,
  answers: ReadonlyArray<{ exercise_id: string; answer: SubmittedAnswer }>,
) {
  const answerByExercise = new Map<string, SubmittedAnswer>();
  for (const entry of answers) {
    answerByExercise.set(entry.exercise_id, entry.answer);
  }
  const results = exercises.map((exercise) =>
    gradeExercise(exercise, answerByExercise.get(exercise.id)),
  );
  const correctCount = results.filter((item) => item.correct).length;
  const totalCount = exercises.length;
  const score =
    totalCount > 0 ? Math.round((correctCount / totalCount) * 10000) / 100 : 0;
  return {
    correct_count: correctCount,
    total_count: totalCount,
    score,
    passing_score: passingScore,
    passed: score >= passingScore,
    results,
  };
}

export function computeCourseProgression(
  orderedLessons: ReadonlyArray<{
    id: string;
    sort_order: number;
    unit_number: number;
  }>,
  progressByLesson: ReadonlyMap<
    string,
    { status: string; completed_at: string | null }
  >,
) {
  const sorted = [...orderedLessons].sort(
    (a, b) => a.sort_order - b.sort_order,
  );
  const states = new Map<string, LessonLockState>();
  let previousCompleted = true;
  let completedLessons = 0;
  let nextLessonId: string | null = null;
  const unitLessons = new Map<number, { total: number; completed: number }>();

  for (const lesson of sorted) {
    const progress = progressByLesson.get(lesson.id);
    const isCompleted = progress?.status === "completed";
    let state: LessonLockState;
    if (isCompleted) {
      state = "completed";
      completedLessons += 1;
    } else if (previousCompleted) {
      state = progress?.status === "in_progress" ? "in_progress" : "available";
      if (!nextLessonId) nextLessonId = lesson.id;
    } else {
      state = "locked";
    }
    states.set(lesson.id, state);
    previousCompleted = isCompleted;

    const unit = unitLessons.get(lesson.unit_number) ?? {
      total: 0,
      completed: 0,
    };
    unit.total += 1;
    if (isCompleted) unit.completed += 1;
    unitLessons.set(lesson.unit_number, unit);
  }

  let completedUnits = 0;
  for (const unit of unitLessons.values()) {
    if (unit.total > 0 && unit.completed === unit.total) completedUnits += 1;
  }

  const totalLessons = sorted.length;
  const progressPercent =
    totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  return {
    states,
    completedLessons,
    totalLessons,
    completedUnits,
    totalUnits: unitLessons.size,
    progressPercent,
    nextLessonId,
    enrolled: sorted.some((lesson) => progressByLesson.has(lesson.id)),
  };
}

const jakartaDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: LEARNING_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function toJakartaDateKey(timestamp: string | Date): string {
  const date = typeof timestamp === "string" ? new Date(timestamp) : timestamp;
  return jakartaDateFormatter.format(date);
}

function previousDayKey(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const utc = Date.UTC(year, month - 1, day - 1);
  return new Date(utc).toISOString().slice(0, 10);
}

export function computeStreak(
  qualifyingTimestamps: readonly string[],
  now: Date = new Date(),
) {
  const uniqueDays = [
    ...new Set(qualifyingTimestamps.map((ts) => toJakartaDateKey(ts))),
  ].sort();

  const today = toJakartaDateKey(now);
  const yesterday = previousDayKey(today);
  const daySet = new Set(uniqueDays);
  const learnedToday = daySet.has(today);

  let currentStreak = 0;
  let cursor = learnedToday ? today : daySet.has(yesterday) ? yesterday : null;
  while (cursor && daySet.has(cursor)) {
    currentStreak += 1;
    cursor = previousDayKey(cursor);
  }

  let longestStreak = 0;
  let run = 0;
  let prev: string | null = null;
  for (const day of uniqueDays) {
    if (prev && previousDayKey(day) === prev) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prev = day;
  }

  return {
    current_streak: currentStreak,
    longest_streak: longestStreak,
    learned_today: learnedToday,
    active_days: uniqueDays.length,
    timezone: LEARNING_TIMEZONE,
  };
}

export function computeGamificationStats(params: {
  courses: ReadonlyArray<{
    id: string;
    lessons: ReadonlyArray<{
      id: string;
      sort_order: number;
      unit_number: number;
      quiz_id: string | null;
      passing_score: number;
    }>;
  }>;
  progressRows: ReadonlyArray<{
    lesson_id: string;
    status: string;
    completed_at: string | null;
  }>;
  attemptRows: ReadonlyArray<{
    quiz_id: string;
    score: number;
    completed_at: string;
  }>;
  now?: Date;
}) {
  const progressByLesson = new Map(
    params.progressRows.map((row) => [row.lesson_id, row]),
  );
  const bestScoreByQuiz = new Map<string, number>();
  const passingScoreByQuiz = new Map<string, number>();
  for (const course of params.courses) {
    for (const lesson of course.lessons) {
      if (lesson.quiz_id) {
        passingScoreByQuiz.set(lesson.quiz_id, lesson.passing_score);
      }
    }
  }

  const qualifyingTimestamps: string[] = [];
  for (const row of params.progressRows) {
    if (row.status === "completed" && row.completed_at) {
      qualifyingTimestamps.push(row.completed_at);
    }
  }
  for (const attempt of params.attemptRows) {
    const score = Number(attempt.score);
    const prev = bestScoreByQuiz.get(attempt.quiz_id) ?? -1;
    if (score > prev) bestScoreByQuiz.set(attempt.quiz_id, score);
    const passing = passingScoreByQuiz.get(attempt.quiz_id) ?? 60;
    if (score >= passing) {
      qualifyingTimestamps.push(attempt.completed_at);
    }
  }

  let completedLessonsTotal = 0;
  let completedUnitsTotal = 0;
  let perfectLessonsTotal = 0;
  let enrolledLanguages = 0;

  for (const course of params.courses) {
    const progression = computeCourseProgression(
      course.lessons,
      progressByLesson,
    );
    completedLessonsTotal += progression.completedLessons;
    completedUnitsTotal += progression.completedUnits;
    if (progression.enrolled) enrolledLanguages += 1;

    for (const lesson of course.lessons) {
      if (
        progressByLesson.get(lesson.id)?.status === "completed" &&
        lesson.quiz_id &&
        (bestScoreByQuiz.get(lesson.quiz_id) ?? 0) >= 100
      ) {
        perfectLessonsTotal += 1;
      }
    }
  }

  const totalXp =
    completedLessonsTotal * LESSON_COMPLETION_XP +
    completedUnitsTotal * UNIT_COMPLETION_BONUS_XP +
    perfectLessonsTotal * PERFECT_QUIZ_BONUS_XP;

  const streak = computeStreak(qualifyingTimestamps, params.now);

  const achievements = [
    {
      id: "first_lesson",
      title: "Langkah Pertama",
      description: "Menyelesaikan pelajaran bahasa daerah pertama.",
      unlocked: completedLessonsTotal >= 1,
      current: Math.min(completedLessonsTotal, 1),
      target: 1,
      unit_label: "pelajaran",
      progress_percent: Math.min(
        100,
        Math.round((completedLessonsTotal / 1) * 100),
      ),
    },
    {
      id: "unit_master",
      title: "Penuntasan Unit",
      description: "Menyelesaikan seluruh pelajaran dalam 1 unit.",
      unlocked: completedUnitsTotal >= 1,
      current: Math.min(completedUnitsTotal, 1),
      target: 1,
      unit_label: "unit",
      progress_percent: Math.min(
        100,
        Math.round((completedUnitsTotal / 1) * 100),
      ),
    },
    {
      id: "perfect_score",
      title: "Nilai Sempurna",
      description: "Meraih skor 100% pada satu sesi latihan.",
      unlocked: perfectLessonsTotal >= 1,
      current: Math.min(perfectLessonsTotal, 1),
      target: 1,
      unit_label: "latihan",
      progress_percent: Math.min(
        100,
        Math.round((perfectLessonsTotal / 1) * 100),
      ),
    },
    {
      id: "streak_3",
      title: "Konsisten 3 Hari",
      description: "Belajar aktif selama 3 hari berturut-turut (WIB).",
      unlocked: streak.longest_streak >= 3,
      current: Math.min(streak.longest_streak, 3),
      target: 3,
      unit_label: "hari",
      progress_percent: Math.min(
        100,
        Math.round((streak.longest_streak / 3) * 100),
      ),
    },
    {
      id: "multi_language",
      title: "Penjelajah Bahasa",
      description: "Memulai pembelajaran pada 2 bahasa daerah atau lebih.",
      unlocked: enrolledLanguages >= 2,
      current: Math.min(enrolledLanguages, 2),
      target: 2,
      unit_label: "bahasa",
      progress_percent: Math.min(
        100,
        Math.round((enrolledLanguages / 2) * 100),
      ),
    },
  ];

  return {
    total_xp: totalXp,
    completed_lessons: completedLessonsTotal,
    completed_units: completedUnitsTotal,
    perfect_lessons: perfectLessonsTotal,
    enrolled_languages: enrolledLanguages,
    streak,
    achievements,
    xp_policy: {
      lesson_completion: LESSON_COMPLETION_XP,
      unit_completion_bonus: UNIT_COMPLETION_BONUS_XP,
      perfect_quiz_bonus: PERFECT_QUIZ_BONUS_XP,
    },
  };
}
