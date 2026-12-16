import { randomUUID } from "node:crypto";
import { uuidSchema } from "@/features/regeneration/schemas";
import { readPublicMentor } from "@/features/regeneration/server/catalogue";
import {
  regenerationError,
  regenerationSuccess,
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
      "Profil mentor tidak ditemukan.",
      404,
      false,
      requestId,
    );
  }
  try {
    const mentor = await readPublicMentor(id);
    if (!mentor) {
      return regenerationError(
        "NOT_FOUND",
        "Profil mentor tidak ditemukan.",
        404,
        false,
        requestId,
      );
    }
    return regenerationSuccess(mentor, 200, false, requestId);
  } catch {
    return regenerationError(
      "SERVICE_UNAVAILABLE",
      "Profil mentor sementara tidak dapat dimuat.",
      503,
      false,
      requestId,
    );
  }
}
