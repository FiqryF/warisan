import { randomUUID } from "node:crypto";
import { Buffer } from "node:buffer";
import { records as cultureRecords } from "../../supabase/seed/culture-preview.mjs";
import { previewId } from "../../supabase/seed/validate-culture-preview.mjs";
import { learningCourses } from "../../supabase/seed/learning-preview.mjs";

const SERVICE_KEY = "sb_secret_playwright_fixture";

const cultureById = new Map(
  cultureRecords.map((record) => {
    const id = previewId("culture", record.slug);
    return [id, { id, slug: record.slug, name: record.name }];
  }),
);

const fixtureCourses = [];
const fixtureLessons = [];
const fixtureQuizzes = [];

for (const course of learningCourses) {
  const culture = cultureById.get(course.culture_id);
  const courseLessons = [];

  for (const unit of course.units) {
    for (const lesson of unit.lessons) {
      const lessonRow = {
        id: lesson.id,
        course_id: course.id,
        title: lesson.title,
        sort_order: lesson.sort_order,
        status: "published",
        content: {
          schema_version: 1,
          language: course.language,
          unit: {
            number: unit.number,
            slug: unit.slug,
            title: unit.title,
            summary: unit.summary,
          },
          lesson_number: lesson.lesson_number,
          ...lesson.content,
          sources: course.sources,
          audio_available: false,
          review_status: "editorial_reference_based",
        },
      };
      const quizRow = {
        id: lesson.quiz_id,
        lesson_id: lesson.id,
        version: 1,
        passing_score: lesson.quiz.passing_score,
        status: "published",
        questions: {
          schema_version: 1,
          exercises: lesson.quiz.exercises,
        },
      };
      courseLessons.push(lessonRow);
      fixtureLessons.push(lessonRow);
      fixtureQuizzes.push(quizRow);
    }
  }

  fixtureCourses.push({
    id: course.id,
    culture_id: course.culture_id,
    title: course.title,
    description: course.description,
    difficulty: course.difficulty,
    status: "published",
    culture: {
      slug: culture?.slug ?? course.slug,
      name: culture?.name ?? course.title,
    },
    lessons: courseLessons,
  });
}

// Stateful per-user stores for Playwright E2E sessions (isolated per user_id)
const progressRows = [];
const attemptRows = [];

function parseFilter(raw, prefix = "eq.") {
  return raw?.startsWith(prefix) ? raw.slice(prefix.length) : null;
}

function parseInFilter(raw) {
  if (!raw?.startsWith("in.(") || !raw.endsWith(")")) return null;
  return new Set(
    raw
      .slice(4, -1)
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  );
}

function readAuthRole(headers) {
  const apiKey = headers.get("apikey") ?? "";
  const auth = headers.get("authorization") ?? "";
  if (apiKey === SERVICE_KEY || auth === `Bearer ${SERVICE_KEY}`) {
    return { role: "service_role", userId: null };
  }
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const parts = token.split(".");
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(
        Buffer.from(parts[1], "base64url").toString("utf8"),
      );
      if (typeof payload.sub === "string" && payload.sub.length > 0) {
        return { role: "authenticated", userId: payload.sub };
      }
    } catch {
      return { role: "anon", userId: null };
    }
  }
  return { role: "anon", userId: null };
}

function readJsonBody(init) {
  const body = init?.body;
  if (body == null) return {};
  return JSON.parse(
    typeof body === "string" ? body : Buffer.from(body).toString("utf8"),
  );
}

function formatResponse(rows, headers, status = 200) {
  const accept = headers.get("accept") ?? "";
  const wantsObject = accept.includes("application/vnd.pgrst.object+json");
  if (wantsObject) {
    if (rows.length === 0) {
      return globalThis.Response.json(
        { code: "PGRST116", message: "0 rows" },
        { status: 406 },
      );
    }
    return globalThis.Response.json(rows[0], { status });
  }
  return globalThis.Response.json(rows, { status });
}

