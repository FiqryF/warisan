import { randomUUID } from "node:crypto";
import {
  reviewMilestoneInputSchema,
  uuidSchema,
} from "@/features/regeneration/schemas";
import { reviewMilestoneForMentor } from "@/features/regeneration/server/catalogue";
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
      "Pengajuan milestone tidak ditemukan.",
      404,
      true,
      requestId,
    );
  }

  const bodyResult = await readRegenerationJsonBody(request, requestId);
  if ("error" in bodyResult) return bodyResult.error;

  const auth = await requireRegenerationAccount(requestId, "partner");
  if ("error" in auth) return auth.error;

  const parsed = reviewMilestoneInputSchema.safeParse(bodyResult.body);
  if (!parsed.success) {
    return regenerationError(
      "VALIDATION_ERROR",
      "Keputusan tinjauan dan catatan umpan balik mentor wajib diisi.",
      422,
      true,
      requestId,
    );
  }

  try {
    const result = await reviewMilestoneForMentor(
      auth.client,
      auth.account.profile,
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
    return regenerationSuccess(result.data, 200, true, requestId);
  } catch {
    return regenerationError(
      "SERVICE_UNAVAILABLE",
      "Tinjauan milestone sementara tidak dapat disimpan.",
      503,
      true,
      requestId,
    );
  }
}
