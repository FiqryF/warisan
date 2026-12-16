import { randomUUID } from "node:crypto";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { readAccount } from "@/features/auth/server/account";
import { uuidSchema } from "@/features/learning/schemas";
import {
  readLessonForUser,
  readPublicLesson,
} from "@/features/learning/server/catalogue";
import { learningError, learningSuccess } from "@/features/learning/server/api";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = randomUUID();
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return learningError(
      "NOT_FOUND",
      "Pelajaran tidak ditemukan.",
      404,
      false,
      requestId,
    );
  }
  try {
    const client = await createRequestSupabaseClient();
    const account = await readAccount(client);
    if (account.state === "allowed") {
      const result = await readLessonForUser(client, account.profile.id, id);
      if (result.kind === "not_found") {
        return learningError(
          "NOT_FOUND",
          "Pelajaran tidak ditemukan.",
          404,
          true,
          requestId,
        );
      }
      if (result.kind === "locked") {
        return learningError(
          "LESSON_LOCKED",
          "Selesaikan pelajaran sebelumnya untuk membuka pelajaran ini.",
          403,
          true,
          requestId,
        );
      }
      return learningSuccess(result, 200, true, requestId);
    }

    const lesson = await readPublicLesson(id);
    if (!lesson) {
      return learningError(
        "NOT_FOUND",
        "Pelajaran tidak ditemukan.",
        404,
        false,
        requestId,
      );
    }
    return learningSuccess(lesson, 200, false, requestId);
  } catch {
    return learningError(
      "SERVICE_UNAVAILABLE",
      "Materi pelajaran sementara tidak tersedia.",
      503,
      false,
      requestId,
    );
  }
}
