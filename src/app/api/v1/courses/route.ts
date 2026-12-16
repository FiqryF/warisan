import { randomUUID } from "node:crypto";
import { queryObject } from "@/features/exploration/queries";
import { courseListQuerySchema } from "@/features/learning/schemas";
import { listPublishedCourses } from "@/features/learning/server/catalogue";
import { learningError, learningSuccess } from "@/features/learning/server/api";

export async function GET(request: Request) {
  const requestId = randomUUID();
  const rawQuery = queryObject(new URL(request.url).searchParams);
  if (rawQuery === null) {
    return learningError(
      "VALIDATION_ERROR",
      "Parameter pencarian tidak valid.",
      400,
      false,
      requestId,
    );
  }
  const parsed = courseListQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    return learningError(
      "VALIDATION_ERROR",
      "Parameter kursus tidak valid.",
      400,
      false,
      requestId,
    );
  }
  try {
    const all = await listPublishedCourses();
    const term = parsed.data.search?.toLocaleLowerCase("id");
    const filtered = all.filter((course) => {
      if (
        parsed.data.difficulty &&
        course.difficulty !== parsed.data.difficulty
      )
        return false;
      if (!term) return true;
      return [
        course.title,
        course.description ?? "",
        course.language.name,
        course.language.region,
      ].some((field) => field.toLocaleLowerCase("id").includes(term));
    });

    const items = filtered.map((course) => ({
      id: course.id,
      slug: course.language.slug,
      title: course.title,
      description: course.description,
      difficulty: course.difficulty,
      culture_id: course.culture_id,
      culture_slug: course.culture_slug,
      culture_name: course.culture_name,
      language: course.language,
      total_units: course.units.length,
      total_lessons: course.lessons.length,
    }));
    return learningSuccess(
      { items, total: items.length },
      200,
      false,
      requestId,
    );
  } catch {
    return learningError(
      "SERVICE_UNAVAILABLE",
      "Katalog pembelajaran sementara tidak tersedia.",
      503,
      false,
      requestId,
    );
  }
}
