import { randomUUID } from "node:crypto";
import {
  cancelBookingInputSchema,
  uuidSchema,
} from "@/features/experiences/schemas";
import {
  enforceWorkshopMutationOrigin,
  readWorkshopJsonBody,
  requireWorkshopAccount,
  workshopError,
  workshopSuccess,
} from "@/features/experiences/server/api";
import {
  cancelUnpaidBookingForUser,
  readUserWorkshopBookingById,
} from "@/features/experiences/server/catalogue";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = randomUUID();
  const auth = await requireWorkshopAccount(requestId, "user");
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return workshopError(
      "VALIDATION_ERROR",
      "ID reservasi tidak valid.",
      400,
      true,
      requestId,
    );
  }

  const booking = await readUserWorkshopBookingById(
    auth.client,
    auth.account.profile.id,
    id,
  );
  if (!booking) {
    return workshopError(
      "NOT_FOUND",
      "Reservasi workshop tidak ditemukan.",
      404,
      true,
      requestId,
    );
  }

  return workshopSuccess({ booking }, 200, true, requestId);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = randomUUID();
  const originError = enforceWorkshopMutationOrigin(request, requestId);
  if (originError) return originError;

  const auth = await requireWorkshopAccount(requestId, "user");
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return workshopError(
      "VALIDATION_ERROR",
      "ID reservasi tidak valid.",
      400,
      true,
      requestId,
    );
  }

  const parsedBody = await readWorkshopJsonBody(request, requestId);
  if ("error" in parsedBody) return parsedBody.error;

  const input = cancelBookingInputSchema.safeParse(parsedBody.body);
  if (!input.success) {
    return workshopError(
      "VALIDATION_ERROR",
      "Aksi pembaruan reservasi tidak valid.",
      400,
      true,
      requestId,
    );
  }

  const result = await cancelUnpaidBookingForUser(
    auth.client,
    auth.account.profile.id,
    id,
  );
  if (!result.ok) {
    return workshopError(
      result.code,
      result.message,
      result.status,
      true,
      requestId,
    );
  }

  return workshopSuccess({ booking: result.data }, 200, true, requestId);
}
