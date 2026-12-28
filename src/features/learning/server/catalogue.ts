import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { parseSupabasePublicEnv } from "@/config/public-env";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/database.generated";
import {
  computeCourseProgression,
  computeGamificationStats,
  gradeExercise,
  gradeQuizSubmission,
  LESSON_COMPLETION_XP,
  PERFECT_QUIZ_BONUS_XP,
  sanitizeExerciseForClient,
  UNIT_COMPLETION_BONUS_XP,
  type LessonLockState,
} from "../engine";
import {
  lessonContentSchema,
  quizQuestionsPayloadSchema,
  uuidSchema,
  type CheckExerciseInput,
  type LanguageMeta,
  type LessonContent,
  type PublicLandingLanguageItem,
  type SubmitQuizAttemptInput,
} from "../schemas";

function publicLearningClient() {
  const { url, key } = parseSupabasePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  return createClient<Database>(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export type PublishedLessonRecord = {
  id: string;
  course_id: string;
  title: string;
  sort_order: number;
  content: LessonContent;
  quiz_id: string | null;
  quiz_version: number | null;
  passing_score: number;
};

export type PublishedCourseRecord = {
  id: string;
  culture_id: string;
  culture_slug: string;
  culture_name: string;
  title: string;
  description: string | null;
  difficulty: string;
  language: LanguageMeta;
  sources: LessonContent["sources"];
  lessons: PublishedLessonRecord[];
  units: Array<{
    number: number;
    slug: string;
    title: string;
    summary: string;
    lessons: PublishedLessonRecord[];
  }>;
};

const LANGUAGE_ORDER = new Map([
  ["sunda", 0],
  ["jawa", 1],
  ["minang", 2],
  ["bali", 3],
]);

async function loadQuizMetaMap(
  client: SupabaseClient<Database>,
  lessonIds: readonly string[],
) {
  const map = new Map<
    string,
    { id: string; version: number; passing_score: number }
  >();
  if (!lessonIds.length) return map;
  const { data, error } = await client
    .from("quizzes")
    .select("id,lesson_id,version,passing_score,status")
    .eq("status", "published")
    .in("lesson_id", [...lessonIds])
    .order("version", { ascending: false })
    .limit(200);
  if (error) throw error;
  for (const row of data) {
    if (!map.has(row.lesson_id)) {
      map.set(row.lesson_id, {
        id: row.id,
        version: row.version,
        passing_score: Number(row.passing_score),
      });
    }
  }
  return map;
}

export async function listPublishedCourses(
  authClient?: SupabaseClient<Database>,
): Promise<PublishedCourseRecord[]> {
  const client = authClient ?? publicLearningClient();
  const { data, error } = await client
    .from("courses")
    .select(
      "id,culture_id,title,description,difficulty,status,culture:cultures!inner(slug,name),lessons:lessons(id,course_id,title,sort_order,content,status)",
    )
    .eq("status", "published")
    .eq("lessons.status", "published")
    .order("sort_order", { referencedTable: "lessons", ascending: true })
    .order("title")
    .limit(50);
  if (error) throw error;

  const allLessonIds = data.flatMap((course) =>
    course.lessons.map((lesson) => lesson.id),
  );
  // Note: quizzes RLS requires authenticated role; public callers get quiz_id: null cleanly.
  const quizMap = authClient
    ? await loadQuizMetaMap(authClient, allLessonIds)
    : new Map<string, { id: string; version: number; passing_score: number }>();

  const courses: PublishedCourseRecord[] = [];
  for (const row of data) {
    const parsedLessons: PublishedLessonRecord[] = [];
    for (const rawLesson of row.lessons) {
      const parsed = lessonContentSchema.safeParse(rawLesson.content);
      if (!parsed.success) continue;
      const quiz = quizMap.get(rawLesson.id);
      parsedLessons.push({
        id: rawLesson.id,
        course_id: rawLesson.course_id,
        title: rawLesson.title,
        sort_order: rawLesson.sort_order,
        content: parsed.data,
        quiz_id: quiz?.id ?? null,
        quiz_version: quiz?.version ?? null,
        passing_score: quiz?.passing_score ?? 60,
      });
    }
    if (!parsedLessons.length) continue;
    parsedLessons.sort((a, b) => a.sort_order - b.sort_order);

    const first = parsedLessons[0].content;
    const unitsMap = new Map<
      number,
      {
        number: number;
        slug: string;
        title: string;
        summary: string;
        lessons: PublishedLessonRecord[];
      }
    >();
    for (const lesson of parsedLessons) {
      const u = lesson.content.unit;
      const existing = unitsMap.get(u.number) ?? {
        number: u.number,
        slug: u.slug,
        title: u.title,
        summary: u.summary,
        lessons: [],
      };
      existing.lessons.push(lesson);
      unitsMap.set(u.number, existing);
    }

    courses.push({
      id: row.id,
      culture_id: row.culture_id,
      culture_slug: row.culture.slug,
      culture_name: row.culture.name,
      title: row.title,
      description: row.description,
      difficulty: row.difficulty,
      language: first.language,
      sources: first.sources,
      lessons: parsedLessons,
      units: [...unitsMap.values()].sort((a, b) => a.number - b.number),
    });
  }

  courses.sort((a, b) => {
    const orderA = LANGUAGE_ORDER.get(a.language.slug) ?? 99;
    const orderB = LANGUAGE_ORDER.get(b.language.slug) ?? 99;
    return orderA - orderB || a.title.localeCompare(b.title, "id");
  });
  return courses;
}

export async function readPublishedCourse(
  courseIdOrSlug: string,
  authClient?: SupabaseClient<Database>,
) {
  const courses = await listPublishedCourses(authClient);
  const isUuid = uuidSchema.safeParse(courseIdOrSlug).success;
  return (
    courses.find((course) =>
      isUuid
        ? course.id === courseIdOrSlug
        : course.language.slug === courseIdOrSlug,
    ) ?? null
  );
}

export type { PublicLandingLanguageItem };

const DISTRACTORS: Record<string, [string, string]> = {
  "Terima kasih": ["Selamat pagi", "Sampai jumpa"],
  Permisi: ["Terima kasih", "Selamat pagi"],
  "Selamat pagi": ["Permisi", "Terima kasih"],
  "Apa kabar?": ["Sampai jumpa", "Selamat pagi"],
  "Apa kabar": ["Sampai jumpa", "Selamat pagi"],
};

function buildSampleOptions(
  meaning: string,
  index: number,
): { options: [string, string, string]; correct: number } {
  const [d1, d2] = DISTRACTORS[meaning] ?? ["Selamat malam", "Sampai jumpa"];
  if (index === 0) {
    return { options: [d1, meaning, d2], correct: 1 };
  }
  return { options: [meaning, d1, d2], correct: 0 };
}

const readCachedPublicLandingLanguages = unstable_cache(
  async () => {
    const courses = await listPublishedCourses();
    const items: PublicLandingLanguageItem[] = [];
    for (const course of courses) {
      const firstLesson = course.lessons[0];
      if (!firstLesson || firstLesson.content.vocabulary.length < 2) continue;
      const [v1, v2] = firstLesson.content.vocabulary;
      // Preserve verified sample distractors without ever reading private quizzes.questions.
      const q1 =
        course.language.slug === "jawa"
          ? {
              word: v1.term,
              options: ["Sampai jumpa", "Selamat pagi", v1.meaning] as [
                string,
                string,
                string,
              ],
              correct: 2,
            }
          : course.language.slug === "bali"
            ? {
                word: v1.term,
                options: ["Selamat jalan", "Maafkan saya", v1.meaning] as [
                  string,
                  string,
                  string,
                ],
                correct: 2,
              }
            : course.language.slug === "minang"
              ? {
                  word: v1.term,
                  options: ["Permisi", v1.meaning, "Apa kabar"] as [
                    string,
                    string,
                    string,
                  ],
                  correct: 1,
                }
              : { word: v1.term, ...buildSampleOptions(v1.meaning, 0) };
      const q2 =
        course.language.slug === "bali"
          ? {
              word: v2.term,
              options: [v2.meaning, "Permisi", "Selamat malam"] as [
                string,
                string,
                string,
              ],
              correct: 0,
            }
          : {
              word: v2.term,
              ...buildSampleOptions(v2.meaning.replace(/\?$/u, ""), 1),
            };
      items.push({
        lessonId: firstLesson.id,
        slug: course.language.slug,
        label: course.language.name.replace(/^Bahasa\s+/u, ""),
        lang: course.language.code,
        region: course.language.region,
        description:
          course.description?.trim() ||
          `Pelajari kosakata sehari-hari, sapaan santun, dan percakapan dasar ${course.language.name}.`,
        lessonCount: course.lessons.length,
        syllables: v1.syllables,
        example: v1.example,
        translation: v1.example_translation,
        register: v1.register,
        exercises: [q1, q2],
      });
    }
    return { items, unavailable: false };
  },
  [
    "public-landing-languages-v1",
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "supabase-unconfigured",
  ],
  { revalidate: 300, tags: ["public-learning"] },
);

export const readPublicLandingLanguages = cache(async () => {
  try {
    return await readCachedPublicLandingLanguages();
  } catch {
    return { items: [] as PublicLandingLanguageItem[], unavailable: true };
  }
});

export async function readUserLearningOverview(
  requestClient: SupabaseClient<Database>,
  userId: string,
) {
  const [courses, progressResult, attemptsResult] = await Promise.all([
    listPublishedCourses(requestClient),
    requestClient
      .from("learning_progress")
      .select("id,lesson_id,status,completed_at,updated_at")
      .eq("user_id", userId)
      .limit(500),
    requestClient
      .from("quiz_attempts")
      .select("id,quiz_id,quiz_version,score,completed_at,created_at")
      .eq("user_id", userId)
      .order("completed_at", { ascending: false })
      .limit(50),
  ]);
  if (progressResult.error) throw progressResult.error;
  if (attemptsResult.error) throw attemptsResult.error;

  const progressRows = progressResult.data;
  const attemptRows = attemptsResult.data.map((row) => ({
    ...row,
    score: Number(row.score),
  }));

  const progressByLesson = new Map(
    progressRows.map((row) => [row.lesson_id, row]),
  );

  const lessonByQuiz = new Map<
    string,
    {
      course_id: string;
      language_slug: string;
      language_name: string;
      lesson_id: string;
      lesson_title: string;
      unit_title: string;
      passing_score: number;
    }
  >();

  for (const course of courses) {
    for (const lesson of course.lessons) {
      if (lesson.quiz_id) {
        lessonByQuiz.set(lesson.quiz_id, {
          course_id: course.id,
          language_slug: course.language.slug,
          language_name: course.language.name,
          lesson_id: lesson.id,
          lesson_title: lesson.title,
          unit_title: lesson.content.unit.title,
          passing_score: lesson.passing_score,
        });
      }
    }
  }

  const gamification = computeGamificationStats({
    courses: courses.map((course) => ({
      id: course.id,
      lessons: course.lessons.map((lesson) => ({
        id: lesson.id,
        sort_order: lesson.sort_order,
        unit_number: lesson.content.unit.number,
        quiz_id: lesson.quiz_id,
        passing_score: lesson.passing_score,
      })),
    })),
    progressRows,
    attemptRows,
  });

  const courseSummaries = courses.map((course) => {
    const progression = computeCourseProgression(
      course.lessons.map((lesson) => ({
        id: lesson.id,
        sort_order: lesson.sort_order,
        unit_number: lesson.content.unit.number,
      })),
      progressByLesson,
    );
    const lastUpdated = course.lessons
      .map((lesson) => progressByLesson.get(lesson.id)?.updated_at ?? "")
      .filter(Boolean)
      .sort()
      .at(-1);
    const nextLesson = course.lessons.find(
      (lesson) => lesson.id === progression.nextLessonId,
    );
    return {
      id: course.id,
      slug: course.language.slug,
      title: course.title,
      description: course.description,
      difficulty: course.difficulty,
      culture_id: course.culture_id,
      culture_slug: course.culture_slug,
      culture_name: course.culture_name,
      language: course.language,
      enrolled: progression.enrolled,
      completed_lessons: progression.completedLessons,
      total_lessons: progression.totalLessons,
      completed_units: progression.completedUnits,
      total_units: progression.totalUnits,
      progress_percent: progression.progressPercent,
      next_lesson_id: progression.nextLessonId,
      next_lesson_title: nextLesson?.title ?? null,
      last_activity_at: lastUpdated ?? null,
    };
  });

  const activeCourse =
    [...courseSummaries]
      .filter((course) => course.enrolled)
      .sort((a, b) =>
        (b.last_activity_at ?? "").localeCompare(a.last_activity_at ?? ""),
      )[0] ?? null;

  const history = attemptRows.slice(0, 20).map((attempt) => {
    const meta = lessonByQuiz.get(attempt.quiz_id);
    const passed = attempt.score >= (meta?.passing_score ?? 60);
    return {
      attempt_id: attempt.id,
      quiz_id: attempt.quiz_id,
      quiz_version: attempt.quiz_version,
      score: attempt.score,
      passed,
      completed_at: attempt.completed_at,
      course_id: meta?.course_id ?? null,
      language_slug: meta?.language_slug ?? null,
      language_name: meta?.language_name ?? "Bahasa Daerah",
      lesson_id: meta?.lesson_id ?? null,
      lesson_title: meta?.lesson_title ?? "Pelajaran",
      unit_title: meta?.unit_title ?? null,
    };
  });

  return {
    courses: courseSummaries,
    active_course: activeCourse,
    gamification,
    history,
  };
}

export async function readUserCoursePath(
  requestClient: SupabaseClient<Database>,
  userId: string,
  courseIdOrSlug: string,
) {
  const course = await readPublishedCourse(courseIdOrSlug, requestClient);
  if (!course) return null;

  const lessonIds = course.lessons.map((lesson) => lesson.id);
  const quizIds = course.lessons
    .map((lesson) => lesson.quiz_id)
    .filter((id): id is string => Boolean(id));

  const [progressResult, attemptsResult] = await Promise.all([
    requestClient
      .from("learning_progress")
      .select("id,lesson_id,status,completed_at,updated_at")
      .eq("user_id", userId)
      .in("lesson_id", lessonIds),
    quizIds.length
      ? requestClient
          .from("quiz_attempts")
          .select("id,quiz_id,score,completed_at")
          .eq("user_id", userId)
          .in("quiz_id", quizIds)
          .order("completed_at", { ascending: false })
          .limit(100)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (progressResult.error) throw progressResult.error;
  if (attemptsResult.error) throw attemptsResult.error;

  const progressByLesson = new Map(
    progressResult.data.map((row) => [row.lesson_id, row]),
  );
  const statsByQuiz = new Map<
    string,
    { best_score: number; attempts_count: number; last_attempt_at: string }
  >();
  for (const row of attemptsResult.data) {
    const score = Number(row.score);
    const current = statsByQuiz.get(row.quiz_id);
    if (!current) {
      statsByQuiz.set(row.quiz_id, {
        best_score: score,
        attempts_count: 1,
        last_attempt_at: row.completed_at,
      });
    } else {
      current.best_score = Math.max(current.best_score, score);
      current.attempts_count += 1;
    }
  }

  const progression = computeCourseProgression(
    course.lessons.map((lesson) => ({
      id: lesson.id,
      sort_order: lesson.sort_order,
      unit_number: lesson.content.unit.number,
    })),
    progressByLesson,
  );

  const units = course.units.map((unit) => {
    const unitLessons = unit.lessons.map((lesson) => {
      const state: LessonLockState =
        progression.states.get(lesson.id) ?? "locked";
      const quizStat = lesson.quiz_id ? statsByQuiz.get(lesson.quiz_id) : null;
      return {
        id: lesson.id,
        title: lesson.title,
        sort_order: lesson.sort_order,
        lesson_number: lesson.content.lesson_number,
        objective: lesson.content.objective,
        estimated_minutes: lesson.content.estimated_minutes,
        xp_reward: lesson.content.xp_reward,
        vocabulary_count: lesson.content.vocabulary.length,
        quiz_id: lesson.quiz_id,
        passing_score: lesson.passing_score,
        state,
        completed_at: progressByLesson.get(lesson.id)?.completed_at ?? null,
        best_score: quizStat?.best_score ?? null,
        attempts_count: quizStat?.attempts_count ?? 0,
      };
    });
    const completedCount = unitLessons.filter(
      (item) => item.state === "completed",
    ).length;
    return {
      number: unit.number,
      slug: unit.slug,
      title: unit.title,
      summary: unit.summary,
      completed_lessons: completedCount,
      total_lessons: unitLessons.length,
      completed:
        unitLessons.length > 0 && completedCount === unitLessons.length,
      lessons: unitLessons,
    };
  });

  return {
    id: course.id,
    slug: course.language.slug,
    title: course.title,
    description: course.description,
    difficulty: course.difficulty,
    culture_id: course.culture_id,
    culture_slug: course.culture_slug,
    culture_name: course.culture_name,
    language: course.language,
    sources: course.sources,
    enrolled: progression.enrolled,
    completed_lessons: progression.completedLessons,
    total_lessons: progression.totalLessons,
    completed_units: progression.completedUnits,
    total_units: progression.totalUnits,
    progress_percent: progression.progressPercent,
    next_lesson_id: progression.nextLessonId,
    units,
  };
}

async function resolveLessonAccess(
  requestClient: SupabaseClient<Database>,
  userId: string,
  lessonId: string,
) {
  const { data: lessonRow, error } = await requestClient
    .from("lessons")
    .select("id,course_id,title,sort_order,content,status")
    .eq("id", lessonId)
    .eq("status", "published")
    .maybeSingle();
  if (error) throw error;
  if (!lessonRow) return null;

  const course = await readPublishedCourse(lessonRow.course_id, requestClient);
  if (!course) return null;

  const lesson = course.lessons.find((item) => item.id === lessonId);
  if (!lesson) return null;

  const { data: progressRows, error: progressError } = await requestClient
    .from("learning_progress")
    .select("id,lesson_id,status,completed_at,updated_at")
    .eq("user_id", userId)
    .in(
      "lesson_id",
      course.lessons.map((item) => item.id),
    );
  if (progressError) throw progressError;

  const progressByLesson = new Map(
    progressRows.map((row) => [row.lesson_id, row]),
  );
  const progression = computeCourseProgression(
    course.lessons.map((item) => ({
      id: item.id,
      sort_order: item.sort_order,
      unit_number: item.content.unit.number,
    })),
    progressByLesson,
  );
  const state = progression.states.get(lessonId) ?? "locked";
  const index = course.lessons.findIndex((item) => item.id === lessonId);
  const previousLesson = index > 0 ? course.lessons[index - 1] : null;
  const nextLesson =
    index >= 0 && index + 1 < course.lessons.length
      ? course.lessons[index + 1]
      : null;

  return {
    course,
    lesson,
    state,
    progressByLesson,
    progression,
    previousLesson,
    nextLesson,
  };
}

export async function readPublicLesson(lessonId: string) {
  const client = publicLearningClient();
  const { data, error } = await client
    .from("lessons")
    .select("id,course_id,title,sort_order,content,status")
    .eq("id", lessonId)
    .eq("status", "published")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const parsed = lessonContentSchema.safeParse(data.content);
  if (!parsed.success) return null;
  return {
    id: data.id,
    course_id: data.course_id,
    title: data.title,
    sort_order: data.sort_order,
    content: parsed.data,
  };
}

export async function readLessonForUser(
  requestClient: SupabaseClient<Database>,
  userId: string,
  lessonId: string,
) {
  const resolved = await resolveLessonAccess(requestClient, userId, lessonId);
  if (!resolved) return { kind: "not_found" as const };
  if (resolved.state === "locked") {
    return {
      kind: "locked" as const,
      course_slug: resolved.course.language.slug,
      course_title: resolved.course.title,
      required_lesson_id: resolved.previousLesson?.id ?? null,
      required_lesson_title: resolved.previousLesson?.title ?? null,
    };
  }

  let recentAttempts: Array<{
    id: string;
    quiz_version: number;
    score: number;
    passed: boolean;
    completed_at: string;
  }> = [];

  if (resolved.lesson.quiz_id) {
    const { data: attempts, error } = await requestClient
      .from("quiz_attempts")
      .select("id,quiz_version,score,completed_at")
      .eq("user_id", userId)
      .eq("quiz_id", resolved.lesson.quiz_id)
      .order("completed_at", { ascending: false })
      .limit(10);
    if (error) throw error;
    recentAttempts = attempts.map((attempt) => {
      const score = Number(attempt.score);
      return {
        id: attempt.id,
        quiz_version: attempt.quiz_version,
        score,
        passed: score >= resolved.lesson.passing_score,
        completed_at: attempt.completed_at,
      };
    });
  }

  return {
    kind: "ok" as const,
    course: {
      id: resolved.course.id,
      slug: resolved.course.language.slug,
      title: resolved.course.title,
      language: resolved.course.language,
    },
    lesson: {
      id: resolved.lesson.id,
      title: resolved.lesson.title,
      sort_order: resolved.lesson.sort_order,
      content: resolved.lesson.content,
      state: resolved.state,
      completed_at:
        resolved.progressByLesson.get(lessonId)?.completed_at ?? null,
    },
    quiz: resolved.lesson.quiz_id
      ? {
          id: resolved.lesson.quiz_id,
          version: resolved.lesson.quiz_version ?? 1,
          passing_score: resolved.lesson.passing_score,
        }
      : null,
    recent_attempts: recentAttempts,
    next_lesson: resolved.nextLesson
      ? {
          id: resolved.nextLesson.id,
          title: resolved.nextLesson.title,
          unlocked: resolved.state === "completed",
        }
      : null,
  };
}

export async function updateLessonProgressForUser(
  requestClient: SupabaseClient<Database>,
  userId: string,
  lessonId: string,
  status: "not_started" | "in_progress" | "completed",
) {
  const resolved = await resolveLessonAccess(requestClient, userId, lessonId);
  if (!resolved) return { kind: "not_found" as const };
  if (resolved.state === "locked") {
    return {
      kind: "locked" as const,
      message: "Selesaikan pelajaran sebelumnya untuk membuka pelajaran ini.",
    };
  }
  if (status === "completed" && resolved.lesson.quiz_id) {
    return {
      kind: "quiz_required" as const,
      message:
        "Penyelesaian pelajaran diverifikasi melalui hasil latihan yang lulus di server.",
    };
  }
  const existing = resolved.progressByLesson.get(lessonId);
  // Never downgrade an already completed lesson back to in_progress or not_started.
  if (existing?.status === "completed" && status !== "completed") {
    return {
      kind: "ok" as const,
      data: {
        lesson_id: lessonId,
        status: "completed" as const,
        completed_at: existing.completed_at,
      },
    };
  }

  const completedAt = status === "completed" ? new Date().toISOString() : null;
  if (existing) {
    const { data, error } = await requestClient
      .from("learning_progress")
      .update({ status, completed_at: completedAt })
      .eq("id", existing.id)
      .select("lesson_id,status,completed_at")
      .single();
    if (error) throw error;
    return { kind: "ok" as const, data };
  }

  const { data, error } = await requestClient
    .from("learning_progress")
    .insert({
      user_id: userId,
      lesson_id: lessonId,
      status,
      completed_at: completedAt,
    })
    .select("lesson_id,status,completed_at")
    .single();
  if (error) throw error;
  return { kind: "ok" as const, data };
}

async function readPublishedQuizServerOnly(quizId: string) {
  const admin = createPrivilegedSupabaseClient();
  const { data, error } = await admin
    .from("quizzes")
    .select("id,lesson_id,questions,passing_score,version,status")
    .eq("id", quizId)
    .eq("status", "published")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const parsed = quizQuestionsPayloadSchema.safeParse(data.questions);
  if (!parsed.success) {
    throw new Error("Invalid stored quiz payload for " + quizId);
  }
  return {
    id: data.id,
    lesson_id: data.lesson_id,
    version: data.version,
    passing_score: Number(data.passing_score),
    exercises: parsed.data.exercises,
  };
}

export async function readQuizForUser(
  requestClient: SupabaseClient<Database>,
  userId: string,
  quizId: string,
) {
  const quiz = await readPublishedQuizServerOnly(quizId);
  if (!quiz) return { kind: "not_found" as const };

  const resolved = await resolveLessonAccess(
    requestClient,
    userId,
    quiz.lesson_id,
  );
  if (!resolved) return { kind: "not_found" as const };
  if (resolved.state === "locked") {
    return {
      kind: "locked" as const,
      message: "Selesaikan pelajaran sebelumnya sebelum membuka latihan ini.",
    };
  }

  return {
    kind: "ok" as const,
    data: {
      id: quiz.id,
      lesson_id: quiz.lesson_id,
      lesson_title: resolved.lesson.title,
      course_id: resolved.course.id,
      course_slug: resolved.course.language.slug,
      course_title: resolved.course.title,
      version: quiz.version,
      passing_score: quiz.passing_score,
      total_exercises: quiz.exercises.length,
      exercises: quiz.exercises.map(sanitizeExerciseForClient),
    },
  };
}

export async function checkSingleExerciseForUser(
  requestClient: SupabaseClient<Database>,
  userId: string,
  quizId: string,
  input: CheckExerciseInput,
) {
  const quiz = await readPublishedQuizServerOnly(quizId);
  if (!quiz) return { kind: "not_found" as const };
  if (quiz.version !== input.quiz_version) {
    return {
      kind: "version_mismatch" as const,
      message: "Versi latihan telah diperbarui. Muat ulang halaman pelajaran.",
    };
  }

  const resolved = await resolveLessonAccess(
    requestClient,
    userId,
    quiz.lesson_id,
  );
  if (!resolved) return { kind: "not_found" as const };
  if (resolved.state === "locked") {
    return {
      kind: "locked" as const,
      message: "Pelajaran ini masih terkunci.",
    };
  }

  const exercise = quiz.exercises.find((item) => item.id === input.exercise_id);
  if (!exercise) {
    return {
      kind: "invalid_exercise" as const,
      message: "Soal tidak ditemukan pada latihan ini.",
    };
  }

  return {
    kind: "ok" as const,
    data: gradeExercise(exercise, input.answer),
  };
}

export async function submitQuizAttemptForUser(
  requestClient: SupabaseClient<Database>,
  userId: string,
  quizId: string,
  input: SubmitQuizAttemptInput,
) {
  const quiz = await readPublishedQuizServerOnly(quizId);
  if (!quiz) return { kind: "not_found" as const };
  if (quiz.version !== input.quiz_version) {
    return {
      kind: "version_mismatch" as const,
      message: "Versi latihan telah diperbarui. Muat ulang halaman pelajaran.",
    };
  }

  const resolved = await resolveLessonAccess(
    requestClient,
    userId,
    quiz.lesson_id,
  );
  if (!resolved) return { kind: "not_found" as const };
  if (resolved.state === "locked") {
    return {
      kind: "locked" as const,
      message: "Selesaikan pelajaran sebelumnya terlebih dahulu.",
    };
  }

  const validExerciseIds = new Set(quiz.exercises.map((item) => item.id));
  const seenSubmitted = new Set<string>();
  for (const entry of input.answers) {
    if (
      !validExerciseIds.has(entry.exercise_id) ||
      seenSubmitted.has(entry.exercise_id)
    ) {
      return {
        kind: "invalid_answers" as const,
        message: "Daftar jawaban tidak cocok dengan soal latihan.",
      };
    }
    seenSubmitted.add(entry.exercise_id);
  }
  if (seenSubmitted.size !== quiz.exercises.length) {
    return {
      kind: "invalid_answers" as const,
      message: "Jawab seluruh soal latihan sebelum mengirim hasil.",
    };
  }

  const admin = createPrivilegedSupabaseClient();

  // Optional idempotency check: prevent duplicate submissions on double-click/retry.
  if (input.idempotency_key) {
    const { data: recent, error: recentError } = await admin
      .from("quiz_attempts")
      .select("id,quiz_version,answers,score,completed_at")
      .eq("user_id", userId)
      .eq("quiz_id", quizId)
      .order("completed_at", { ascending: false })
      .limit(10);
    if (recentError) throw recentError;
    const matched = recent.find((row) => {
      if (
        typeof row.answers === "object" &&
        row.answers !== null &&
        !Array.isArray(row.answers) &&
        "idempotency_key" in row.answers
      ) {
        return row.answers.idempotency_key === input.idempotency_key;
      }
      return false;
    });
    if (matched) {
      const priorSubmissions =
        typeof matched.answers === "object" &&
        matched.answers !== null &&
        !Array.isArray(matched.answers) &&
        "submissions" in matched.answers
          ? matched.answers.submissions
          : null;
      if (JSON.stringify(priorSubmissions) !== JSON.stringify(input.answers)) {
        return {
          kind: "idempotency_conflict" as const,
          message:
            "Kunci idempotensi sudah dipakai untuk jawaban yang berbeda.",
        };
      }
      const graded = gradeQuizSubmission(
        quiz.exercises,
        quiz.passing_score,
        input.answers,
      );
      const overview = await readUserLearningOverview(requestClient, userId);
      return {
        kind: "ok" as const,
        duplicate: true,
        data: {
          attempt_id: matched.id,
          quiz_id: quizId,
          quiz_version: matched.quiz_version,
          score: Number(matched.score),
          passing_score: quiz.passing_score,
          passed: Number(matched.score) >= quiz.passing_score,
          correct_count: graded.correct_count,
          total_count: graded.total_count,
          completed_at: matched.completed_at,
          xp_awarded: 0,
          total_xp: overview.gamification.total_xp,
          streak: overview.gamification.streak,
          lesson_status:
            resolved.progressByLesson.get(quiz.lesson_id)?.status ??
            "in_progress",
          next_lesson_id: resolved.nextLesson?.id ?? null,
          next_lesson_title: resolved.nextLesson?.title ?? null,
          next_lesson_unlocked:
            resolved.progressByLesson.get(quiz.lesson_id)?.status ===
            "completed",
          results: graded.results,
        },
      };
    }
  }

  // Snapshot pre-submission completion & best score to compute accurate xp_awarded delta.
  const priorProgress = resolved.progressByLesson.get(quiz.lesson_id);
  const wasCompleted = priorProgress?.status === "completed";
  const currentUnitNumber = resolved.lesson.content.unit.number;
  const unitLessons = resolved.course.lessons.filter(
    (item) => item.content.unit.number === currentUnitNumber,
  );
  const unitWasCompleted = unitLessons.every(
    (item) => resolved.progressByLesson.get(item.id)?.status === "completed",
  );

  const { data: priorAttempts, error: priorAttemptsError } = await requestClient
    .from("quiz_attempts")
    .select("score")
    .eq("user_id", userId)
    .eq("quiz_id", quizId)
    .limit(50);
  if (priorAttemptsError) throw priorAttemptsError;
  const hadPerfect = priorAttempts.some((row) => Number(row.score) >= 100);

  const graded = gradeQuizSubmission(
    quiz.exercises,
    quiz.passing_score,
    input.answers,
  );
  const completedAt = new Date().toISOString();

  // Trigger guard_quiz_attempt populates immutable quiz_snapshot from published quizzes.questions.
  const { data: insertedAttempt, error: insertError } = await admin
    .from("quiz_attempts")
    .insert({
      quiz_id: quizId,
      user_id: userId,
      quiz_version: quiz.version,
      quiz_snapshot: {},
      answers: {
        idempotency_key: input.idempotency_key ?? null,
        submissions: input.answers,
      },
      score: graded.score,
      completed_at: completedAt,
    })
    .select("id,quiz_version,score,completed_at")
    .single();
  if (insertError) throw insertError;

  const nextStatus =
    wasCompleted || graded.passed ? "completed" : "in_progress";
  const nextCompletedAt =
    nextStatus === "completed"
      ? (priorProgress?.completed_at ?? completedAt)
      : null;

  if (priorProgress) {
    if (priorProgress.status !== nextStatus) {
      const { error: updateError } = await requestClient
        .from("learning_progress")
        .update({ status: nextStatus, completed_at: nextCompletedAt })
        .eq("id", priorProgress.id);
      if (updateError) throw updateError;
    }
  } else {
    const { error: progressInsertError } = await requestClient
      .from("learning_progress")
      .insert({
        user_id: userId,
        lesson_id: quiz.lesson_id,
        status: nextStatus,
        completed_at: nextCompletedAt,
      });
    // Handle concurrent first-attempt race gracefully via unique(user_id, lesson_id).
    if (progressInsertError && progressInsertError.code !== "23505") {
      throw progressInsertError;
    }
    if (progressInsertError?.code === "23505" && nextStatus === "completed") {
      const { error: raceUpdateError } = await requestClient
        .from("learning_progress")
        .update({ status: "completed", completed_at: nextCompletedAt })
        .eq("user_id", userId)
        .eq("lesson_id", quiz.lesson_id);
      if (raceUpdateError) throw raceUpdateError;
    }
  }

  let xpAwarded = 0;
  if (graded.passed && !wasCompleted) {
    xpAwarded += LESSON_COMPLETION_XP;
    const unitNowCompleted = unitLessons.every(
      (item) =>
        item.id === quiz.lesson_id ||
        resolved.progressByLesson.get(item.id)?.status === "completed",
    );
    if (unitNowCompleted && !unitWasCompleted) {
      xpAwarded += UNIT_COMPLETION_BONUS_XP;
    }
  }
  if (graded.score >= 100 && !hadPerfect && nextStatus === "completed") {
    xpAwarded += PERFECT_QUIZ_BONUS_XP;
  }

  const overview = await readUserLearningOverview(requestClient, userId);

  return {
    kind: "ok" as const,
    duplicate: false,
    data: {
      attempt_id: insertedAttempt.id,
      quiz_id: quizId,
      quiz_version: insertedAttempt.quiz_version,
      score: Number(insertedAttempt.score),
      passing_score: quiz.passing_score,
      passed: graded.passed,
      correct_count: graded.correct_count,
      total_count: graded.total_count,
      completed_at: insertedAttempt.completed_at,
      xp_awarded: xpAwarded,
      total_xp: overview.gamification.total_xp,
      streak: overview.gamification.streak,
      lesson_status: nextStatus,
      next_lesson_id: resolved.nextLesson?.id ?? null,
      next_lesson_title: resolved.nextLesson?.title ?? null,
      next_lesson_unlocked: nextStatus === "completed",
      results: graded.results,
    },
  };
}
