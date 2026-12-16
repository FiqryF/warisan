import { randomUUID } from "node:crypto";
import {
  uuidSchema,
  withdrawApplicationInputSchema,
} from "@/features/regeneration/schemas";
import {
  readApplicationDetailForActor,
  withdrawApplicationForUser,
} from "@/features/regeneration/server/catalogue";
import {
  readRegenerationJsonBody,
  regenerationError,
  regenerationSuccess,
  requireRegenerationAccount,
} from "@/features/regeneration/server/api";

export async function GET(
  _request: Request,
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

  const auth = await requireRegenerationAccount(requestId);
  if ("error" in auth) return auth.error;

  try {
    const detail = await readApplicationDetailForActor(
      auth.client,
      auth.account.profile,
      id,
    );
    if (!detail) {
      return regenerationError(
        "NOT_FOUND",
        "Pendaftaran program tidak ditemukan atau tidak dapat diakses.",
        404,
        true,
        requestId,
      );
    }
    return regenerationSuccess(detail, 200, true, requestId);
  } catch {
    return regenerationError(
      "SERVICE_UNAVAILABLE",
      "Detail pendaftaran program sementara tidak dapat dimuat.",
      503,
      true,
      requestId,
    );
  }
}

export async function PATCH(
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

  const auth = await requireRegenerationAccount(requestId, "user");
  if ("error" in auth) return auth.error;

  const parsed = withdrawApplicationInputSchema.safeParse(bodyResult.body);
  if (!parsed.success) {
    return regenerationError(
      "VALIDATION_ERROR",
      "Aksi pembaruan pendaftaran tidak valid.",
      422,
      true,
      requestId,
    );
  }

  try {
    const result = await withdrawApplicationForUser(
      auth.client,
      auth.account.profile.id,
      id,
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
      "Pembatalan pendaftaran sementara tidak dapat diproses.",
      503,
      true,
      requestId,
    );
  }
}
