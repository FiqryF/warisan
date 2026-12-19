import "server-only";
import { randomUUID } from "node:crypto";
import type { Json } from "@/types/database.generated";
import {
  PUBLISHABLE_STATUS_LABELS,
  canPartnerTransitionStatus,
  slugifyTitle,
  type PartnerProfileUpdateInput,
  type PublishableStatus,
} from "../schemas";
import {
  assertPartnerOwnsEntity,
  listPartnerOwnedEntityIds,
  recordPartnerAuditLog,
  type VerifiedPartnerContext,
} from "./guard";

export async function readPartnerProfileAndVerification(
  ctx: VerifiedPartnerContext,
) {
  const { admin, partner } = ctx;
  const { data: verifications } = await admin
    .from("partner_verifications")
    .select("id, status, document_path, reviewed_at, created_at, updated_at")
    .eq("partner_id", partner.id)
    .order("created_at", { ascending: false })
    .limit(5);

  const rawContact =
    partner.contact_info &&
    typeof partner.contact_info === "object" &&
    !Array.isArray(partner.contact_info)
      ? (partner.contact_info as Record<string, unknown>)
      : {};

  return {
    partner: {
      id: partner.id,
      name: partner.name,
      type: partner.type,
      description: partner.description ?? "",
      status: partner.status,
      region: typeof rawContact.region === "string" ? rawContact.region : "",
      expertise:
        typeof rawContact.expertise === "string" ? rawContact.expertise : "",
      community_name:
        typeof rawContact.community_name === "string"
          ? rawContact.community_name
          : "",
      experience_summary:
        typeof rawContact.experience_summary === "string"
          ? rawContact.experience_summary
          : "",
      public_location:
        typeof rawContact.public_location === "string"
          ? rawContact.public_location
          : "",
      public_contact:
        typeof rawContact.public_contact === "string"
          ? rawContact.public_contact
          : "",
      is_demo: Boolean(rawContact.is_demo),
    },
    verifications: (verifications ?? []).map((v) => ({
      id: v.id,
      status: v.status,
      has_document: Boolean(v.document_path),
      reviewed_at: v.reviewed_at,
      created_at: v.created_at,
    })),
  };
}

export async function updatePartnerProfile(
  ctx: VerifiedPartnerContext,
  input: PartnerProfileUpdateInput,
): Promise<
  | { ok: true; partner_id: string }
  | { ok: false; status: number; code: string; message: string }
> {
  const { client, admin, profile, partner } = ctx;
  const existingContact =
    partner.contact_info &&
    typeof partner.contact_info === "object" &&
    !Array.isArray(partner.contact_info)
      ? (partner.contact_info as Record<string, unknown>)
      : {};

  const mergedContact = {
    ...existingContact,
    region: input.region,
    expertise: input.expertise,
    community_name: input.community_name,
    experience_summary: input.experience_summary,
    public_location: input.public_location,
    public_contact: input.public_contact,
  };

  // Uses user-scoped client so RLS `own_partner_edit` & column privileges enforce no status/role tamper
  const { error } = await client
    .from("partners")
    .update({
      name: input.name,
      type: input.type,
      description: input.description,
      contact_info: mergedContact as Json,
    })
    .eq("id", partner.id);

  if (error) {
    return {
      ok: false,
      status: 400,
      code: "PROFILE_UPDATE_FAILED",
      message: "Profil mitra belum dapat diperbarui saat ini.",
    };
  }

  await recordPartnerAuditLog(admin, {
    actorId: profile.id,
    action: "partner_profile_updated",
    entityType: "partner",
    entityId: partner.id,
    metadata: { name: input.name, region: input.region },
  });

  return { ok: true, partner_id: partner.id };
}

