import { randomUUID } from "node:crypto";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { readAccount } from "@/features/auth/server/account";
import { uuidSchema } from "@/features/learning/schemas";
import {
  readPublishedCourse,
  readUserCoursePath,
} from "@/features/learning/server/catalogue";
import { learningError, learningSuccess } from "@/features/learning/server/api";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = randomUUID();
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success && !slugPattern.test(id)) {
    return learningError(
      "NOT_FOUND",
      "Kursus pembelajaran tidak ditemukan.",
      404,
      false,
      requestId,
    );
  }
  try {
    const client = await createRequestSupabaseClient();
    const account = await readAccount(client);
    if (account.state === "allowed") {
      const data = await readUserCoursePath(client, account.profile.id, id);
      if (!data) {
        return learningError(
          "NOT_FOUND",
          "Kursus pembelajaran tidak ditemukan.",
          404,
          true,
          requestId,
        );
      }
      return learningSuccess(data, 200, true, requestId);
    }

    const course = await readPublishedCourse(id);
    if (!course) {
      return learningError(
        "NOT_FOUND",
        "Kursus pembelajaran tidak ditemukan.",
        404,
        false,
        requestId,
      );
    }
    return learningSuccess(
      {
        id: course.id,
        slug: course.language.slug,
        title: course.title,
        description: course.description,
        difficulty: course.difficulty,
        culture_id: course.culture_id,
        culture_slug: course.culture_slug,
        culture_name: course.culture_name,
        language: course.language,
        sources: course.sources,
        total_units: course.units.length,
        total_lessons: course.lessons.length,
        units: course.units.map((unit) => ({
          number: unit.number,
          slug: unit.slug,
          title: unit.title,
          summary: unit.summary,
          lessons: unit.lessons.map((lesson) => ({
            id: lesson.id,
            title: lesson.title,
            sort_order: lesson.sort_order,
            lesson_number: lesson.content.lesson_number,
            objective: lesson.content.objective,
            estimated_minutes: lesson.content.estimated_minutes,
            vocabulary_count: lesson.content.vocabulary.length,
          })),
        })),
      },
      200,
      false,
      requestId,
    );
  } catch {
    return learningError(
      "SERVICE_UNAVAILABLE",
      "Rincian kursus sementara tidak tersedia.",
      503,
      false,
      requestId,
    );
  }
}
