import { randomUUID } from "node:crypto";
import {
  evidenceUploadUrlInputSchema,
  uuidSchema,
} from "@/features/regeneration/schemas";
import { createEvidenceUploadUrlForUser } from "@/features/regeneration/server/catalogue";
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

  const auth = await requireRegenerationAccount(requestId, "user");
  if ("error" in auth) return auth.error;

  const parsed = evidenceUploadUrlInputSchema.safeParse(bodyResult.body);
  if (!parsed.success) {
    return regenerationError(
      "VALIDATION_ERROR",
      "Berkas bukti harus berupa JPG, PNG, WebP, atau PDF maksimal 10 MB.",
      422,
      true,
      requestId,
    );
  }

  try {
    const result = await createEvidenceUploadUrlForUser(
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
    return regenerationSuccess(result.data, 200, true, requestId);
  } catch {
    return regenerationError(
      "SERVICE_UNAVAILABLE",
      "Tautan unggah bukti praktik sementara tidak dapat dibuat.",
      503,
      true,
      requestId,
    );
  }
}
