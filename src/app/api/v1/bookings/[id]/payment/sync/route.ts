import { randomUUID } from "node:crypto";
import { uuidSchema } from "@/features/experiences/schemas";
import {
  enforceWorkshopMutationOrigin,
  requireWorkshopAccount,
  workshopError,
  workshopSuccess,
} from "@/features/experiences/server/api";
import { syncBookingPaymentStatusForUser } from "@/features/experiences/server/catalogue";

export async function POST(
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

  const result = await syncBookingPaymentStatusForUser(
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
