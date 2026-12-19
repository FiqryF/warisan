import "server-only";
import { randomUUID } from "node:crypto";
import {
  PUBLISHABLE_STATUS_LABELS,
  canPartnerTransitionStatus,
  slugifyTitle,
  validateSessionCapacityUpdate,
  type PublishableStatus,
} from "../schemas";
import {
  assertPartnerOwnsProgram,
  recordPartnerAuditLog,
  type VerifiedPartnerContext,
} from "./guard";
import { createSystemNotification } from "@/features/notifications/server/service";

export async function listPartnerProgramsByType(
  ctx: VerifiedPartnerContext,
  type: "regeneration" | "experience",
) {
  const { admin, partner } = ctx;
  const [programsRes, culturesRes] = await Promise.all([
    admin
      .from("programs")
      .select(
        "id, culture_id, type, title, description, capacity, status, created_at, updated_at",
      )
      .eq("partner_id", partner.id)
      .eq("type", type)
      .order("created_at", { ascending: false }),
    admin
      .from("cultures")
      .select("id, name, slug")
      .eq("status", "published")
      .order("name", { ascending: true }),
  ]);

  const programs = programsRes.data ?? [];
  const programIds = programs.map((p) => p.id);
  const cultureNameById = new Map(
    (culturesRes.data ?? []).map((c) => [c.id, c.name]),
  );

  const [milestonesRes, sessionsRes] = await Promise.all([
    type === "regeneration" && programIds.length > 0
      ? admin
          .from("program_milestones")
          .select("id, program_id, title, description, sort_order")
          .in("program_id", programIds)
          .order("sort_order", { ascending: true })
      : Promise.resolve({ data: [] }),
    type === "experience" && programIds.length > 0
      ? admin
          .from("program_sessions")
          .select(
            "id, program_id, starts_at, ends_at, capacity, price, location_name, province, city",
          )
          .in("program_id", programIds)
          .order("starts_at", { ascending: true })
      : Promise.resolve({ data: [] }),
  ]);

  const sessionIds = (sessionsRes.data ?? []).map((s) => s.id);
  const { data: bookings } =
    sessionIds.length > 0
      ? await admin
          .from("bookings")
          .select("session_id, status")
          .in("session_id", sessionIds)
      : { data: [] };

  const occupiedBySession = new Map<string, number>();
  for (const b of bookings ?? []) {
    if (
      b.status === "confirmed" ||
      b.status === "completed" ||
      b.status === "pending" ||
      b.status === "awaiting_payment"
    ) {
      occupiedBySession.set(
        b.session_id,
        (occupiedBySession.get(b.session_id) ?? 0) + 1,
      );
    }
  }

  const milestonesByProg = new Map<
    string,
    NonNullable<typeof milestonesRes.data>[number][]
  >();
  for (const m of milestonesRes.data ?? []) {
    const arr = milestonesByProg.get(m.program_id) ?? [];
    arr.push(m);
    milestonesByProg.set(m.program_id, arr);
  }

  const sessionsByProg = new Map<
    string,
    (NonNullable<typeof sessionsRes.data>[number] & {
      occupied_seats: number;
    })[]
  >();
  for (const s of sessionsRes.data ?? []) {
    const arr = sessionsByProg.get(s.program_id) ?? [];
    arr.push({ ...s, occupied_seats: occupiedBySession.get(s.id) ?? 0 });
    sessionsByProg.set(s.program_id, arr);
  }

  return {
    items: programs.map((p) => ({
      ...p,
      summary: p.description.replaceAll(/<!--[\s\S]*?-->/g, "").trim(),
      culture_name: cultureNameById.get(p.culture_id) ?? "Budaya Nusantara",
      status_label: PUBLISHABLE_STATUS_LABELS[p.status] ?? p.status,
      milestones: milestonesByProg.get(p.id) ?? [],
      sessions: sessionsByProg.get(p.id) ?? [],
    })),
    cultures: culturesRes.data ?? [],
  };
}

export async function createPartnerProgram(
  ctx: VerifiedPartnerContext,
  input: {
    type: "regeneration" | "experience";
    culture_id: string;
    title: string;
    summary: string;
    region: string;
    category: string;
    capacity: number;
    format: "in_person" | "online" | "hybrid";
    duration_weeks: number;
    duration_hours: number;
    price: number;
    requirements: string;
    expected_outcome: string;
  },
): Promise<
  | { ok: true; id: string; status: "draft" }
  | { ok: false; status: number; code: string; message: string }
