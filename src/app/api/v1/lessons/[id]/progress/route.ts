import { randomUUID } from "node:crypto";
import {
  updateLessonProgressInputSchema,
  uuidSchema,
} from "@/features/learning/schemas";
import { updateLessonProgressForUser } from "@/features/learning/server/catalogue";
import {
  learningError,
  learningSuccess,
  readLearningJsonBody,
  requireLearningAccount,
} from "@/features/learning/server/api";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = randomUUID();
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return learningError(
      "NOT_FOUND",
      "Pelajaran tidak ditemukan.",
      404,
      true,
      requestId,
    );
  }

  const bodyResult = await readLearningJsonBody(request, requestId);
  if ("error" in bodyResult) return bodyResult.error;

  const auth = await requireLearningAccount(requestId);
  if ("error" in auth) return auth.error;

  const parsed = updateLessonProgressInputSchema.safeParse(bodyResult.body);
  if (!parsed.success) {
    return learningError(
      "VALIDATION_ERROR",
      "Status progres pelajaran tidak valid.",
      422,
      true,
      requestId,
    );
  }

  try {
    const result = await updateLessonProgressForUser(
      auth.client,
      auth.account.profile.id,
      id,
      parsed.data.status,
    );
    if (result.kind === "not_found") {
      return learningError(
        "NOT_FOUND",
        "Pelajaran tidak ditemukan.",
        404,
        true,
        requestId,
      );
    }
    if (result.kind === "locked") {
      return learningError(
        "LESSON_LOCKED",
        result.message,
        403,
        true,
        requestId,
      );
    }
    if (result.kind === "quiz_required") {
      return learningError(
        "QUIZ_REQUIRED",
        result.message,
        403,
        true,
        requestId,
      );
    }
    return learningSuccess(result.data, 200, true, requestId);
  } catch {
    return learningError(
      "SERVICE_UNAVAILABLE",
      "Progres belajar sementara tidak dapat disimpan.",
      503,
      true,
      requestId,
    );
  }
}