export function learningFixture(url, input, init) {
  const relation = url.pathname.split("/").at(-1);
  if (
    relation !== "courses" &&
    relation !== "lessons" &&
    relation !== "quizzes" &&
    relation !== "learning_progress" &&
    relation !== "quiz_attempts"
  ) {
    return undefined;
  }

  const headers = new globalThis.Headers(
    init?.headers ??
      (input instanceof globalThis.Request ? input.headers : undefined),
  );
  const method = (
    init?.method ?? (input instanceof globalThis.Request ? input.method : "GET")
  ).toUpperCase();
  const params = url.searchParams;
  const caller = readAuthRole(headers);

  if (relation === "courses" && method === "GET") {
    const statusFilter = parseFilter(params.get("status"));
    const idFilter = parseFilter(params.get("id"));
    const rows = fixtureCourses
      .filter((row) => !statusFilter || row.status === statusFilter)
      .filter((row) => !idFilter || row.id === idFilter)
      .sort((a, b) => a.title.localeCompare(b.title, "id"));
    return formatResponse(rows, headers);
  }

  if (relation === "lessons" && method === "GET") {
    const statusFilter = parseFilter(params.get("status"));
    const idFilter = parseFilter(params.get("id"));
    const courseFilter = parseFilter(params.get("course_id"));
    const rows = fixtureLessons
      .filter((row) => !statusFilter || row.status === statusFilter)
      .filter((row) => !idFilter || row.id === idFilter)
      .filter((row) => !courseFilter || row.course_id === courseFilter)
      .sort((a, b) => a.sort_order - b.sort_order);
    return formatResponse(rows, headers);
  }

  if (relation === "quizzes" && method === "GET") {
    if (caller.role === "anon") {
      return formatResponse([], headers);
    }
    const selectParam = params.get("select") ?? "";
    const asksQuestions = selectParam.includes("questions");
    if (asksQuestions && caller.role !== "service_role") {
      return globalThis.Response.json(
        {
          code: "42501",
          message: "permission denied for table quizzes",
        },
        { status: 403 },
      );
    }
    const statusFilter = parseFilter(params.get("status"));
    const idFilter = parseFilter(params.get("id"));
    const lessonIn = parseInFilter(params.get("lesson_id"));
    const rows = fixtureQuizzes
      .filter((row) => !statusFilter || row.status === statusFilter)
      .filter((row) => !idFilter || row.id === idFilter)
      .filter((row) => !lessonIn || lessonIn.has(row.lesson_id))
      .map((row) =>
        asksQuestions
          ? row
          : {
              id: row.id,
              lesson_id: row.lesson_id,
              version: row.version,
              passing_score: row.passing_score,
              status: row.status,
            },
      );
    return formatResponse(rows, headers);
  }

  if (relation === "learning_progress") {
    if (caller.role === "anon") {
      return globalThis.Response.json(
        { code: "42501", message: "permission denied" },
        { status: 401 },
      );
    }

    if (method === "GET") {
      const userIdFilter = parseFilter(params.get("user_id"));
      const lessonFilter = parseFilter(params.get("lesson_id"));
      const lessonIn = parseInFilter(params.get("lesson_id"));
      const rows = progressRows
        .filter((row) =>
          caller.role === "service_role" ? true : row.user_id === caller.userId,
        )
        .filter((row) => !userIdFilter || row.user_id === userIdFilter)
        .filter((row) => !lessonFilter || row.lesson_id === lessonFilter)
        .filter((row) => !lessonIn || lessonIn.has(row.lesson_id));
      return formatResponse(rows, headers);
    }

    if (method === "POST") {
      const body = readJsonBody(init);
      const ownerId =
        caller.role === "service_role" ? body.user_id : caller.userId;
      if (
        !ownerId ||
        (caller.role !== "service_role" && body.user_id !== ownerId)
      ) {
        return globalThis.Response.json(
          { code: "42501", message: "RLS policy violation" },
          { status: 403 },
        );
      }
      const existing = progressRows.find(
        (row) => row.user_id === ownerId && row.lesson_id === body.lesson_id,
      );
      if (existing) {
        return globalThis.Response.json(
          { code: "23505", message: "duplicate key value" },
          { status: 409 },
        );
      }
      const now = new Date().toISOString();
      const created = {
        id: randomUUID(),
        user_id: ownerId,
        lesson_id: body.lesson_id,
        status: body.status ?? "not_started",
        completed_at:
          body.status === "completed" ? (body.completed_at ?? now) : null,
        created_at: now,
        updated_at: now,
      };
      progressRows.push(created);
      return formatResponse([created], headers, 201);
    }

    if (method === "PATCH") {
      const body = readJsonBody(init);
      const idFilter = parseFilter(params.get("id"));
      const userIdFilter = parseFilter(params.get("user_id"));
      const lessonFilter = parseFilter(params.get("lesson_id"));
      const updated = [];
      const now = new Date().toISOString();
      for (const row of progressRows) {
        if (caller.role !== "service_role" && row.user_id !== caller.userId) {
          continue;
        }
        if (idFilter && row.id !== idFilter) continue;
        if (userIdFilter && row.user_id !== userIdFilter) continue;
        if (lessonFilter && row.lesson_id !== lessonFilter) continue;
        if (body.status !== undefined) row.status = body.status;
        if (body.completed_at !== undefined) {
          row.completed_at = body.completed_at;
        }
        row.updated_at = now;
        updated.push({ ...row });
      }
      return formatResponse(updated, headers, 200);
    }
  }

  if (relation === "quiz_attempts") {
    if (caller.role === "anon") {
      return globalThis.Response.json(
        { code: "42501", message: "permission denied" },
        { status: 401 },
      );
    }

    if (method === "GET") {
      const userIdFilter = parseFilter(params.get("user_id"));
      const quizFilter = parseFilter(params.get("quiz_id"));
      const quizIn = parseInFilter(params.get("quiz_id"));
      const limit = Number(params.get("limit") ?? 100);
      const rows = attemptRows
        .filter((row) =>
          caller.role === "service_role" ? true : row.user_id === caller.userId,
        )
        .filter((row) => !userIdFilter || row.user_id === userIdFilter)
        .filter((row) => !quizFilter || row.quiz_id === quizFilter)
        .filter((row) => !quizIn || quizIn.has(row.quiz_id))
        .sort((a, b) => b.completed_at.localeCompare(a.completed_at))
        .slice(0, limit);
      return formatResponse(rows, headers);
    }

    if (method === "POST") {
      if (caller.role !== "service_role") {
        return globalThis.Response.json(
          {
            code: "42501",
            message: "permission denied for table quiz_attempts",
          },
          { status: 403 },
        );
      }
      const body = readJsonBody(init);
      const quiz = fixtureQuizzes.find((item) => item.id === body.quiz_id);
      if (!quiz) {
        return globalThis.Response.json(
          { code: "23503", message: "quiz not found" },
          { status: 400 },
        );
      }
      const now = new Date().toISOString();
      const created = {
        id: randomUUID(),
        user_id: body.user_id,
        quiz_id: body.quiz_id,
        quiz_version: quiz.version,
        quiz_snapshot: quiz.questions,
        answers: body.answers,
        score: Number(body.score),
        completed_at: body.completed_at ?? now,
        created_at: now,
      };
      attemptRows.push(created);
      return formatResponse([created], headers, 201);
    }
  }

  return undefined;
}
