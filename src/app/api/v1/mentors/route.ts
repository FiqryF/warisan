import { randomUUID } from "node:crypto";
import { listPublicMentors } from "@/features/regeneration/server/catalogue";
import {
  regenerationError,
  regenerationSuccess,
} from "@/features/regeneration/server/api";

export async function GET() {
  const requestId = randomUUID();
  try {
    const items = await listPublicMentors();
    return regenerationSuccess(
      { items, total: items.length },
      200,
      false,
      requestId,
    );
  } catch {
    return regenerationError(
      "SERVICE_UNAVAILABLE",
      "Daftar mentor budaya sementara tidak tersedia.",
      503,
      false,
      requestId,
    );
  }
}
