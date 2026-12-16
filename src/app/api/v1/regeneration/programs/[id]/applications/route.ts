import { randomUUID } from "node:crypto";
import { submitApplicationInputSchema } from "@/features/regeneration/schemas";
import { submitProgramApplicationForUser } from "@/features/regeneration/server/catalogue";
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
  if (!id || id.length > 160) {
    return regenerationError(
      "NOT_FOUND",
      "Program regenerasi tidak ditemukan.",
      404,
      true,
      requestId,
    );
  }

  const bodyResult = await readRegenerationJsonBody(request, requestId);
  if ("error" in bodyResult) return bodyResult.error;

  const auth = await requireRegenerationAccount(requestId, "user");
  if ("error" in auth) return auth.error;

  const parsed = submitApplicationInputSchema.safeParse(bodyResult.body);
  if (!parsed.success) {
    return regenerationError(
      "VALIDATION_ERROR",
      "Periksa kembali formulir pendaftaran program Anda.",
      422,
      true,
      requestId,
    );
  }

  try {
    const result = await submitProgramApplicationForUser(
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
    if (result.kind === "enrollment_closed") {
      return regenerationError(
        "ENROLLMENT_CLOSED",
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
    if (result.kind === "duplicate_application") {
      return regenerationError(
        "DUPLICATE_APPLICATION",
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
      "Pendaftaran program sementara tidak dapat diproses.",
      503,
      true,
      requestId,
    );
  }
}
