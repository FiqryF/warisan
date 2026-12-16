import { randomUUID } from "node:crypto";
import { queryObject } from "@/features/exploration/queries";
import { programListQuerySchema } from "@/features/regeneration/schemas";
import { listPublishedRegenerationPrograms } from "@/features/regeneration/server/catalogue";
import {
  regenerationError,
  regenerationSuccess,
} from "@/features/regeneration/server/api";

export async function GET(request: Request) {
  const requestId = randomUUID();
  const rawQuery = queryObject(new URL(request.url).searchParams);
  if (rawQuery === null) {
    return regenerationError(
      "VALIDATION_ERROR",
      "Parameter pencarian tidak valid.",
      400,
      false,
      requestId,
    );
  }
  const parsed = programListQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    return regenerationError(
      "VALIDATION_ERROR",
      "Parameter filter program tidak valid.",
      400,
      false,
      requestId,
    );
  }
  try {
    const data = await listPublishedRegenerationPrograms(parsed.data);
    return regenerationSuccess(data, 200, false, requestId);
  } catch {
    return regenerationError(
      "SERVICE_UNAVAILABLE",
      "Katalog program regenerasi sementara tidak tersedia.",
      503,
      false,
      requestId,
    );
  }
}
