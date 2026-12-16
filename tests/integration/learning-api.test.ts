import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  checkExerciseInputSchema,
  submitQuizAttemptInputSchema,
  updateLessonProgressInputSchema,
} from "@/features/learning/schemas";

vi.mock("server-only", () => ({}));

const mocks = vi.hoisted(() => ({
  requireLearningAccount: vi.fn(),
  readLearningJsonBody: vi.fn(),
  readQuizForUser: vi.fn(),
  updateLessonProgressForUser: vi.fn(),
  submitQuizAttemptForUser: vi.fn(),
  readUserLearningOverview: vi.fn(),
  listPublishedCourses: vi.fn(),
}));

vi.mock("@/features/learning/server/api", async () => {
  const actual = await vi.importActual<
    typeof import("@/features/learning/server/api")
  >("@/features/learning/server/api");
  return {
    ...actual,
    requireLearningAccount: (...args: unknown[]) =>
      mocks.requireLearningAccount(...args),
    readLearningJsonBody: (...args: unknown[]) =>
      mocks.readLearningJsonBody(...args),
  };
});

vi.mock("@/features/learning/server/catalogue", () => ({
  listPublishedCourses: (...args: unknown[]) =>
    mocks.listPublishedCourses(...args),
  readQuizForUser: (...args: unknown[]) => mocks.readQuizForUser(...args),
  updateLessonProgressForUser: (...args: unknown[]) =>
    mocks.updateLessonProgressForUser(...args),
  submitQuizAttemptForUser: (...args: unknown[]) =>
    mocks.submitQuizAttemptForUser(...args),
  readUserLearningOverview: (...args: unknown[]) =>
    mocks.readUserLearningOverview(...args),
}));

import { GET as getCourses } from "@/app/api/v1/courses/route";
import { GET as getProgress } from "@/app/api/v1/learning/progress/route";
import { PATCH as patchLessonProgress } from "@/app/api/v1/lessons/[id]/progress/route";
import { GET as getQuiz } from "@/app/api/v1/quizzes/[id]/route";
import { POST as postQuizAttempt } from "@/app/api/v1/quizzes/[id]/attempts/route";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("strict request schemas reject client-defined rewards or status spoofing", () => {
  it("rejects extra xp, score, or user_id fields on quiz submission", () => {
    const attemptWithXp = submitQuizAttemptInputSchema.safeParse({
      idempotency_key: "key-12345678",
      quiz_version: 1,
      answers: [
        {
          exercise_id: VALID_UUID,
          answer: {
            type: "multiple_choice",
            selected_index: 0,
          },
        },
      ],
      xp: 9999,
      score: 100,
    });
    expect(attemptWithXp.success).toBe(false);

    const progressWithXp = updateLessonProgressInputSchema.safeParse({
      status: "in_progress",
      xp: 500,
    });
    expect(progressWithXp.success).toBe(false);

    const checkWithCorrectFlag = checkExerciseInputSchema.safeParse({
      exercise_id: VALID_UUID,
      quiz_version: 1,
      answer: {
        type: "multiple_choice",
        selected_index: 0,
      },
      correct: true,
    });
    expect(checkWithCorrectFlag.success).toBe(false);
  });
});

