import { randomUUID } from "node:crypto";
import {
  submitQuizAttemptInputSchema,
  uuidSchema,
} from "@/features/learning/schemas";
import { submitQuizAttemptForUser } from "@/features/learning/server/catalogue";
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

  const headerKey = request.headers.get("idempotency-key")?.trim();
  const payload =
    typeof bodyResult.body === "object" &&
    bodyResult.body !== null &&
    !Array.isArray(bodyResult.body) &&
    headerKey &&
    !("idempotency_key" in bodyResult.body)
      ? { ...bodyResult.body, idempotency_key: headerKey }
      : bodyResult.body;

  const parsed = submitQuizAttemptInputSchema.safeParse(payload);
  if (!parsed.success) {
    return learningError(
      "VALIDATION_ERROR",
      "Data pengiriman latihan tidak valid.",
      422,
      true,
      requestId,
    );
  }

  try {
    const result = await submitQuizAttemptForUser(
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
    if (result.kind === "idempotency_conflict") {
      return learningError(
        "IDEMPOTENCY_CONFLICT",
        result.message,
        409,
        true,
        requestId,
      );
    }
    if (result.kind === "invalid_answers") {
      return learningError(
        "VALIDATION_ERROR",
        result.message,
        422,
        true,
        requestId,
      );
    }
    return learningSuccess(
      result.data,
      result.duplicate ? 200 : 201,
      true,
      requestId,
    );
  } catch {
    return learningError(
      "SERVICE_UNAVAILABLE",
      "Hasil latihan sementara tidak dapat disimpan.",
      503,
      true,
      requestId,
    );
  }
}
