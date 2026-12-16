import { randomUUID } from "node:crypto";
import { workshopListQuerySchema } from "@/features/experiences/schemas";
import {
  workshopError,
  workshopSuccess,
} from "@/features/experiences/server/api";
import { listPublishedWorkshops } from "@/features/experiences/server/catalogue";

export async function GET(request: Request) {
  const requestId = randomUUID();
  const url = new URL(request.url);
  const rawParams = Object.fromEntries(url.searchParams.entries());
  const parsed = workshopListQuerySchema.safeParse(rawParams);

  if (!parsed.success) {
    return workshopError(
      "VALIDATION_ERROR",
      "Parameter pencarian atau filter katalog workshop tidak valid.",
      400,
      false,
      requestId,
    );
  }

  try {
    const result = await listPublishedWorkshops(parsed.data);
    return workshopSuccess(result, 200, false, requestId);
  } catch {
    return workshopError(
      "SERVICE_UNAVAILABLE",
      "Katalog workshop sementara tidak dapat dimuat.",
      503,
      false,
      requestId,
    );
  }
}