> {
  const { client, admin, profile, partner } = ctx;
  const slug = slugifyTitle(input.title, randomUUID());
  const reqList = input.requirements
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  const metaComment =
    input.type === "regeneration"
      ? `\n<!-- warisan-regeneration-meta:${JSON.stringify({
          slug,
          category: input.category,
          region: input.region,
          format: input.format,
          duration_weeks: input.duration_weeks,
          requirements: reqList,
          expected_outcome: input.expected_outcome || null,
        })} -->`
      : `\n<!-- warisan-workshop-meta ${JSON.stringify({
          slug,
          category: input.category,
          region: input.region,
          duration_hours: input.duration_hours,
          price: input.price,
          requirements: reqList,
          expected_outcome: input.expected_outcome || null,
        })} -->`;

  // Uses user-scoped client so RLS `program_owner_create` enforces verified partner & status='draft'
  const { data: created, error } = await client
    .from("programs")
    .insert({
      culture_id: input.culture_id,
      partner_id: partner.id,
      type: input.type,
      title: input.title,
      description: `${input.summary}${metaComment}`,
      capacity: input.capacity,
    })
    .select("id")
    .single();

  if (error || !created) {
    return {
      ok: false,
      status: 400,
      code: "PROGRAM_CREATE_FAILED",
      message: "Draf kegiatan gagal dibuat. Pastikan data valid.",
    };
  }

  if (input.type === "regeneration") {
    await client.from("program_mentors").insert({
      program_id: created.id,
      mentor_id: profile.id,
    });
  }

  await recordPartnerAuditLog(admin, {
    actorId: profile.id,
    action:
      input.type === "regeneration"
        ? "partner_regeneration_created"
        : "partner_workshop_created",
    entityType: "program",
    entityId: created.id,
    metadata: { partner_id: partner.id, type: input.type, slug },
  });

  return { ok: true, id: created.id, status: "draft" };
}

export async function updatePartnerProgram(
  ctx: VerifiedPartnerContext,
  programId: string,
  input: {
    title?: string;
    summary?: string;
    capacity?: number;
    action?: "save_draft" | "submit_review" | "archive";
  },
): Promise<
  | { ok: true; id: string; status: string }
  | { ok: false; status: number; code: string; message: string }
> {
  const { client, admin, profile, partner } = ctx;
  const owned = await assertPartnerOwnsProgram(admin, partner.id, programId);
  if (!owned) {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      message: "Anda tidak berwenang mengelola kegiatan milik mitra lain.",
    };
  }

  let nextStatus = owned.status as PublishableStatus;
  if (input.action === "submit_review") nextStatus = "pending_review";
  else if (input.action === "archive") nextStatus = "archived";
  else if (input.action === "save_draft") nextStatus = "draft";

  if (
    !canPartnerTransitionStatus(owned.status as PublishableStatus, nextStatus)
  ) {
    return {
      ok: false,
      status: 409,
      code: "INVALID_STATUS_TRANSITION",
      message: `Status "${owned.status}" tidak dapat diubah menjadi "${nextStatus}" oleh Mitra.`,
    };
  }

  const metaMatch = owned.description.match(/<!--[\s\S]*?-->/);
  const updatedDesc = input.summary
    ? `${input.summary}${metaMatch ? `\n${metaMatch[0]}` : ""}`
    : undefined;

  const { error } = await client
    .from("programs")
    .update({
      ...(input.title ? { title: input.title } : {}),
      ...(updatedDesc ? { description: updatedDesc } : {}),
      ...(input.capacity !== undefined ? { capacity: input.capacity } : {}),
      status: nextStatus,
    })
    .eq("id", programId);

  if (error) {
    return {
      ok: false,
      status: 409,
      code: "PROGRAM_UPDATE_FAILED",
      message: error.message.includes("capacity")
        ? "Kapasitas baru lebih kecil dari jumlah peserta aktif."
        : "Perubahan kegiatan gagal disimpan.",
    };
  }

  await recordPartnerAuditLog(admin, {
    actorId: profile.id,
    action: "partner_program_updated",
    entityType: "program",
    entityId: programId,
    metadata: { partner_id: partner.id, status: nextStatus },
  });

  return { ok: true, id: programId, status: nextStatus };
}

export async function createPartnerMilestone(
  ctx: VerifiedPartnerContext,
  programId: string,
  input: { title: string; description: string; sort_order: number },
): Promise<
  | { ok: true; id: string }
  | { ok: false; status: number; code: string; message: string }
> {
  const { client, admin, profile, partner } = ctx;
  const owned = await assertPartnerOwnsProgram(admin, partner.id, programId);
  if (!owned) {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      message: "Anda tidak berwenang menambah milestone pada program ini.",
    };
  }
  if (owned.type !== "regeneration") {
    return {
      ok: false,
      status: 400,
      code: "INVALID_PROGRAM_TYPE",
      message: "Milestone hanya berlaku untuk Program Regenerasi.",
    };
  }

  const { data, error } = await client
    .from("program_milestones")
    .insert({
      program_id: programId,
      title: input.title,
      description: input.description,
      sort_order: input.sort_order,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      status: 409,
      code: "MILESTONE_CREATE_FAILED",
      message:
        "Milestone gagal ditambahkan (pastikan nomor urut belum dipakai).",
    };
  }

  await recordPartnerAuditLog(admin, {
    actorId: profile.id,
    action: "partner_milestone_created",
    entityType: "program_milestone",
    entityId: data.id,
    metadata: { program_id: programId, sort_order: input.sort_order },
  });

  return { ok: true, id: data.id };
}

