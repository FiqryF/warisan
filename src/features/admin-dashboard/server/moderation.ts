import "server-only";
import { PUBLISHABLE_STATUS_LABELS } from "@/features/partner-dashboard/schemas";
import { canAdminTransitionPublication } from "../schemas";
import { recordAdminAuditLog, type VerifiedAdminContext } from "./guard";
import { createSystemNotification } from "@/features/notifications/server/service";

export async function listAdminCultures(ctx: VerifiedAdminContext) {
  const { admin } = ctx;
  const [culturesRes, catsRes, sourcesRes, locsRes] = await Promise.all([
    admin
      .from("cultures")
      .select(
        "id, slug, name, category_id, description, status, created_at, updated_at",
      )
      .order("updated_at", { ascending: false }),
    admin.from("culture_categories").select("id, name"),
    admin
      .from("culture_sources")
      .select(
        "id, culture_id, title, publisher, source_url, verification_status",
      ),
    admin
      .from("culture_locations")
      .select("id, culture_id, location_name, province, status, access_level"),
  ]);

  const catMap = new Map((catsRes.data ?? []).map((c) => [c.id, c.name]));
  const srcCount = new Map<string, number>();
  for (const s of sourcesRes.data ?? []) {
    srcCount.set(s.culture_id, (srcCount.get(s.culture_id) ?? 0) + 1);
  }
  const locByCulture = new Map(
    (locsRes.data ?? []).map((l) => [l.culture_id, l]),
  );

  return (culturesRes.data ?? []).map((c) => ({
    ...c,
    category_name: catMap.get(c.category_id) ?? "Budaya",
    status_label: PUBLISHABLE_STATUS_LABELS[c.status] ?? c.status,
    sources_count: srcCount.get(c.id) ?? 0,
    location: locByCulture.get(c.id) ?? null,
  }));
}

export async function moderateAdminCulture(
  ctx: VerifiedAdminContext,
  cultureId: string,
  input: {
    decision: "publish" | "reject" | "archive" | "restore_draft";
    reason: string;
  },
): Promise<
  | { ok: true; id: string; status: string }
  | { ok: false; status: number; code: string; message: string }
> {
  const { admin, client, profile } = ctx;
  const { data: culture } = await admin
    .from("cultures")
    .select("id, name, status")
    .eq("id", cultureId)
    .maybeSingle();

  if (!culture) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Catatan budaya tidak ditemukan.",
    };
  }

  const check = canAdminTransitionPublication(culture.status, input.decision);
  if (!check.ok) {
    return {
      ok: false,
      status: 409,
      code: "INVALID_TRANSITION",
      message: check.message,
    };
  }

  if (input.decision === "publish") {
    const { data: sources } = await admin
      .from("culture_sources")
      .select("id, verification_status")
      .eq("culture_id", cultureId);
    if (!sources || sources.length === 0) {
      return {
        ok: false,
        status: 400,
        code: "MISSING_SOURCE",
        message:
          "Konten budaya wajib memiliki minimal satu sumber referensi sebelum dipublikasikan.",
      };
    }

    // Verify sources so `guard_evidence` permits publishing locations
    await client
      .from("culture_sources")
      .update({ verification_status: "verified", access_level: "public" })
      .eq("culture_id", cultureId)
      .eq("verification_status", "pending");

    // Step through guard_publication if culture was still draft
    if (culture.status === "draft") {
      await client
        .from("cultures")
        .update({ status: "pending_review" })
        .eq("id", cultureId);
    }
  }

  const { error } = await client
    .from("cultures")
    .update({ status: check.nextStatus })
    .eq("id", cultureId);

  if (error) {
    return {
      ok: false,
      status: 400,
      code: "MODERATION_FAILED",
      message: "Status konten budaya gagal diperbarui.",
    };
  }

  // Publish attached draft locations when culture is approved
  if (input.decision === "publish") {
    const { data: locs } = await admin
      .from("culture_locations")
      .select("id, status")
      .eq("culture_id", cultureId);
    for (const loc of locs ?? []) {
      if (loc.status === "draft") {
        await client
          .from("culture_locations")
          .update({ status: "pending_review" })
          .eq("id", loc.id);
      }
      if (loc.status === "draft" || loc.status === "pending_review") {
        await client
          .from("culture_locations")
          .update({ status: "published", access_level: "public" })
          .eq("id", loc.id);
      }
    }
  }

  await recordAdminAuditLog(admin, {
    actorId: profile.id,
    action: `admin_culture_${input.decision}`,
    entityType: "culture",
    entityId: cultureId,
    reason: input.reason,
    metadata: {
      previous_status: culture.status,
      next_status: check.nextStatus,
    },
  });

  return { ok: true, id: cultureId, status: check.nextStatus };
}

export async function listAdminLearningCourses(ctx: VerifiedAdminContext) {
  const { admin } = ctx;
  const [coursesRes, culturesRes, lessonsRes] = await Promise.all([
    admin
      .from("courses")
      .select(
        "id, culture_id, title, description, difficulty, status, created_at, updated_at",
      )
      .order("updated_at", { ascending: false }),
    admin.from("cultures").select("id, name"),
    admin.from("lessons").select("id, course_id, status"),
  ]);

  const cultureMap = new Map(
    (culturesRes.data ?? []).map((c) => [c.id, c.name]),
  );
  const lessonCount = new Map<string, number>();
  for (const l of lessonsRes.data ?? []) {
    lessonCount.set(l.course_id, (lessonCount.get(l.course_id) ?? 0) + 1);
  }

  return (coursesRes.data ?? []).map((c) => ({
    ...c,
    culture_name: cultureMap.get(c.culture_id) ?? "Budaya Nusantara",
    status_label: PUBLISHABLE_STATUS_LABELS[c.status] ?? c.status,
    lessons_count: lessonCount.get(c.id) ?? 0,
  }));
}

