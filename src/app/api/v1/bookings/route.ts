import { randomUUID } from "node:crypto";
import { createBookingInputSchema } from "@/features/experiences/schemas";
import {
  enforceWorkshopMutationOrigin,
  readWorkshopJsonBody,
  requireWorkshopAccount,
  workshopError,
  workshopSuccess,
} from "@/features/experiences/server/api";
import {
  createWorkshopBookingForUser,
  listUserWorkshopBookings,
} from "@/features/experiences/server/catalogue";

export async function GET() {
  const requestId = randomUUID();
  const auth = await requireWorkshopAccount(requestId, "user");
  if ("error" in auth) return auth.error;

  const bookings = await listUserWorkshopBookings(
    auth.client,
    auth.account.profile.id,
  );
  return workshopSuccess({ items: bookings }, 200, true, requestId);
}

export async function POST(request: Request) {
  const requestId = randomUUID();
  const originError = enforceWorkshopMutationOrigin(request, requestId);
  if (originError) return originError;

  const auth = await requireWorkshopAccount(requestId, "user");
  if ("error" in auth) return auth.error;

  const parsedBody = await readWorkshopJsonBody(request, requestId);
  if ("error" in parsedBody) return parsedBody.error;

  const input = createBookingInputSchema.safeParse(parsedBody.body);
  if (!input.success) {
    return workshopError(
      "VALIDATION_ERROR",
      "Payload reservasi tidak valid. Pilih sesi workshop yang tersedia (kuota 1 peserta per reservasi).",
      400,
      true,
      requestId,
    );
  }

  const result = await createWorkshopBookingForUser(
    auth.client,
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
    );
  }

  return workshopSuccess({ booking: result.data }, 201, true, requestId);
}
