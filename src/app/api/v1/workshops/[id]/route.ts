import { randomUUID } from "node:crypto";
import {
  workshopError,
  workshopSuccess,
} from "@/features/experiences/server/api";
import { readPublishedWorkshopByIdOrSlug } from "@/features/experiences/server/catalogue";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = randomUUID();
  const { id } = await context.params;
  const trimmed = id.trim();
  if (!trimmed || trimmed.length > 120) {
    return workshopError(
      "VALIDATION_ERROR",
      "Identifier workshop tidak valid.",
      400,
      false,
      requestId,
    );
  }

  try {
    const workshop = await readPublishedWorkshopByIdOrSlug(trimmed);
    if (!workshop) {
      return workshopError(
        "NOT_FOUND",
        "Workshop tidak ditemukan atau belum dipublikasikan.",
        404,
        false,
        requestId,
      );
    }
    return workshopSuccess({ workshop }, 200, false, requestId);
  } catch {
    return workshopError(
      "SERVICE_UNAVAILABLE",
      "Detail workshop sementara tidak dapat dimuat.",
      503,
      false,
      requestId,
    );
  }
}
