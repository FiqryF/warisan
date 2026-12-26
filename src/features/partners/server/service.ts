import "server-only";
import {
  catalogueName,
  catalogueSummary,
} from "@/features/discovery/catalogue-copy";
import { createHash, randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.generated";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { buildPublicAvatarUrl } from "@/features/profile/server/service";
import { createSystemNotification } from "@/features/notifications/server/service";
import { extractProgramMeta } from "@/features/regeneration/engine";
import { extractWorkshopMeta } from "@/features/experiences/engine";
import {
  PARTNER_DOC_BUCKET,
  PARTNER_STATUS_LABELS,
  PARTNER_TYPE_LABELS,
  validatePartnerDocumentMagicBytes,
  type OwnPartnerApplicationStatus,
  type PartnerApplicationInput,
  type PartnerListQuery,
  type PublicPractitionerDetail,
  type PublicPractitionerSummary,
} from "../schemas";

function extractPublicPartnerMeta(
  contactInfo: unknown,
  name: string,
): {
  region: string;
  expertise: string;
  community_name: string | null;
  experience_summary: string | null;
  is_demo: boolean;
} {
  const obj =
    contactInfo &&
    typeof contactInfo === "object" &&
    !Array.isArray(contactInfo)
      ? (contactInfo as Record<string, unknown>)
      : {};
  const region =
    typeof obj.region === "string" && obj.region.trim()
      ? obj.region.trim()
      : "Indonesia";
  const expertise =
    typeof obj.expertise === "string" && obj.expertise.trim()
      ? obj.expertise.trim()
      : "Pelestarian Budaya Nusantara";
  const community_name =
    typeof obj.community_name === "string" && obj.community_name.trim()
      ? obj.community_name.trim()
      : null;
  const experience_summary =
    typeof obj.experience_summary === "string" && obj.experience_summary.trim()
      ? obj.experience_summary.trim()
      : null;
  const is_demo =
    obj.is_demo === true ||
    name.toLowerCase().includes("demo") ||
    name.toLowerCase().includes("demonstrasi");

  return { region, expertise, community_name, experience_summary, is_demo };
}

function stripDemoTag(raw: string): string {
  const text = raw.replaceAll(/<!--[\s\S]*?-->/g, "").trim();
  return /^Profil mentor demonstrasi/i.test(text) ? "" : text;
}

export async function listPublicPractitioners(
  query: PartnerListQuery,
): Promise<{
  items: PublicPractitionerSummary[];
  total: number;
  page: number;
  page_size: number;
  filters: { regions: string[]; types: string[]; expertises: string[] };
}> {
  const admin = createPrivilegedSupabaseClient();
  const [partnersRes, programsRes, reviewsRes] = await Promise.all([
    admin
      .from("partners")
      .select("id, owner_id, name, type, description, contact_info, status")
      .eq("status", "verified")
      .order("name", { ascending: true }),
    admin
      .from("programs")
      .select("id, partner_id, type")
      .eq("status", "published"),
    admin
      .from("reviews")
      .select("id, booking_id, rating, status")
      .eq("status", "published"),
  ]);

  const partners = partnersRes.data ?? [];
  const ownerIds = partners.map((p) => p.owner_id);
  const profilesRes =
    ownerIds.length > 0
      ? await admin
          .from("profiles")
          .select("id, avatar_path")
          .in("id", ownerIds)
      : { data: [] };

  const avatarByOwner = new Map<string, string | null>();
  for (const prof of profilesRes.data ?? []) {
    avatarByOwner.set(prof.id, buildPublicAvatarUrl(prof.avatar_path));
  }

  const programPartnerMap = new Map<string, string>();
  const regenCounts = new Map<string, number>();
  const workshopCounts = new Map<string, number>();
  for (const prog of programsRes.data ?? []) {
    programPartnerMap.set(prog.id, prog.partner_id);
    if (prog.type === "regeneration") {
      regenCounts.set(
        prog.partner_id,
        (regenCounts.get(prog.partner_id) ?? 0) + 1,
      );
    } else if (prog.type === "workshop") {
      workshopCounts.set(
        prog.partner_id,
        (workshopCounts.get(prog.partner_id) ?? 0) + 1,
      );
    }
  }

  // Compute published review aggregates per partner
  const publishedReviews = reviewsRes.data ?? [];
  const ratingSumByPartner = new Map<string, number>();
  const ratingCountByPartner = new Map<string, number>();

  if (publishedReviews.length > 0) {
    const bookingIds = publishedReviews.map((r) => r.booking_id);
    const { data: bookingRows } = await admin
      .from("bookings")
      .select("id, session_id")
      .in("id", bookingIds);
    const sessionIds = Array.from(
      new Set((bookingRows ?? []).map((b) => b.session_id)),
    );
    const { data: sessionRows } =
      sessionIds.length > 0
        ? await admin
            .from("program_sessions")
            .select("id, program_id")
            .in("id", sessionIds)
        : { data: [] };

    const sessionProgram = new Map(
      (sessionRows ?? []).map((s) => [s.id, s.program_id]),
    );
    const bookingPartner = new Map<string, string>();
    for (const b of bookingRows ?? []) {
      const pid = sessionProgram.get(b.session_id);
      const partnerId = pid ? programPartnerMap.get(pid) : undefined;
      if (partnerId) bookingPartner.set(b.id, partnerId);
    }

    for (const rev of publishedReviews) {
      const partnerId = bookingPartner.get(rev.booking_id);
      if (!partnerId) continue;
      ratingSumByPartner.set(
        partnerId,
        (ratingSumByPartner.get(partnerId) ?? 0) + rev.rating,
      );
      ratingCountByPartner.set(
        partnerId,
        (ratingCountByPartner.get(partnerId) ?? 0) + 1,
      );
    }
  }

  const allMapped: PublicPractitionerSummary[] = partners.map((p) => {
    const meta = extractPublicPartnerMeta(p.contact_info, p.name);
    const revCount = ratingCountByPartner.get(p.id) ?? 0;
    const revSum = ratingSumByPartner.get(p.id) ?? 0;
    return {
      id: p.id,
      name: catalogueName(p.name),
      type: p.type,
      type_label: PARTNER_TYPE_LABELS[p.type] ?? p.type,
      description: stripDemoTag(p.description ?? ""),
      region: meta.region,
      expertise: meta.expertise,
      community_name: meta.community_name,
      experience_summary: meta.experience_summary,
      verified: p.status === "verified",
      is_demo: meta.is_demo,
      avatar_url: avatarByOwner.get(p.owner_id) ?? null,
      regeneration_count: regenCounts.get(p.id) ?? 0,
      workshop_count: workshopCounts.get(p.id) ?? 0,
      average_rating:
        revCount > 0 ? Number((revSum / revCount).toFixed(2)) : null,
      review_count: revCount,
    };
  });

  const regions = Array.from(new Set(allMapped.map((i) => i.region))).sort(
    (a, b) => a.localeCompare(b, "id"),
  );
  const types = Array.from(new Set(allMapped.map((i) => i.type))).sort((a, b) =>
    a.localeCompare(b, "id"),
  );
  const expertises = Array.from(
    new Set(allMapped.map((i) => i.expertise)),
  ).sort((a, b) => a.localeCompare(b, "id"));

  const searchLower = query.search?.toLowerCase() ?? "";
  const filtered = allMapped.filter((item) => {
    if (
      searchLower &&
      !`${item.name} ${item.description} ${item.region} ${item.expertise}`
        .toLowerCase()
        .includes(searchLower)
    ) {
      return false;
    }
    if (
      query.region &&
      item.region.toLowerCase() !== query.region.toLowerCase()
    ) {
      return false;
    }
    if (query.type && item.type.toLowerCase() !== query.type.toLowerCase()) {
      return false;
    }
    if (
      query.expertise &&
      !item.expertise.toLowerCase().includes(query.expertise.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const start = (query.page - 1) * query.page_size;
  return {
    items: filtered.slice(start, start + query.page_size),
    total: filtered.length,
    page: query.page,
    page_size: query.page_size,
    filters: { regions, types, expertises },
  };
}

export async function readPublicPractitioner(
  partnerId: string,
): Promise<PublicPractitionerDetail | null> {
  const admin = createPrivilegedSupabaseClient();
  const { data: partner } = await admin
    .from("partners")
    .select("id, owner_id, name, type, description, contact_info, status")
    .eq("id", partnerId)
    .eq("status", "verified")
    .maybeSingle();

  if (!partner) return null;

  const [profileRes, programsRes] = await Promise.all([
    admin
      .from("profiles")
      .select("avatar_path")
      .eq("id", partner.owner_id)
      .maybeSingle(),
    admin
      .from("programs")
      .select("id, title, description, type, culture_id")
      .eq("partner_id", partner.id)
      .eq("status", "published")
      .order("title", { ascending: true }),
  ]);

  const programs = programsRes.data ?? [];
  const cultureIds = Array.from(new Set(programs.map((p) => p.culture_id)));
  const programIds = programs.map((p) => p.id);

  const [culturesRes, sessionsRes] = await Promise.all([
    cultureIds.length > 0
      ? admin
          .from("cultures")
          .select("id, slug, name")
          .in("id", cultureIds)
          .eq("status", "published")
      : Promise.resolve({ data: [] }),
    programIds.length > 0
      ? admin
          .from("program_sessions")
          .select("id, program_id")
          .in("program_id", programIds)
      : Promise.resolve({ data: [] }),
  ]);

  const sessionIds = (sessionsRes.data ?? []).map((s) => s.id);
  const sessionToProgram = new Map(
    (sessionsRes.data ?? []).map((s) => [s.id, s.program_id]),
  );
  const programTitleById = new Map(programs.map((p) => [p.id, p.title]));

  const reviewsList: PublicPractitionerDetail["reviews"] = [];
  if (sessionIds.length > 0) {
    const { data: bookings } = await admin
      .from("bookings")
      .select("id, user_id, session_id")
      .in("session_id", sessionIds);
    const bookingIds = (bookings ?? []).map((b) => b.id);
    if (bookingIds.length > 0) {
      const { data: rawReviews } = await admin
        .from("reviews")
        .select("id, booking_id, rating, comment, created_at")
        .in("booking_id", bookingIds)
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(20);

      const bookingById = new Map((bookings ?? []).map((b) => [b.id, b]));
      const reviewerIds = Array.from(
        new Set(
          (rawReviews ?? [])
            .map((r) => bookingById.get(r.booking_id)?.user_id)
            .filter((v): v is string => Boolean(v)),
        ),
      );
      const { data: reviewerProfiles } =
        reviewerIds.length > 0
          ? await admin
              .from("profiles")
              .select("id, full_name")
              .in("id", reviewerIds)
          : { data: [] };
      const reviewerNameById = new Map(
        (reviewerProfiles ?? []).map((p) => [p.id, p.full_name]),
      );

      for (const rev of rawReviews ?? []) {
        const b = bookingById.get(rev.booking_id);
        const progId = b ? sessionToProgram.get(b.session_id) : undefined;
        reviewsList.push({
          id: rev.id,
          rating: rev.rating,
          comment: rev.comment,
          created_at: rev.created_at,
          reviewer_name:
            (b ? reviewerNameById.get(b.user_id) : null) ?? "Peserta WARISAN",
          program_title:
            (progId ? programTitleById.get(progId) : null) ?? "Kegiatan Budaya",
        });
      }
    }
  }

  const meta = extractPublicPartnerMeta(partner.contact_info, partner.name);
  const regeneration_programs = programs
    .filter((p) => p.type === "regeneration")
    .map((p) => {
      const parsed = extractProgramMeta(p.id, p.title, p.description ?? "");
      return {
        id: p.id,
        slug: parsed.meta.slug,
        title: p.title,
        summary: catalogueSummary(
          parsed.summary || stripDemoTag(p.description),
        ).slice(0, 180),
        duration_weeks: parsed.meta.duration_weeks ?? 6,
        region: parsed.meta.region ?? meta.region,
        is_demo: meta.is_demo,
      };
    });

  const workshops = programs
    .filter((p) => p.type === "experience")
    .map((p) => {
      const parsed = extractWorkshopMeta(p.description, p.id);
      return {
        id: p.id,
        slug: parsed.meta.slug,
        title: p.title,
        summary: catalogueSummary(
          parsed.summary || stripDemoTag(p.description),
        ).slice(0, 180),
        price: Number(parsed.meta.price ?? 0),
        region: parsed.meta.region ?? meta.region,
        is_demo: meta.is_demo,
      };
    });

  const avgRating =
    reviewsList.length > 0
      ? Number(
          (
            reviewsList.reduce((acc, r) => acc + r.rating, 0) /
            reviewsList.length
          ).toFixed(2),
        )
      : null;

  return {
    id: partner.id,
    name: catalogueName(partner.name),
    type: partner.type,
    type_label: PARTNER_TYPE_LABELS[partner.type] ?? partner.type,
    description: stripDemoTag(partner.description ?? ""),
    region: meta.region,
    expertise: meta.expertise,
    community_name: meta.community_name,
    experience_summary: meta.experience_summary,
    verified: true,
    is_demo: meta.is_demo,
    avatar_url: buildPublicAvatarUrl(profileRes.data?.avatar_path ?? null),
    regeneration_count: regeneration_programs.length,
    workshop_count: workshops.length,
    average_rating: avgRating,
    review_count: reviewsList.length,
    cultures: (culturesRes.data ?? []).map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
    })),
    regeneration_programs,
    workshops,
    reviews: reviewsList,
  };
}

async function readApplication(
  admin: SupabaseClient<Database>,
  userId: string,
) {
  const { data: partner, error } = await admin
    .from("partners")
    .select(
      "id, name, type, description, contact_info, status, created_at, updated_at",
    )
    .eq("owner_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;

  if (!partner) return null;

  const { data: verif, error: verificationError } = await admin
    .from("partner_verifications")
    .select("status, document_path")
    .eq("partner_id", partner.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (verificationError) throw verificationError;

  const meta = extractPublicPartnerMeta(partner.contact_info, partner.name);
  return {
    id: partner.id,
    name: partner.name,
    type: partner.type,
    type_label: PARTNER_TYPE_LABELS[partner.type] ?? partner.type,
    description: partner.description,
    region: meta.region,
    expertise: meta.expertise,
    status: partner.status,
    status_label: PARTNER_STATUS_LABELS[partner.status] ?? partner.status,
    has_verification_document: Boolean(verif?.document_path),
    verification_status: verif?.status ?? null,
    created_at: partner.created_at,
    updated_at: partner.updated_at,
  };
}

// Call only with the profile ID from a verified request account. Document
// paths stay server-side and are reduced to a boolean in the response.
export async function readOwnPartnerApplication(
  userId: string,
): Promise<OwnPartnerApplicationStatus | null> {
  return readApplication(createPrivilegedSupabaseClient(), userId);
}

const pendingApplicationConflict = {
  ok: false,
  status: 409,
  code: "CONFLICT",
  message: "Pengajuan mitra Anda sudah masuk dan sedang menunggu verifikasi.",
} as const;

function applicationId(userId: string, previousId?: string) {
  // Concurrent requests for the same application round share a primary key.
  const hex = createHash("sha256")
    .update(`warisan:partner-application:${userId}:${previousId ?? "initial"}`)
    .digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export function logPartnerApplicationFailure(
  requestId: string,
  stage: string,
  code?: string,
) {
  process.stderr.write(
    JSON.stringify({
      event: "partner_application_failed",
      requestId,
      stage,
      code,
    }) + "\n",
  );
}

export async function submitPartnerApplication(params: {
  userId: string;
  requestId: string;
  input: PartnerApplicationInput;
  documentBytes?: Uint8Array | null;
}): Promise<
  | { ok: true; application: OwnPartnerApplicationStatus }
  | { ok: false; status: number; code: string; message: string }
> {
  const { userId, requestId, input, documentBytes } = params;
  const admin = createPrivilegedSupabaseClient();
  const existing = await readApplication(admin, userId);
  if (existing?.status === "pending" && existing.verification_status) {
    return pendingApplicationConflict;
  }
  if (existing && !["pending", "rejected"].includes(existing.status)) {
    return {
      ok: false,
      status: 409,
      code: "CONFLICT",
      message:
        existing.status === "verified"
          ? "Akun Anda sudah terdaftar sebagai Mitra terverifikasi."
          : "Akses Mitra Anda sedang ditangguhkan. Hubungi Administrator WARISAN.",
    };
  }

  let validatedDoc: { ext: "pdf" | "jpg" | "png"; mime: string } | null = null;
  if (documentBytes && documentBytes.byteLength > 0) {
    const docCheck = validatePartnerDocumentMagicBytes(documentBytes);
    if (!docCheck.ok) {
      return {
        ok: false,
        status: 422,
        code: "VALIDATION_ERROR",
        message: docCheck.message,
      };
    }
    validatedDoc = { ext: docCheck.ext, mime: docCheck.mime };
  }

  const contactInfo = {
    region: input.region,
    expertise: input.expertise,
    ...(input.community_name ? { community_name: input.community_name } : {}),
    ...(input.experience_summary
      ? { experience_summary: input.experience_summary }
      : {}),
  };

  const resume = existing?.status === "pending" ? existing : null;
  const id = resume?.id ?? applicationId(userId, existing?.id);
  let docPath: string | null = null;
  const bucket = admin.storage.from(PARTNER_DOC_BUCKET);
  if (validatedDoc && documentBytes) {
    const path = `${id}/${randomUUID()}.${validatedDoc.ext}`;
    const { error } = await bucket.upload(path, documentBytes, {
      contentType: validatedDoc.mime,
      upsert: false,
    });
    if (error) {
      logPartnerApplicationFailure(requestId, "upload", error.name);
      return {
        ok: false,
        status: 503,
        code: "DOCUMENT_UPLOAD_FAILED",
        message:
          "Dokumen pendukung gagal diunggah. Coba unggah kembali atau kirim pengajuan tanpa dokumen.",
      };
    }
    docPath = path;
  }

  async function removeDocument() {
    if (!docPath) return;
    const { error } = await bucket.remove([docPath]);
    if (error)
      logPartnerApplicationFailure(requestId, "document_cleanup", error.name);
  }

  // The caller supplies only its verified account ID. No privileged columns,
  // document paths, or status are accepted from the browser.
  const { data: created, error: createErr } = resume
    ? { data: resume, error: null }
    : await admin
        .from("partners")
        .insert({
          id,
          owner_id: userId,
          name: input.name,
          type: input.type,
          description: input.description,
          contact_info: contactInfo,
          status: "pending",
        })
        .select("id, name, type, description, status, created_at, updated_at")
        .single();

  if (createErr || !created) {
    await removeDocument();
    if (createErr?.code === "23505") return pendingApplicationConflict;
    logPartnerApplicationFailure(requestId, "partner_insert", createErr?.code);
    if (createErr?.code === "23514") {
      return {
        ok: false,
        status: 422,
        code: "VALIDATION_ERROR",
        message:
          "Data pengajuan tidak memenuhi syarat. Periksa jenis mitra dan isian formulir.",
      };
    }
    return {
      ok: false,
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      message:
        "Data Mitra gagal disimpan. Coba lagi dan sertakan ID permintaan jika masalah berulang.",
    };
  }

  const { error: verificationErr } = await admin
    .from("partner_verifications")
    .insert({
      id,
      partner_id: created.id,
      document_path: docPath,
      status: "pending",
    });
  if (verificationErr) {
    const { data: saved, error: lookupErr } = await admin
      .from("partner_verifications")
      .select("document_path")
      .eq("id", id)
      .maybeSingle();
    if (!lookupErr && (!saved || saved.document_path !== docPath)) {
      await removeDocument();
    }
    if (verificationErr.code === "23505") return pendingApplicationConflict;
    logPartnerApplicationFailure(
      requestId,
      "verification_insert",
      verificationErr.code,
    );
    return {
      ok: false,
      status: 503,
      code: "VERIFICATION_CREATE_FAILED",
      message:
        "Antrean verifikasi belum dapat dibuat. Kirim ulang untuk melanjutkan pengajuan yang sama.",
    };
  }

  const notification = await createSystemNotification({
    userId,
    type: "partner_applied",
    title: "Pengajuan Mitra Budaya Diterima",
    message: `Pengajuan "${created.name}" telah diterima dan menunggu verifikasi Administrator WARISAN.`,
    href: "/profil/daftar-mitra",
  });
  if (!notification.id) logPartnerApplicationFailure(requestId, "notification");

  return {
    ok: true,
    application: {
      id: created.id,
      name: created.name,
      type: created.type,
      type_label: PARTNER_TYPE_LABELS[created.type] ?? created.type,
      description: created.description,
      region: resume?.region ?? input.region,
      expertise: resume?.expertise ?? input.expertise,
      status: created.status,
      status_label: PARTNER_STATUS_LABELS[created.status] ?? created.status,
      has_verification_document: Boolean(docPath),
      verification_status: "pending",
      created_at: created.created_at,
      updated_at: created.updated_at,
    },
  };
}
