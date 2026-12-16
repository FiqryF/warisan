import { randomUUID } from "node:crypto";
import { uuidSchema } from "@/features/experiences/schemas";
import {
  requireWorkshopAccount,
  workshopError,
  workshopSuccess,
} from "@/features/experiences/server/api";
import { readWorkshopTicketForUser } from "@/features/experiences/server/catalogue";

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
      "ID tiket tidak valid.",
      400,
      true,
      requestId,
    );
  }

  const result = await readWorkshopTicketForUser(
    auth.client,
    auth.account.profile.id,
    auth.account.profile.full_name,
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

  return workshopSuccess({ ticket: result.data }, 200, true, requestId);
}