describe("learning REST API contracts and security boundaries", () => {
  it("lists published courses without exposing private answer keys", async () => {
    mocks.listPublishedCourses.mockResolvedValue([
      {
        id: VALID_UUID,
        culture_id: VALID_UUID,
        culture_slug: "kampung-naga",
        culture_name: "Kampung Naga",
        title: "Bahasa Sunda Dasar",
        description: "Belajar kosakata Sunda sehari-hari.",
        difficulty: "beginner",
        language: {
          slug: "sunda",
          name: "Bahasa Sunda",
          code: "su",
          region: "Jawa Barat",
          variant: "Sunda Priangan",
          register: "Lemes dan Loma",
        },
        sources: [],
        lessons: [{ id: VALID_UUID }],
        units: [
          {
            number: 1,
            slug: "u1",
            title: "Unit 1",
            summary: "Ringkas",
            lessons: [],
          },
        ],
      },
    ]);

    const res = await getCourses(
      new Request("http://127.0.0.1:3100/api/v1/courses"),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.items).toHaveLength(1);
    expect(JSON.stringify(body)).not.toContain("correct_index");
  });

  it("rejects unauthenticated requests to /api/v1/learning/progress with 401", async () => {
    mocks.requireLearningAccount.mockResolvedValue({
      error: Response.json(
        {
          success: false,
          error: { code: "UNAUTHENTICATED", message: "Masuk dulu." },
        },
        { status: 401 },
      ),
    });

    const res = await getProgress();
    expect(res).toBeDefined();
    expect(res!.status).toBe(401);
    const body = await res!.json();
    expect(body.error.code).toBe("UNAUTHENTICATED");
  });

  it("rejects invalid UUID parameter on GET /api/v1/quizzes/{id} with 404", async () => {
    mocks.requireLearningAccount.mockResolvedValue({
      client: {},
      account: { profile: { id: VALID_UUID } },
    });

    const res = await getQuiz(
      new Request("http://127.0.0.1:3100/api/v1/quizzes/not-a-uuid"),
      { params: Promise.resolve({ id: "not-a-uuid" }) },
    );
    expect(res).toBeDefined();
    expect(res!.status).toBe(404);
    const body = await res!.json();
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("enforces QUIZ_REQUIRED (403) when client tries to mark quiz lesson completed directly", async () => {
    mocks.requireLearningAccount.mockResolvedValue({
      client: {},
      account: { profile: { id: VALID_UUID } },
    });
    mocks.readLearningJsonBody.mockResolvedValue({
      body: { status: "completed" },
    });
    mocks.updateLessonProgressForUser.mockResolvedValue({
      kind: "quiz_required",
      message: "Selesaikan kuis pelajaran untuk menandai pelajaran tuntas.",
    });

    const res = await patchLessonProgress(
      new Request(
        `http://127.0.0.1:3100/api/v1/lessons/${VALID_UUID}/progress`,
        {
          method: "PATCH",
        },
      ),
      { params: Promise.resolve({ id: VALID_UUID }) },
    );
    expect(res).toBeDefined();
    expect(res!.status).toBe(403);
    const body = await res!.json();
    expect(body.error.code).toBe("QUIZ_REQUIRED");
  });

  it("enforces LESSON_LOCKED (403) on locked quizzes", async () => {
    mocks.requireLearningAccount.mockResolvedValue({
      client: {},
      account: { profile: { id: VALID_UUID } },
    });
    mocks.readQuizForUser.mockResolvedValue({
      kind: "locked",
      message: "Pelajaran belum terbuka.",
    });

    const res = await getQuiz(
      new Request(`http://127.0.0.1:3100/api/v1/quizzes/${VALID_UUID}`),
      { params: Promise.resolve({ id: VALID_UUID }) },
    );
    expect(res).toBeDefined();
    expect(res!.status).toBe(403);
    const body = await res!.json();
    expect(body.error.code).toBe("LESSON_LOCKED");
  });

  it("returns 409 IDEMPOTENCY_CONFLICT when idempotency_key is reused with different answers", async () => {
    mocks.requireLearningAccount.mockResolvedValue({
      client: {},
      account: { profile: { id: VALID_UUID } },
    });
    mocks.readLearningJsonBody.mockResolvedValue({
      body: {
        idempotency_key: "attempt-key-0001",
        quiz_version: 1,
        answers: [
          {
            exercise_id: VALID_UUID,
            answer: {
              type: "multiple_choice",
              selected_index: 1,
            },
          },
        ],
      },
    });
    mocks.submitQuizAttemptForUser.mockResolvedValue({
      kind: "idempotency_conflict",
      message: "Kunci idempotensi sudah dipakai dengan jawaban berbeda.",
    });

    const res = await postQuizAttempt(
      new Request(
        `http://127.0.0.1:3100/api/v1/quizzes/${VALID_UUID}/attempts`,
        {
          method: "POST",
        },
      ),
      { params: Promise.resolve({ id: VALID_UUID }) },
    );
    expect(res).toBeDefined();
    expect(res!.status).toBe(409);
    const body = await res!.json();
    expect(body.error.code).toBe("IDEMPOTENCY_CONFLICT");
  });
});