export async function createPartnerWorkshopSession(
  ctx: VerifiedPartnerContext,
  programId: string,
  input: {
    starts_at: string;
    ends_at: string;
    capacity: number;
    price: number;
    location_name: string;
    province: string;
    city: string;
    location_visibility: "public" | "private";
  },
): Promise<
  | { ok: true; id: string }
  | { ok: false; status: number; code: string; message: string }
> {
  const { client, admin, profile, partner } = ctx;
  const owned = await assertPartnerOwnsProgram(admin, partner.id, programId);
  if (!owned) {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      message:
        "Anda tidak berwenang menambah sesi pada kegiatan milik mitra lain.",
    };
  }
  if (owned.type !== "experience") {
    return {
      ok: false,
      status: 400,
      code: "INVALID_PROGRAM_TYPE",
      message:
        "Sesi jadwal workshop hanya berlaku untuk kegiatan bertipe experience.",
    };
  }

  const { data, error } = await client
    .from("program_sessions")
    .insert({
      program_id: programId,
      starts_at: input.starts_at,
      ends_at: input.ends_at,
      capacity: input.capacity,
      price: input.price,
      location_name: input.location_name,
      province: input.province,
      city: input.city || null,
      location_visibility: input.location_visibility,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      status: 400,
      code: "SESSION_CREATE_FAILED",
      message:
        "Sesi workshop gagal dibuat. Periksa rentang jadwal dan kapasitas.",
    };
  }

  await recordPartnerAuditLog(admin, {
    actorId: profile.id,
    action: "partner_session_created",
    entityType: "program_session",
    entityId: data.id,
    metadata: {
      program_id: programId,
      capacity: input.capacity,
      price: input.price,
    },
  });

  return { ok: true, id: data.id };
}

export async function updatePartnerWorkshopSession(
  ctx: VerifiedPartnerContext,
  programId: string,
  input: {
    session_id: string;
    starts_at?: string;
    ends_at?: string;
    capacity?: number;
    location_name?: string;
  },
): Promise<
  | { ok: true; id: string }
  | { ok: false; status: number; code: string; message: string }
> {
  const { client, admin, profile, partner } = ctx;
  const owned = await assertPartnerOwnsProgram(admin, partner.id, programId);
  if (!owned) {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      message: "Anda tidak berwenang mengubah sesi milik mitra lain.",
    };
  }

  const { data: session } = await admin
    .from("program_sessions")
    .select("id, program_id, starts_at, ends_at, capacity")
    .eq("id", input.session_id)
    .eq("program_id", programId)
    .maybeSingle();

  if (!session) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Sesi tidak ditemukan pada workshop ini.",
    };
  }

  const { data: bookings } = await admin
    .from("bookings")
    .select("user_id, status")
    .eq("session_id", session.id);

  const activeBookings = (bookings ?? []).filter(
    (b) =>
      b.status === "confirmed" ||
      b.status === "completed" ||
      b.status === "pending" ||
      b.status === "awaiting_payment",
  );

  if (input.capacity !== undefined) {
    const capCheck = validateSessionCapacityUpdate(
      input.capacity,
      activeBookings.length,
    );
    if (!capCheck.ok) {
      return {
        ok: false,
        status: 409,
        code: "CAPACITY_BELOW_OCCUPIED",
        message: capCheck.message,
      };
    }
  }

  const { error } = await client
    .from("program_sessions")
    .update({
      ...(input.starts_at ? { starts_at: input.starts_at } : {}),
      ...(input.ends_at ? { ends_at: input.ends_at } : {}),
      ...(input.capacity !== undefined ? { capacity: input.capacity } : {}),
      ...(input.location_name ? { location_name: input.location_name } : {}),
    })
    .eq("id", session.id);

  if (error) {
    return {
      ok: false,
      status: 400,
      code: "SESSION_UPDATE_FAILED",
      message: "Pembaruan sesi gagal disimpan.",
    };
  }

  // Notify affected participants when schedule changes
  if (
    (input.starts_at && input.starts_at !== session.starts_at) ||
    (input.ends_at && input.ends_at !== session.ends_at)
  ) {
    const uniqueUsers = Array.from(
      new Set(activeBookings.map((b) => b.user_id)),
    );
    await Promise.all(
      uniqueUsers.map((uid) =>
        createSystemNotification({
          userId: uid,
          type: "system_info",
          title: `Pembaruan Jadwal Workshop "${owned.title}"`,
          message:
            "Penyelenggara memperbarui jadwal sesi workshop Anda. Periksa detail jadwal terbaru pada halaman Aktivitas.",
          href: "/aktivitas",
        }),
      ),
    );
  }

  await recordPartnerAuditLog(admin, {
    actorId: profile.id,
    action: "partner_session_updated",
    entityType: "program_session",
    entityId: session.id,
    metadata: { program_id: programId },
  });

  return { ok: true, id: session.id };
}
