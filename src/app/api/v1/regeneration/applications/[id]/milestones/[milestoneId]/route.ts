import { randomUUID } from "node:crypto";
import {
  submitMilestoneEvidenceInputSchema,
  uuidSchema,
} from "@/features/regeneration/schemas";
import { submitMilestoneEvidenceForUser } from "@/features/regeneration/server/catalogue";
import {
  readRegenerationJsonBody,
  regenerationError,
  regenerationSuccess,
  requireRegenerationAccount,
} from "@/features/regeneration/server/api";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; milestoneId: string }> },
) {
  const requestId = randomUUID();
  const { id, milestoneId } = await context.params;
  if (
    !uuidSchema.safeParse(id).success ||
    !uuidSchema.safeParse(milestoneId).success
  ) {
    return regenerationError(
      "NOT_FOUND",
      "Milestone atau pendaftaran tidak ditemukan.",
      404,
      true,
      requestId,
    );
  }

  const bodyResult = await readRegenerationJsonBody(request, requestId);
  if ("error" in bodyResult) return bodyResult.error;

  const auth = await requireRegenerationAccount(requestId, "user");
  if ("error" in auth) return auth.error;

  const parsed = submitMilestoneEvidenceInputSchema.safeParse(bodyResult.body);
  if (!parsed.success) {
    return regenerationError(
      "VALIDATION_ERROR",
      "Isian bukti praktik tidak valid. Pastikan ringkasan dan refleksi telah diisi.",
      422,
      true,
      requestId,
    );
  }

  try {
    const result = await submitMilestoneEvidenceForUser(
      auth.client,
      auth.account.profile.id,
      id,
      milestoneId,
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
    if (result.kind === "validation_error") {
      return regenerationError(
        "VALIDATION_ERROR",
        result.message,
        422,
        true,
        requestId,
      );
    }
    if (result.kind === "locked") {
      return regenerationError(
        "MILESTONE_LOCKED",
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
    return regenerationSuccess(result.data, 200, true, requestId);
  } catch {
    return regenerationError(
      "SERVICE_UNAVAILABLE",
      "Bukti praktik sementara tidak dapat disimpan.",
      503,
      true,
      requestId,
    );
  }
}
