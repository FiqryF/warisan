import { randomUUID } from "node:crypto";
import { appOrigin } from "@/features/auth/server/origin";
import { uuidSchema } from "@/features/experiences/schemas";
import {
  enforceWorkshopMutationOrigin,
  requireWorkshopAccount,
  workshopError,
  workshopSuccess,
} from "@/features/experiences/server/api";
import { initializeWorkshopPaymentForUser } from "@/features/experiences/server/catalogue";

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

  const result = await initializeWorkshopPaymentForUser({
    userClient: auth.client,
    userId: auth.account.profile.id,
    userEmail: auth.account.email,
    userName: auth.account.profile.full_name,
    bookingId: id,
    appOrigin: appOrigin(),
  });
  if (!result.ok) {
    return workshopError(
      result.code,
      result.message,
      result.status,
      true,
      requestId,
    );
  }

  return workshopSuccess(result.data, 200, true, requestId);
}
