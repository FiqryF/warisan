import { randomUUID } from "node:crypto";
import {
  partnerDecisionInputSchema,
  uuidSchema,
} from "@/features/regeneration/schemas";
import { decideApplicationForPartner } from "@/features/regeneration/server/catalogue";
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
      "Pendaftaran program tidak ditemukan.",
      404,
      true,
      requestId,
    );
  }

  const bodyResult = await readRegenerationJsonBody(request, requestId);
  if ("error" in bodyResult) return bodyResult.error;

  const auth = await requireRegenerationAccount(requestId, "partner");
  if ("error" in auth) return auth.error;

  const parsed = partnerDecisionInputSchema.safeParse(bodyResult.body);
  if (!parsed.success) {
    return regenerationError(
      "VALIDATION_ERROR",
      "Keputusan seleksi pendaftaran tidak valid.",
      422,
      true,
      requestId,
    );
  }

  try {
    const result = await decideApplicationForPartner(
      auth.client,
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
    if (result.kind === "capacity_exceeded") {
      return regenerationError(
        "CAPACITY_EXCEEDED",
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
      "Keputusan seleksi pendaftaran sementara tidak dapat disimpan.",
      503,
      true,
      requestId,
    );
  }
}
