import { randomUUID } from "node:crypto";
import { uuidSchema } from "@/features/learning/schemas";
import { readQuizForUser } from "@/features/learning/server/catalogue";
import {
  learningError,
  learningSuccess,
  requireLearningAccount,
} from "@/features/learning/server/api";

export async function GET(
  _request: Request,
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

  const auth = await requireLearningAccount(requestId);
  if ("error" in auth) return auth.error;

  try {
    const result = await readQuizForUser(
      auth.client,
      auth.account.profile.id,
      id,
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
    return learningSuccess(result.data, 200, true, requestId);
  } catch {
    return learningError(
      "SERVICE_UNAVAILABLE",
      "Latihan sementara tidak dapat dimuat.",
      503,
      true,
      requestId,
    );
  }
}
