import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { URL } from "node:url";

export const LEARNING_EXERCISE_TYPES = [
  "multiple_choice",
  "matching",
  "sentence_arrangement",
  "fill_blank",
  "translation",
];

export function learningId(kind, key) {
  const hash = createHash("sha256")
    .update(`warisan/phase-7.7/learning/v1/${kind}/${key}`)
    .digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-8${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

function secureUrl(value) {
  const url = URL.parse(value);
  return url?.protocol === "https:" && !url.username && !url.password;
}

function norm(value) {
  return value.trim().toLocaleLowerCase("id").replace(/\s+/gu, " ");
}

function validateExercise(exercise, languageCode, seenExerciseIds) {
  assert.ok(
    exercise.id && !seenExerciseIds.has(exercise.id),
    "Duplicate or missing exercise id: " + exercise.id,
  );
  seenExerciseIds.add(exercise.id);
  assert.ok(
    LEARNING_EXERCISE_TYPES.includes(exercise.type),
    "Unsupported exercise type: " + exercise.type,
  );
  assert.ok(exercise.prompt?.trim(), "Missing exercise prompt: " + exercise.id);
  assert.ok(
    exercise.explanation?.trim(),
    "Missing exercise explanation: " + exercise.id,
  );
  assert.equal(exercise.language_code, languageCode);

  if (exercise.type === "multiple_choice") {
    assert.ok(
      Array.isArray(exercise.options) && exercise.options.length >= 3,
      "Expected at least 3 options: " + exercise.id,
    );
    const normalized = exercise.options.map(norm);
    assert.equal(
      new Set(normalized).size,
      exercise.options.length,
      "Duplicate options in " + exercise.id,
    );
    assert.ok(
      Number.isInteger(exercise.correct_index) &&
        exercise.correct_index >= 0 &&
        exercise.correct_index < exercise.options.length,
      "Invalid correct_index in " + exercise.id,
    );
  } else if (exercise.type === "matching") {
    assert.ok(
      Array.isArray(exercise.pairs) && exercise.pairs.length >= 3,
      "Expected at least 3 matching pairs: " + exercise.id,
    );
    const leftIds = new Set();
    const rightIds = new Set();
    const lefts = new Set();
    const rights = new Set();
    for (const pair of exercise.pairs) {
      assert.ok(pair.left_id && !leftIds.has(pair.left_id));
      assert.ok(pair.right_id && !rightIds.has(pair.right_id));
      assert.ok(pair.left?.trim() && !lefts.has(norm(pair.left)));
      assert.ok(pair.right?.trim() && !rights.has(norm(pair.right)));
      leftIds.add(pair.left_id);
      rightIds.add(pair.right_id);
      lefts.add(norm(pair.left));
      rights.add(norm(pair.right));
    }
  } else if (exercise.type === "sentence_arrangement") {
    assert.ok(
      Array.isArray(exercise.tokens) && exercise.tokens.length >= 2,
      "Expected at least 2 tokens: " + exercise.id,
    );
    assert.ok(
      Array.isArray(exercise.accepted_sentences) &&
        exercise.accepted_sentences.length >= 1,
      "Expected accepted_sentences: " + exercise.id,
    );
    const sortedTokens = [...exercise.tokens].map(norm).sort();
    for (const sentence of exercise.accepted_sentences) {
      assert.deepEqual(
        [...sentence].map(norm).sort(),
        sortedTokens,
        "Accepted sentence tokens mismatch in " + exercise.id,
      );
    }
  } else if (exercise.type === "fill_blank") {
    assert.ok(
      typeof exercise.sentence_before === "string" &&
        typeof exercise.sentence_after === "string" &&
        (exercise.sentence_before.trim() || exercise.sentence_after.trim()),
      "Missing fill_blank sentence parts: " + exercise.id,
    );
    assert.ok(
      exercise.display_answer?.trim() &&
        Array.isArray(exercise.accepted_answers) &&
        exercise.accepted_answers.length >= 1,
      "Missing fill_blank accepted answers: " + exercise.id,
    );
  } else if (exercise.type === "translation") {
    assert.ok(
      exercise.source_text?.trim() &&
        ["regional_to_id", "id_to_regional"].includes(exercise.direction),
      "Invalid translation fields: " + exercise.id,
    );
    assert.ok(
      exercise.display_answer?.trim() &&
        Array.isArray(exercise.accepted_answers) &&
        exercise.accepted_answers.length >= 1,
      "Missing translation accepted answers: " + exercise.id,
    );
  }
}

export function validateLearningPreview(courses) {
  assert.ok(
    Array.isArray(courses) && courses.length === 4,
    "Expected 4 courses",
  );
  const seenSlugs = new Set();
  const seenCourseIds = new Set();
  const seenLessonIds = new Set();
  const seenQuizIds = new Set();
  const seenExerciseIds = new Set();
  const sourceUrls = new Set();
  const exerciseTypeCounts = Object.fromEntries(
    LEARNING_EXERCISE_TYPES.map((type) => [type, 0]),
  );

  let totalUnits = 0;
  let totalLessons = 0;
  let totalVocab = 0;
  let totalExercises = 0;

  for (const course of courses) {
    assert.match(course.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(
      !seenSlugs.has(course.slug),
      "Duplicate course slug: " + course.slug,
    );
    seenSlugs.add(course.slug);

    assert.match(
      course.id,
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    assert.ok(!seenCourseIds.has(course.id));
    seenCourseIds.add(course.id);

    assert.match(
      course.culture_id,
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    assert.ok(
      ["beginner", "intermediate", "advanced"].includes(course.difficulty),
    );
    assert.ok(course.title.trim() && course.title.length <= 255);
    assert.ok(course.description.trim());
    assert.ok(
      course.language.code && course.language.name && course.language.region,
    );
    assert.ok(course.language.variant && course.language.register);
    assert.ok(course.sources.length >= 1);
    for (const source of course.sources) {
      assert.ok(
        source.title.trim() && source.publisher.trim() && secureUrl(source.url),
      );
      sourceUrls.add(source.url);
    }

    assert.equal(course.units.length, 4, "Expected 4 units for " + course.slug);
    totalUnits += course.units.length;

    const sortOrders = new Set();
    for (const unit of course.units) {
      assert.ok(
        unit.number >= 1 &&
          unit.number <= 4 &&
          unit.title.trim() &&
          /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(unit.slug ?? ""),
        `Invalid unit metadata in ${course.slug} unit ${unit.number}`,
      );
      assert.equal(
        unit.lessons.length,
        3,
        `Expected 3 lessons in ${course.slug} unit ${unit.number}`,
      );

      for (const lesson of unit.lessons) {
        assert.ok(!seenLessonIds.has(lesson.id));
        seenLessonIds.add(lesson.id);
        assert.ok(!seenQuizIds.has(lesson.quiz_id));
        seenQuizIds.add(lesson.quiz_id);
        assert.ok(
          Number.isInteger(lesson.sort_order) &&
            lesson.sort_order >= 1 &&
            !sortOrders.has(lesson.sort_order),
          "Duplicate or invalid sort_order in " + course.slug,
        );
        sortOrders.add(lesson.sort_order);
        assert.ok(lesson.title.trim() && lesson.title.length <= 255);
        assert.ok(lesson.content.objective.trim());
        assert.ok(lesson.content.vocabulary.length >= 3);
        totalVocab += lesson.content.vocabulary.length;
        for (const item of lesson.content.vocabulary) {
          assert.ok(
            item.term.trim() &&
              item.meaning.trim() &&
              item.register.trim() &&
              item.example.trim() &&
              item.example_translation.trim(),
          );
        }
        assert.equal(
          lesson.quiz.passing_score,
          60,
          "Expected consistent passing_score 60 in " + lesson.id,
        );
        assert.ok(
          lesson.quiz.exercises.length >= 5 &&
            lesson.quiz.exercises.length <= 10,
          "Expected 5 to 10 exercises in " + lesson.id,
        );
        for (const exercise of lesson.quiz.exercises) {
          validateExercise(exercise, course.language.code, seenExerciseIds);
          exerciseTypeCounts[exercise.type] += 1;
          totalExercises += 1;
        }
        totalLessons += 1;
      }
    }
  }

  return {
    languages: courses.length,
    units: totalUnits,
    lessons: totalLessons,
    quizzes: seenQuizIds.size,
    vocabulary_items: totalVocab,
    exercises: totalExercises,
    exercise_types: exerciseTypeCounts,
    unique_sources: sourceUrls.size,
    audio_available: false,
  };
}