export async function listPartnerCultures(ctx: VerifiedPartnerContext) {
  const { admin, profile } = ctx;
  const [ownedIds, categoriesRes] = await Promise.all([
    listPartnerOwnedEntityIds(admin, profile.id, "culture"),
    admin
      .from("culture_categories")
      .select("id, slug, name")
      .order("name", { ascending: true }),
  ]);

  if (ownedIds.length === 0) {
    return {
      items: [],
      categories: categoriesRes.data ?? [],
    };
  }

  const [culturesRes, locationsRes, sourcesRes] = await Promise.all([
    admin
      .from("cultures")
      .select(
        "id, slug, name, category_id, description, history, philosophy, status, created_at, updated_at",
      )
      .in("id", ownedIds)
      .order("updated_at", { ascending: false }),
    admin
      .from("culture_locations")
      .select(
        "id, culture_id, location_name, province, city, latitude, longitude, status",
      )
      .in("culture_id", ownedIds),
    admin
      .from("culture_sources")
      .select(
        "id, culture_id, title, publisher, source_url, verification_status",
      )
      .in("culture_id", ownedIds),
  ]);

  const catNameById = new Map(
    (categoriesRes.data ?? []).map((c) => [c.id, c.name]),
  );
  const locByCulture = new Map(
    (locationsRes.data ?? []).map((l) => [l.culture_id, l]),
  );
  const srcByCulture = new Map(
    (sourcesRes.data ?? []).map((s) => [s.culture_id, s]),
  );

  return {
    items: (culturesRes.data ?? []).map((c) => ({
      ...c,
      category_name: catNameById.get(c.category_id) ?? "Budaya",
      status_label: PUBLISHABLE_STATUS_LABELS[c.status] ?? c.status,
      regeneration_priority: "Belum dinilai (DD-014)",
      location: locByCulture.get(c.id) ?? null,
      source: srcByCulture.get(c.id) ?? null,
    })),
    categories: categoriesRes.data ?? [],
  };
}

export async function createPartnerCultureDraft(
  ctx: VerifiedPartnerContext,
  input: {
    name: string;
    category_id: string;
    description: string;
    history: string;
    philosophy: string;
    location_name: string;
    province: string;
    city: string;
    latitude: number;
    longitude: number;
    source_title: string;
    source_publisher: string;
    source_url: string;
  },
): Promise<
  | { ok: true; id: string; slug: string; status: "draft" }
  | { ok: false; status: number; code: string; message: string }
> {
  const { admin, profile, partner } = ctx;
  const slug = slugifyTitle(input.name, randomUUID());

  const { data: culture, error: cErr } = await admin
    .from("cultures")
    .insert({
      slug,
      name: input.name,
      category_id: input.category_id,
      description: input.description,
      history: input.history || null,
      philosophy: input.philosophy || null,
      status: "draft",
    })
    .select("id, slug")
    .single();

  if (cErr || !culture) {
    return {
      ok: false,
      status: 400,
      code: "CULTURE_CREATE_FAILED",
      message:
        "Draf konten budaya gagal dibuat. Periksa kategori dan data Anda.",
    };
  }

  const { data: source } = await admin
    .from("culture_sources")
    .insert({
      culture_id: culture.id,
      title: input.source_title,
      publisher: input.source_publisher,
      source_url: input.source_url,
      verification_status: "pending",
      access_level: "private",
    })
    .select("id")
    .maybeSingle();

  await admin.from("culture_locations").insert({
    culture_id: culture.id,
    source_id: source?.id ?? null,
    location_name: input.location_name,
    location_type: "cultural_site",
    province: input.province,
    city: input.city || null,
    latitude: input.latitude,
    longitude: input.longitude,
    coordinate_precision: "approximate",
    access_level: "private",
    status: "draft",
  });

  await recordPartnerAuditLog(admin, {
    actorId: profile.id,
    action: "partner_culture_created",
    entityType: "culture",
    entityId: culture.id,
    metadata: { partner_id: partner.id, slug: culture.slug },
  });

  return { ok: true, id: culture.id, slug: culture.slug, status: "draft" };
}

export async function updatePartnerCultureDraft(
  ctx: VerifiedPartnerContext,
  cultureId: string,
  input: {
    name?: string;
    category_id?: string;
    description?: string;
    history?: string;
    philosophy?: string;
    action?: "save_draft" | "submit_review" | "archive";
  },
): Promise<
  | { ok: true; id: string; status: string }
  | { ok: false; status: number; code: string; message: string }
