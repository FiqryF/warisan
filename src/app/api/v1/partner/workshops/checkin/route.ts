import { randomUUID } from "node:crypto";
import { partnerCheckinInputSchema } from "@/features/experiences/schemas";
import {
  enforceWorkshopMutationOrigin,
  readWorkshopJsonBody,
  requireWorkshopAccount,
  workshopError,
  workshopSuccess,
} from "@/features/experiences/server/api";
import { checkinPartnerWorkshopTicket } from "@/features/experiences/server/catalogue";

export async function POST(request: Request) {
  const requestId = randomUUID();
  const originError = enforceWorkshopMutationOrigin(request, requestId);
  if (originError) return originError;

  const auth = await requireWorkshopAccount(requestId, "partner");
  if ("error" in auth) return auth.error;

  const parsedBody = await readWorkshopJsonBody(request, requestId);
  if ("error" in parsedBody) return parsedBody.error;

  const input = partnerCheckinInputSchema.safeParse(parsedBody.body);
  if (!input.success) {
    return workshopError(
      "VALIDATION_ERROR",
      "Berikan ID sesi serta hasil pindai QR atau kode tiket manual yang valid.",
      400,
      true,
      requestId,
    );
  }

  const result = await checkinPartnerWorkshopTicket(
    auth.account.profile.id,
    input.data,
  );
  if (!result.ok) {
    return workshopError(
      result.code,
      result.message,
      result.status,
      true,
      requestId,
      result.suggested_session_id
        ? { suggested_session_id: result.suggested_session_id }
        : undefined,
    );
  }

  return workshopSuccess({ checkin: result.data }, 200, true, requestId);
}