export async function moderateAdminLearningCourse(
  ctx: VerifiedAdminContext,
  courseId: string,
  input: {
    decision: "publish" | "reject" | "archive" | "restore_draft";
    reason: string;
  },
): Promise<
  | { ok: true; id: string; status: string }
  | { ok: false; status: number; code: string; message: string }
> {
  const { admin, client, profile } = ctx;
  const { data: course } = await admin
    .from("courses")
    .select("id, title, status")
    .eq("id", courseId)
    .maybeSingle();

  if (!course) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Kursus pembelajaran tidak ditemukan.",
    };
  }

  const check = canAdminTransitionPublication(course.status, input.decision);
  if (!check.ok) {
    return {
      ok: false,
      status: 409,
      code: "INVALID_TRANSITION",
      message: check.message,
    };
  }

  if (input.decision === "publish" && course.status === "draft") {
    await client
      .from("courses")
      .update({ status: "pending_review" })
      .eq("id", courseId);
  }

  const { error } = await client
    .from("courses")
    .update({ status: check.nextStatus })
    .eq("id", courseId);

  if (error) {
    return {
      ok: false,
      status: 400,
      code: "MODERATION_FAILED",
      message: "Status kursus gagal diperbarui.",
    };
  }

  // Cascade safely to child lessons when publishing (never touches learning_progress)
  if (input.decision === "publish") {
    const { data: lessons } = await admin
      .from("lessons")
      .select("id, status")
      .eq("course_id", courseId);
    for (const l of lessons ?? []) {
      if (l.status === "draft") {
        await client
          .from("lessons")
          .update({ status: "pending_review" })
          .eq("id", l.id);
      }
      if (l.status === "draft" || l.status === "pending_review") {
        await client
          .from("lessons")
          .update({ status: "published" })
          .eq("id", l.id);
      }
    }
  }

  await recordAdminAuditLog(admin, {
    actorId: profile.id,
    action: `admin_course_${input.decision}`,
    entityType: "course",
    entityId: courseId,
    reason: input.reason,
    metadata: { previous_status: course.status, next_status: check.nextStatus },
  });

  return { ok: true, id: courseId, status: check.nextStatus };
}

export async function listAdminPrograms(ctx: VerifiedAdminContext) {
  const { admin } = ctx;
  const [programsRes, partnersRes, culturesRes] = await Promise.all([
    admin
      .from("programs")
      .select(
        "id, title, type, status, capacity, partner_id, culture_id, created_at, updated_at",
      )
      .order("updated_at", { ascending: false }),
    admin.from("partners").select("id, name, owner_id"),
    admin.from("cultures").select("id, name"),
  ]);

  const partnerMap = new Map((partnersRes.data ?? []).map((p) => [p.id, p]));
  const cultureMap = new Map(
    (culturesRes.data ?? []).map((c) => [c.id, c.name]),
  );

  return (programsRes.data ?? []).map((p) => ({
    ...p,
    type_label: p.type === "experience" ? "Workshop" : "Program Regenerasi",
    partner_name: partnerMap.get(p.partner_id)?.name ?? "Mitra Budaya",
    culture_name: cultureMap.get(p.culture_id) ?? "Budaya Nusantara",
    status_label: PUBLISHABLE_STATUS_LABELS[p.status] ?? p.status,
  }));
}

export async function moderateAdminProgram(
  ctx: VerifiedAdminContext,
  programId: string,
  input: {
    decision: "publish" | "reject" | "archive" | "restore_draft";
    reason: string;
  },
): Promise<
  | { ok: true; id: string; status: string }
  | { ok: false; status: number; code: string; message: string }
> {
  const { admin, client, profile } = ctx;
  const { data: prog } = await admin
    .from("programs")
    .select("id, title, type, status, partner_id")
    .eq("id", programId)
    .maybeSingle();

  if (!prog) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Kegiatan tidak ditemukan.",
    };
  }

  const check = canAdminTransitionPublication(prog.status, input.decision);
  if (!check.ok) {
    return {
      ok: false,
      status: 409,
      code: "INVALID_TRANSITION",
      message: check.message,
    };
  }

  if (input.decision === "publish" && prog.status === "draft") {
    await client
      .from("programs")
      .update({ status: "pending_review" })
      .eq("id", programId);
  }

  const { error } = await client
    .from("programs")
    .update({ status: check.nextStatus })
    .eq("id", programId);

  if (error) {
    return {
      ok: false,
      status: 400,
      code: "MODERATION_FAILED",
      message: "Status kegiatan gagal diperbarui.",
    };
  }

  const { data: partner } = await admin
    .from("partners")
    .select("owner_id")
    .eq("id", prog.partner_id)
    .maybeSingle();

  if (partner?.owner_id) {
    await createSystemNotification({
      userId: partner.owner_id,
      type: "system_info",
      title: `Moderasi Kegiatan "${prog.title}"`,
      message: `Status kegiatan Anda kini ${PUBLISHABLE_STATUS_LABELS[check.nextStatus] ?? check.nextStatus}. Catatan Admin: ${input.reason}`,
      href:
        prog.type === "experience" ? "/mitra/workshop" : "/mitra/regenerasi",
    });
  }

  await recordAdminAuditLog(admin, {
    actorId: profile.id,
    action: `admin_program_${input.decision}`,
    entityType: "program",
    entityId: programId,
    reason: input.reason,
    metadata: {
      type: prog.type,
      previous_status: prog.status,
      next_status: check.nextStatus,
    },
  });

  return { ok: true, id: programId, status: check.nextStatus };
}
