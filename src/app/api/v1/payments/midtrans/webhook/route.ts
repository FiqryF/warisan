import { randomUUID } from "node:crypto";
import { midtransWebhookPayloadSchema } from "@/features/experiences/schemas";
import {
  readWorkshopJsonBody,
  workshopError,
  workshopSuccess,
} from "@/features/experiences/server/api";
import { handleMidtransWebhookNotification } from "@/features/experiences/server/catalogue";

export async function POST(request: Request) {
  const requestId = randomUUID();
  const parsedBody = await readWorkshopJsonBody(request, requestId);
  if ("error" in parsedBody) return parsedBody.error;

  const parsed = midtransWebhookPayloadSchema.safeParse(parsedBody.body);
  if (!parsed.success) {
    return workshopError(
      "VALIDATION_ERROR",
      "Payload notifikasi pembayaran Midtrans tidak valid.",
      400,
      false,
      requestId,
    );
  }

  const result = await handleMidtransWebhookNotification(parsed.data);
  if (!result.ok) {
    return workshopError(
      result.code,
      result.message,
      result.status,
      false,
      requestId,
    );
  }

  return workshopSuccess(result.data, 200, false, requestId);
}
