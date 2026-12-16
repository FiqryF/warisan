import { randomUUID } from "node:crypto";
import {
  submitEvaluationInputSchema,
  uuidSchema,
} from "@/features/regeneration/schemas";
import { recordEvaluationForMentor } from "@/features/regeneration/server/catalogue";
import {
  readRegenerationJsonBody,
  regenerationError,
  regenerationSuccess,
  requireRegenerationAccount,
} from "@/features/regeneration/server/api";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = randomUUID();
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return regenerationError(
      "NOT_FOUND",
      "Pendaftaran peserta tidak ditemukan.",
      404,
      true,
      requestId,
    );
  }

  const bodyResult = await readRegenerationJsonBody(request, requestId);
  if ("error" in bodyResult) return bodyResult.error;

  const auth = await requireRegenerationAccount(requestId, "partner");
  if ("error" in auth) return auth.error;

  const parsed = submitEvaluationInputSchema.safeParse(bodyResult.body);
  if (!parsed.success) {
    return regenerationError(
      "VALIDATION_ERROR",
      "Data evaluasi mentor tidak valid. Pastikan skor (0–100), umpan balik, dan hasil diisi dengan benar.",
      422,
      true,
      requestId,
    );
  }

  try {
    const result = await recordEvaluationForMentor(
      auth.client,
      auth.account.profile.id,
      id,
      parsed.data,
    );
    if (result.kind === "not_found") {
      return regenerationError(
        "NOT_FOUND",
        result.message,
        404,
        true,
        requestId,
      );
    }
    if (result.kind === "forbidden") {
      return regenerationError(
        "FORBIDDEN",
        result.message,
        403,
        true,
        requestId,
      );
    }
    if (result.kind === "conflict") {
      return regenerationError(
        "CONFLICT",
        result.message,
        409,
        true,
        requestId,
      );
    }
    if (result.kind === "completion_unmet") {
      return regenerationError(
        "COMPLETION_REQUIREMENTS_UNMET",
        result.message,
        409,
        true,
        requestId,
      );
    }
    return regenerationSuccess(result.data, 201, true, requestId);
  } catch {
    return regenerationError(
      "SERVICE_UNAVAILABLE",
      "Evaluasi kompetensi sementara tidak dapat disimpan.",
      503,
      true,
      requestId,
    );
  }
}
