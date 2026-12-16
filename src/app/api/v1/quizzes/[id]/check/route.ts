import { randomUUID } from "node:crypto";
import {
  checkExerciseInputSchema,
  uuidSchema,
} from "@/features/learning/schemas";
import { checkSingleExerciseForUser } from "@/features/learning/server/catalogue";
import {
  learningError,
  learningSuccess,
  readLearningJsonBody,
  requireLearningAccount,
} from "@/features/learning/server/api";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = randomUUID();
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return learningError(
      "NOT_FOUND",
      "Latihan tidak ditemukan.",
      404,
      true,
      requestId,
    );
  }

  const bodyResult = await readLearningJsonBody(request, requestId);
  if ("error" in bodyResult) return bodyResult.error;

  const auth = await requireLearningAccount(requestId);
  if ("error" in auth) return auth.error;

  const parsed = checkExerciseInputSchema.safeParse(bodyResult.body);
  if (!parsed.success) {
    return learningError(
      "VALIDATION_ERROR",
      "Jawaban latihan tidak valid.",
      422,
      true,
      requestId,
    );
  }

  try {
    const result = await checkSingleExerciseForUser(
      auth.client,
      auth.account.profile.id,
      id,
      parsed.data,
    );
    if (result.kind === "not_found") {
      return learningError(
        "NOT_FOUND",
        "Latihan tidak ditemukan.",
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
    if (result.kind === "version_mismatch") {
      return learningError("CONFLICT", result.message, 409, true, requestId);
    }
    if (result.kind === "invalid_exercise") {
      return learningError(
        "VALIDATION_ERROR",
        result.message,
        422,
        true,
        requestId,
      );
    }
    return learningSuccess(result.data, 200, true, requestId);
  } catch {
    return learningError(
      "SERVICE_UNAVAILABLE",
      "Pemeriksaan jawaban sementara tidak tersedia.",
      503,
      true,
      requestId,
    );
  }
}