> {
  const { admin, profile, partner } = ctx;
  const owns = await assertPartnerOwnsEntity(
    admin,
    profile.id,
    "culture",
    cultureId,
  );
  if (!owns) {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      message: "Anda tidak berwenang mengubah konten budaya milik pihak lain.",
    };
  }

  const { data: current } = await admin
    .from("cultures")
    .select("id, status")
    .eq("id", cultureId)
    .maybeSingle();

  if (!current) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Konten budaya tidak ditemukan.",
    };
  }

  let nextStatus = current.status as PublishableStatus;
  if (input.action === "submit_review") nextStatus = "pending_review";
  else if (input.action === "archive") nextStatus = "archived";
  else if (input.action === "save_draft") nextStatus = "draft";

  if (
    !canPartnerTransitionStatus(current.status as PublishableStatus, nextStatus)
  ) {
    return {
      ok: false,
      status: 409,
      code: "INVALID_STATUS_TRANSITION",
      message: `Status "${current.status}" tidak dapat diubah menjadi "${nextStatus}" oleh Mitra.`,
    };
  }

  const { error } = await admin
    .from("cultures")
    .update({
      ...(input.name ? { name: input.name } : {}),
      ...(input.category_id ? { category_id: input.category_id } : {}),
      ...(input.description ? { description: input.description } : {}),
      ...(input.history !== undefined
        ? { history: input.history || null }
        : {}),
      ...(input.philosophy !== undefined
        ? { philosophy: input.philosophy || null }
        : {}),
      status: nextStatus,
    })
    .eq("id", cultureId);

  if (error) {
    return {
      ok: false,
      status: 400,
      code: "CULTURE_UPDATE_FAILED",
      message: "Perubahan konten budaya gagal disimpan.",
    };
  }

  await recordPartnerAuditLog(admin, {
    actorId: profile.id,
    action:
      input.action === "submit_review"
        ? "partner_culture_submitted"
        : "partner_culture_updated",
    entityType: "culture",
    entityId: cultureId,
    metadata: { partner_id: partner.id, status: nextStatus },
  });

  return { ok: true, id: cultureId, status: nextStatus };
}

export async function listPartnerLearningCourses(ctx: VerifiedPartnerContext) {
  const { admin, profile } = ctx;
  const [ownedIds, culturesRes] = await Promise.all([
    listPartnerOwnedEntityIds(admin, profile.id, "course"),
    admin
      .from("cultures")
      .select("id, name, slug")
      .eq("status", "published")
      .order("name", { ascending: true }),
  ]);

  if (ownedIds.length === 0) {
    return {
      items: [],
      cultures: culturesRes.data ?? [],
    };
  }

  const [coursesRes, lessonsRes] = await Promise.all([
    admin
      .from("courses")
      .select(
        "id, culture_id, title, description, difficulty, status, created_at, updated_at",
      )
      .in("id", ownedIds)
      .order("updated_at", { ascending: false }),
    admin
      .from("lessons")
      .select("id, course_id, title, sort_order, status")
      .in("course_id", ownedIds)
      .order("sort_order", { ascending: true }),
  ]);

  const lessonIds = (lessonsRes.data ?? []).map((l) => l.id);
  const { data: quizzes } =
    lessonIds.length > 0
      ? await admin
          .from("quizzes")
          .select("id, lesson_id, passing_score, status")
          .in("lesson_id", lessonIds)
      : { data: [] };

  const cultureNameById = new Map(
    (culturesRes.data ?? []).map((c) => [c.id, c.name]),
  );
  const lessonsByCourse = new Map<
    string,
    NonNullable<typeof lessonsRes.data>[number][]
  >();
  for (const l of lessonsRes.data ?? []) {
    const arr = lessonsByCourse.get(l.course_id) ?? [];
    arr.push(l);
    lessonsByCourse.set(l.course_id, arr);
  }
  const quizByLesson = new Map((quizzes ?? []).map((q) => [q.lesson_id, q]));

  return {
    items: (coursesRes.data ?? []).map((c) => {
      const cLessons = lessonsByCourse.get(c.id) ?? [];
      return {
        ...c,
        culture_name: cultureNameById.get(c.culture_id) ?? "Budaya Nusantara",
        status_label: PUBLISHABLE_STATUS_LABELS[c.status] ?? c.status,
        lessons: cLessons.map((l) => ({
          ...l,
          has_quiz: quizByLesson.has(l.id),
        })),
      };
    }),
    cultures: culturesRes.data ?? [],
  };
}

export async function createPartnerLearningDraft(
  ctx: VerifiedPartnerContext,
  input: {
    culture_id: string;
    title: string;
    description: string;
    difficulty: "beginner" | "intermediate" | "advanced";
    lesson_title: string;
    lesson_content: string;
    passing_score: number;
    questions: {
      prompt: string;
      options: string[];
      correct_index: number;
      explanation: string;
    }[];
  },
): Promise<
  | {
      ok: true;
      course_id: string;
      lesson_id: string;
      quiz_id: string;
      status: "draft";
    }
  | { ok: false; status: number; code: string; message: string }
> {
  const { admin, profile, partner } = ctx;

  const { data: course, error: cErr } = await admin
    .from("courses")
    .insert({
      culture_id: input.culture_id,
      title: input.title,
      description: input.description,
      difficulty: input.difficulty,
      status: "draft",
    })
    .select("id")
    .single();

  if (cErr || !course) {
    return {
      ok: false,
      status: 400,
      code: "COURSE_CREATE_FAILED",
      message: "Draf kursus pembelajaran gagal dibuat.",
    };
  }

  const { data: lesson, error: lErr } = await admin
    .from("lessons")
    .insert({
      course_id: course.id,
      title: input.lesson_title,
      content: input.lesson_content,
      sort_order: 1,
      status: "draft",
    })
    .select("id")
    .single();

  if (lErr || !lesson) {
    return {
      ok: false,
      status: 400,
      code: "LESSON_CREATE_FAILED",
      message: "Pelajaran awal pada kursus gagal dibuat.",
    };
  }

  const formattedQuestions = input.questions.map((q, idx) => ({
    id: `q-${idx + 1}`,
    type: "multiple_choice",
    prompt: q.prompt,
    options: q.options,
    correct_answer: q.options[q.correct_index],
    explanation: q.explanation,
  }));

  const { data: quiz, error: qErr } = await admin
    .from("quizzes")
    .insert({
      lesson_id: lesson.id,
      passing_score: input.passing_score,
      questions: formattedQuestions as unknown as NonNullable<Json>,
      status: "draft",
    })
    .select("id")
    .single();

  if (qErr || !quiz) {
    return {
      ok: false,
      status: 400,
      code: "QUIZ_CREATE_FAILED",
      message: "Kuis latihan pada pelajaran gagal disimpan.",
    };
  }

  await recordPartnerAuditLog(admin, {
    actorId: profile.id,
    action: "partner_course_created",
    entityType: "course",
    entityId: course.id,
    metadata: {
      partner_id: partner.id,
      lesson_id: lesson.id,
      quiz_id: quiz.id,
    },
  });

  return {
    ok: true,
    course_id: course.id,
    lesson_id: lesson.id,
    quiz_id: quiz.id,
    status: "draft",
  };
}

export async function updatePartnerLearningCourse(
  ctx: VerifiedPartnerContext,
  courseId: string,
  input: {
    title?: string;
    description?: string;
    difficulty?: "beginner" | "intermediate" | "advanced";
    action?: "save_draft" | "submit_review" | "archive";
  },
): Promise<
  | { ok: true; id: string; status: string }
  | { ok: false; status: number; code: string; message: string }
> {
  const { admin, profile, partner } = ctx;
  const owns = await assertPartnerOwnsEntity(
    admin,
    profile.id,
    "course",
    courseId,
  );
  if (!owns) {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      message:
        "Anda tidak berwenang mengubah materi pembelajaran milik pihak lain.",
    };
  }

  const { data: current } = await admin
    .from("courses")
    .select("id, status")
    .eq("id", courseId)
    .maybeSingle();

  if (!current) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Materi pembelajaran tidak ditemukan.",
    };
  }

  let nextStatus = current.status as PublishableStatus;
  if (input.action === "submit_review") nextStatus = "pending_review";
  else if (input.action === "archive") nextStatus = "archived";
  else if (input.action === "save_draft") nextStatus = "draft";

  if (
    !canPartnerTransitionStatus(current.status as PublishableStatus, nextStatus)
  ) {
    return {
      ok: false,
      status: 409,
      code: "INVALID_STATUS_TRANSITION",
      message: `Status materi "${current.status}" tidak dapat diubah menjadi "${nextStatus}" oleh Mitra.`,
    };
  }

  const { error } = await admin
    .from("courses")
    .update({
      ...(input.title ? { title: input.title } : {}),
      ...(input.description ? { description: input.description } : {}),
      ...(input.difficulty ? { difficulty: input.difficulty } : {}),
      status: nextStatus,
    })
    .eq("id", courseId);

  if (error) {
    return {
      ok: false,
      status: 400,
      code: "COURSE_UPDATE_FAILED",
      message: "Perubahan materi pembelajaran gagal disimpan.",
    };
  }

  await recordPartnerAuditLog(admin, {
    actorId: profile.id,
    action:
      input.action === "submit_review"
        ? "partner_course_submitted"
        : "partner_course_updated",
    entityType: "course",
    entityId: courseId,
    metadata: { partner_id: partner.id, status: nextStatus },
  });

  return { ok: true, id: courseId, status: nextStatus };
}
