import "server-only";
import { createHash } from "node:crypto";
import type { Json } from "@/types/database.generated";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { resolveAiRuntimeConfig } from "@/lib/ai/config";
import { getAiTransport } from "@/lib/ai/provider";
import {
  computeAdminFinancialSummary,
  validateExternalKnowledgeUrl,
} from "../schemas";
import {
  recordAdminAuditLog,
  verifyAdminReauthPassword,
  type VerifiedAdminContext,
} from "./guard";
import { REVIEW_STATUS_LABELS } from "@/features/reviews/schemas";
import {
  TRANSACTION_STATUS_LABELS,
  formatSafePaymentMethod,
} from "@/features/transactions/schemas";

export async function listAdminCompetencyOversight() {
  const admin = createPrivilegedSupabaseClient();
  const [
    evalsRes,
    validationsRes,
    skillsRes,
    appsRes,
    programsRes,
    profilesRes,
  ] = await Promise.all([
    admin
      .from("skill_evaluations")
      .select("id, application_id, mentor_id, score, result, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    admin
      .from("skill_validations")
      .select("id, evaluation_id, skill_id, level, status, validated_at")
      .order("validated_at", { ascending: false })
      .limit(100),
    admin.from("skills").select("id, name"),
    admin
      .from("program_applications")
      .select("id, program_id, user_id, status"),
    admin.from("programs").select("id, title"),
    admin.from("profiles").select("id, full_name"),
  ]);

  const skillName = new Map((skillsRes.data ?? []).map((s) => [s.id, s.name]));
  const appById = new Map((appsRes.data ?? []).map((a) => [a.id, a]));
  const progName = new Map(
    (programsRes.data ?? []).map((p) => [p.id, p.title]),
  );
  const profName = new Map(
    (profilesRes.data ?? []).map((p) => [p.id, p.full_name]),
  );
  const evalById = new Map((evalsRes.data ?? []).map((e) => [e.id, e]));

  return (validationsRes.data ?? []).map((v) => {
    const ev = evalById.get(v.evaluation_id);
    const app = ev ? appById.get(ev.application_id) : null;
    return {
      id: v.id,
      skill_name: skillName.get(v.skill_id) ?? "Keterampilan Budaya",
      level: v.level,
      status: v.status,
      validated_at: v.validated_at,
      learner_name: app ? (profName.get(app.user_id) ?? "Peserta") : "Peserta",
      mentor_name: ev ? (profName.get(ev.mentor_id) ?? "Mentor") : "Mentor",
      program_title: app
        ? (progName.get(app.program_id) ?? "Program Regenerasi")
        : "Program Regenerasi",
      evaluation_score: ev ? Number(ev.score) : null,
      evaluation_result: ev?.result ?? null,
    };
  });
}

export async function revokeAdminCompetencyValidation(
  ctx: VerifiedAdminContext,
  validationId: string,
  input: { reason: string; reauth_password: string },
): Promise<
  | { ok: true; id: string; status: "revoked" }
  | { ok: false; status: number; code: string; message: string }
> {
  const { admin, profile, email } = ctx;
  const reauth = await verifyAdminReauthPassword(email, input.reauth_password);
  if (!reauth.ok) {
    return {
      ok: false,
      status: 403,
      code: "REAUTH_FAILED",
      message: reauth.message,
    };
  }

  const { data: current } = await admin
    .from("skill_validations")
    .select("id, status")
    .eq("id", validationId)
    .maybeSingle();

  if (!current) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Catatan validasi kompetensi tidak ditemukan.",
    };
  }
  if (current.status === "revoked") {
    return {
      ok: false,
      status: 409,
      code: "ALREADY_REVOKED",
      message: "Validasi kompetensi ini sudah berstatus dicabut.",
    };
  }

  const { error } = await admin
    .from("skill_validations")
    .update({ status: "revoked" })
    .eq("id", validationId);

  if (error) {
    return {
      ok: false,
      status: 400,
      code: "REVOKE_FAILED",
      message: "Gagal mencabut validasi kompetensi.",
    };
  }

  await recordAdminAuditLog(admin, {
    actorId: profile.id,
    action: "admin_competency_revoked",
    entityType: "skill_validation",
    entityId: validationId,
    reason: input.reason,
  });

  return { ok: true, id: validationId, status: "revoked" };
}

export async function listAdminReviews() {
  const admin = createPrivilegedSupabaseClient();
  const [reviewsRes, bookingsRes, sessionsRes, programsRes, profilesRes] =
    await Promise.all([
      admin
        .from("reviews")
        .select("id, booking_id, rating, comment, status, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
      admin.from("bookings").select("id, user_id, session_id, status"),
      admin.from("program_sessions").select("id, program_id"),
      admin.from("programs").select("id, title"),
      admin.from("profiles").select("id, full_name"),
    ]);

  const bkMap = new Map((bookingsRes.data ?? []).map((b) => [b.id, b]));
  const sessMap = new Map((sessionsRes.data ?? []).map((s) => [s.id, s]));
  const progMap = new Map((programsRes.data ?? []).map((p) => [p.id, p.title]));
  const profMap = new Map(
    (profilesRes.data ?? []).map((p) => [p.id, p.full_name]),
  );

  return (reviewsRes.data ?? []).map((r) => {
    const bk = bkMap.get(r.booking_id);
    const sess = bk ? sessMap.get(bk.session_id) : null;
    return {
      id: r.id,
      booking_id: r.booking_id,
      booking_status: bk?.status ?? "unknown",
      rating: r.rating,
      comment: r.comment ?? "",
      status: r.status,
      status_label: REVIEW_STATUS_LABELS[r.status] ?? r.status,
      reviewer_name: bk ? (profMap.get(bk.user_id) ?? "Peserta") : "Peserta",
      program_title: sess
        ? (progMap.get(sess.program_id) ?? "Workshop Budaya")
        : "Workshop Budaya",
      created_at: r.created_at,
    };
  });
}

export async function moderateAdminReview(
  ctx: VerifiedAdminContext,
  reviewId: string,
  input: { status: "published" | "rejected" | "archived"; reason: string },
): Promise<
  | { ok: true; id: string; status: string }
  | { ok: false; status: number; code: string; message: string }
> {
  const { admin, profile } = ctx;
  const { data: review } = await admin
    .from("reviews")
    .select("id, booking_id, status")
    .eq("id", reviewId)
    .maybeSingle();

  if (!review) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Ulasan tidak ditemukan.",
    };
  }

  // Enforce eligibility before publishing
  if (input.status === "published") {
    const { data: bk } = await admin
      .from("bookings")
      .select("status")
      .eq("id", review.booking_id)
      .maybeSingle();
    if (!bk || bk.status !== "completed") {
      return {
        ok: false,
        status: 409,
        code: "INELIGIBLE_REVIEW",
        message:
          "Ulasan tidak memenuhi syarat kehadiran selesai untuk diterbitkan.",
      };
    }
  }

  const { error } = await admin
    .from("reviews")
    .update({ status: input.status })
    .eq("id", reviewId);

  if (error) {
    return {
      ok: false,
      status: 400,
      code: "MODERATION_FAILED",
      message: "Status ulasan gagal diperbarui.",
    };
  }

  await recordAdminAuditLog(admin, {
    actorId: profile.id,
    action: `admin_review_${input.status}`,
    entityType: "review",
    entityId: reviewId,
    reason: input.reason,
    metadata: { previous_status: review.status, next_status: input.status },
  });

  return { ok: true, id: reviewId, status: input.status };
}

export async function listAdminTransactions(options?: { status?: string }) {
  const admin = createPrivilegedSupabaseClient();
  const [txRes, bkRes, sessRes, progRes, partRes, profRes] = await Promise.all([
    admin
      .from("transactions")
      .select(
        "id, booking_id, amount, payment_method, status, paid_at, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(150),
    admin
      .from("bookings")
      .select("id, session_id, user_id, total_price, status, created_at")
      .order("created_at", { ascending: false })
      .limit(150),
    admin.from("program_sessions").select("id, program_id, starts_at"),
    admin.from("programs").select("id, title, partner_id"),
    admin.from("partners").select("id, name"),
    admin.from("profiles").select("id, full_name"),
  ]);

  const bkMap = new Map((bkRes.data ?? []).map((b) => [b.id, b]));
  const sessMap = new Map((sessRes.data ?? []).map((s) => [s.id, s]));
  const progMap = new Map((progRes.data ?? []).map((p) => [p.id, p]));
  const partMap = new Map((partRes.data ?? []).map((p) => [p.id, p.name]));
  const profMap = new Map((profRes.data ?? []).map((p) => [p.id, p.full_name]));

  const rows = (txRes.data ?? []).map((t) => {
    const bk = bkMap.get(t.booking_id);
    const sess = bk ? sessMap.get(bk.session_id) : null;
    const prog = sess ? progMap.get(sess.program_id) : null;
    return {
      id: t.id,
      booking_id: t.booking_id,
      workshop_title: prog?.title ?? "Workshop Budaya",
      partner_name: prog ? (partMap.get(prog.partner_id) ?? "Mitra") : "Mitra",
      participant_name: bk ? (profMap.get(bk.user_id) ?? "Peserta") : "Peserta",
      amount: Number(t.amount),
      is_free: Number(t.amount) === 0,
      payment_status: t.status,
      payment_status_label: TRANSACTION_STATUS_LABELS[t.status] ?? t.status,
      booking_status: bk?.status ?? "unknown",
      payment_method_label: formatSafePaymentMethod(t.payment_method),
      paid_at: t.paid_at,
      created_at: t.created_at,
    };
  });

  const summary = computeAdminFinancialSummary(
    rows.map((r) => ({
      status: r.payment_status,
      amount: r.amount,
      is_free: r.is_free,
    })),
  );

  const filtered =
    options?.status && options.status !== "all"
      ? rows.filter((r) => r.payment_status === options.status)
      : rows;

  return { items: filtered, summary };
}

export async function listAdminKnowledgeSources() {
  const admin = createPrivilegedSupabaseClient();
  const [sourcesRes, chunksRes] = await Promise.all([
    admin
      .from("knowledge_sources")
      .select(
        "id, title, publisher, source_type, source_url, access_level, verification_status, status, rights_metadata, version, created_at, updated_at",
      )
      .order("updated_at", { ascending: false }),
    admin.from("knowledge_chunks").select("source_id"),
  ]);

  const chunkCount = new Map<string, number>();
  for (const c of chunksRes.data ?? []) {
    chunkCount.set(c.source_id, (chunkCount.get(c.source_id) ?? 0) + 1);
  }

  return (sourcesRes.data ?? []).map((s) => {
    const rm =
      s.rights_metadata &&
      typeof s.rights_metadata === "object" &&
      !Array.isArray(s.rights_metadata)
        ? (s.rights_metadata as Record<string, unknown>)
        : {};
    return {
      ...s,
      ai_allowed: rm.ai_allowed !== false,
      chunks_count: chunkCount.get(s.id) ?? 0,
    };
  });
}

export async function createAdminKnowledgeSource(
  ctx: VerifiedAdminContext,
  input: {
    title: string;
    publisher: string;
    source_type: string;
    source_url?: string;
    license_info: string;
    content_text?: string;
    ai_allowed: boolean;
  },
): Promise<
  | { ok: true; id: string; status: "draft" }
  | { ok: false; status: number; code: string; message: string }
> {
  const { admin, profile } = ctx;
  const urlCheck = validateExternalKnowledgeUrl(input.source_url ?? "");
  if (!urlCheck.ok) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_SOURCE_URL",
      message: urlCheck.message,
    };
  }

  const contentHash = createHash("sha256")
    .update(input.content_text || `${input.title}:${input.publisher}`)
    .digest("hex");

  const { data: created, error } = await admin
    .from("knowledge_sources")
    .insert({
      title: input.title,
      publisher: input.publisher,
      source_type: input.source_type,
      source_url: urlCheck.normalized || null,
      content_hash: contentHash,
      access_level: "public",
      verification_status: "pending",
      status: "draft",
      rights_metadata: {
        license_info: input.license_info,
        ai_allowed: input.ai_allowed,
        ...(input.content_text
          ? { candidate_content: input.content_text }
          : {}),
      } as NonNullable<Json>,
    })
    .select("id")
    .single();

  if (error || !created) {
    return {
      ok: false,
      status: 400,
      code: "SOURCE_CREATE_FAILED",
      message: "Kandidat sumber pengetahuan gagal disimpan.",
    };
  }

  await recordAdminAuditLog(admin, {
    actorId: profile.id,
    action: "admin_knowledge_source_created",
    entityType: "knowledge_source",
    entityId: created.id,
    metadata: { title: input.title, source_type: input.source_type },
  });

  return { ok: true, id: created.id, status: "draft" };
}

export async function updateAdminKnowledgeSource(
  ctx: VerifiedAdminContext,
  sourceId: string,
  input: {
    action: "approve_publish" | "deactivate" | "archive" | "update_meta";
    title?: string;
    publisher?: string;
    ai_allowed?: boolean;
    reason?: string;
  },
): Promise<
  | { ok: true; id: string; status: string; ai_allowed: boolean }
  | { ok: false; status: number; code: string; message: string }
> {
  const { admin, profile } = ctx;
  const { data: current } = await admin
    .from("knowledge_sources")
    .select("id, status, rights_metadata")
    .eq("id", sourceId)
    .maybeSingle();

  if (!current) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Sumber pengetahuan AI tidak ditemukan.",
    };
  }

  const existingRm =
    current.rights_metadata &&
    typeof current.rights_metadata === "object" &&
    !Array.isArray(current.rights_metadata)
      ? (current.rights_metadata as Record<string, unknown>)
      : {};

  let nextStatus = current.status;
  let nextAllowed = existingRm.ai_allowed !== false;

  if (input.action === "approve_publish") {
    if (current.status === "draft") {
      await admin
        .from("knowledge_sources")
        .update({ status: "pending_review" })
        .eq("id", sourceId);
    }
    nextStatus = "published";
    nextAllowed = true;
    await admin
      .from("knowledge_sources")
      .update({
        status: "published",
        verification_status: "verified",
        access_level: "public",
        reviewed_by: profile.id,
        reviewed_at: new Date().toISOString(),
        rights_metadata: {
          ...existingRm,
          ai_allowed: true,
        } as NonNullable<Json>,
      })
      .eq("id", sourceId);
  } else if (input.action === "deactivate") {
    nextAllowed = false;
    await admin
      .from("knowledge_sources")
      .update({
        rights_metadata: {
          ...existingRm,
          ai_allowed: false,
        } as NonNullable<Json>,
      })
      .eq("id", sourceId);
  } else if (input.action === "archive") {
    nextStatus = "archived";
    nextAllowed = false;
    await admin
      .from("knowledge_sources")
      .update({
        ...(current.status === "published" ? { status: "archived" } : {}),
        rights_metadata: {
          ...existingRm,
          ai_allowed: false,
        } as NonNullable<Json>,
      })
      .eq("id", sourceId);
  } else {
    nextAllowed = input.ai_allowed ?? nextAllowed;
    await admin
      .from("knowledge_sources")
      .update({
        ...(input.title ? { title: input.title } : {}),
        ...(input.publisher ? { publisher: input.publisher } : {}),
        rights_metadata: {
          ...existingRm,
          ai_allowed: nextAllowed,
        } as NonNullable<Json>,
      })
      .eq("id", sourceId);
  }

  await recordAdminAuditLog(admin, {
    actorId: profile.id,
    action: `admin_knowledge_source_${input.action}`,
    entityType: "knowledge_source",
    entityId: sourceId,
    reason: input.reason ?? `Aksi ${input.action} oleh Admin`,
    metadata: { status: nextStatus, ai_allowed: nextAllowed },
  });

  return {
    ok: true,
    id: sourceId,
    status: nextStatus,
    ai_allowed: nextAllowed,
  };
}

export async function ingestAdminKnowledgeSource(
  ctx: VerifiedAdminContext,
  sourceId: string,
): Promise<
  | { ok: true; id: string; chunks_ingested: number }
  | { ok: false; status: number; code: string; message: string }
> {
  const { admin, profile } = ctx;
  const { data: source } = await admin
    .from("knowledge_sources")
    .select("id, title, status, verification_status, rights_metadata")
    .eq("id", sourceId)
    .maybeSingle();

  if (!source) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Sumber pengetahuan tidak ditemukan.",
    };
  }
  const meta =
    source.rights_metadata &&
    typeof source.rights_metadata === "object" &&
    !Array.isArray(source.rights_metadata)
      ? (source.rights_metadata as Record<string, unknown>)
      : {};
  const isAllowed = meta.ai_allowed !== false;
  if (source.status !== "published" || !isAllowed) {
    return {
      ok: false,
      status: 409,
      code: "SOURCE_NOT_ELIGIBLE",
      message:
        "Hanya sumber yang telah disetujui (published & ai_allowed) yang dapat diindeks.",
    };
  }

  const text =
    typeof meta.candidate_content === "string" && meta.candidate_content.trim()
      ? meta.candidate_content.trim()
      : "";

  if (!text) {
    return {
      ok: false,
      status: 400,
      code: "NO_CANDIDATE_CONTENT",
      message:
        "Sumber ini dikelola oleh skrip ingestion utama (`scripts/ingest-knowledge-base.mjs`) atau belum memiliki teks kandidat.",
    };
  }

  const aiRes = resolveAiRuntimeConfig();
  if (!aiRes.ready) {
    return {
      ok: false,
      status: 503,
      code: "AI_PROVIDER_UNAVAILABLE",
      message:
        "Kunci GEMINI_API_KEY belum dikonfigurasi untuk membuat embedding.",
    };
  }

  const embResult = await getAiTransport().embedText({
    text: text.slice(0, 4000),
    taskType: "RETRIEVAL_DOCUMENT",
    config: aiRes.config,
  });
  const chunkPayload = [
    {
      chunk_index: 0,
      content: text.slice(0, 4000),
      search_text: `${source.title}\n${text.slice(0, 4000)}`,
      embedding: `[${embResult.embedding.join(",")}]`,
      embedding_model: aiRes.config.embeddingModel,
      token_count: Math.max(1, Math.ceil(text.length / 4)),
      metadata: { ingested_by: "admin_dashboard", title: source.title },
    },
  ];

  const rpcCall = admin.rpc as unknown as (
    fn: string,
    args: Record<string, unknown>,
  ) => Promise<{ data: unknown; error: unknown }>;
  const { data: count, error } = await rpcCall(
    "warisan_replace_knowledge_chunks",
    {
      p_source_id: source.id,
      p_chunks: chunkPayload,
    },
  );

  if (error) {
    return {
      ok: false,
      status: 500,
      code: "INGESTION_FAILED",
      message: "Proses ingestion ke pgvector gagal dijalankan.",
    };
  }

  await recordAdminAuditLog(admin, {
    actorId: profile.id,
    action: "admin_knowledge_source_ingested",
    entityType: "knowledge_source",
    entityId: source.id,
    metadata: { chunks_ingested: Number(count ?? 1) },
  });

  return { ok: true, id: source.id, chunks_ingested: Number(count ?? 1) };
}

export async function readAdminAiMonitoringData() {
  const admin = createPrivilegedSupabaseClient();
  const aiRes = resolveAiRuntimeConfig();
  const provider = aiRes.ready ? aiRes.config.provider : aiRes.provider;
  const chatModel = aiRes.ready ? aiRes.config.chatModel : aiRes.chatModel;
  const embeddingModel = aiRes.ready
    ? aiRes.config.embeddingModel
    : aiRes.embeddingModel;
  const webSearch = aiRes.ready ? aiRes.config.webSearch : aiRes.webSearch;

  const [sourcesRes, chunksRes, logsRes] = await Promise.all([
    admin.from("knowledge_sources").select("id, status, rights_metadata"),
    admin.from("knowledge_chunks").select("id", { count: "exact", head: true }),
    admin
      .from("ai_request_logs")
      .select(
        "request_id, status, provider, model_name, latency_ms, input_tokens, output_tokens, error_code, feedback_rating, feedback_reason, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const sources = sourcesRes.data ?? [];
  const logs = logsRes.data ?? [];
  const latencies = logs
    .map((l) => l.latency_ms)
    .filter((v): v is number => typeof v === "number" && v > 0);
  const avgLatency =
    latencies.length > 0
      ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
      : null;

  const totalInputTokens = logs.reduce(
    (acc, l) => acc + (typeof l.input_tokens === "number" ? l.input_tokens : 0),
    0,
  );
  const totalOutputTokens = logs.reduce(
    (acc, l) =>
      acc + (typeof l.output_tokens === "number" ? l.output_tokens : 0),
    0,
  );

  const failedCount = logs.filter((l) => l.status === "failed").length;
  const errorRate =
    logs.length > 0 ? Math.round((failedCount / logs.length) * 100) : 0;

  return {
    config: {
      provider,
      chat_model: chatModel,
      embedding_model: embeddingModel,
      web_search_enabled: webSearch.enabled,
      web_search_provider: webSearch.provider,
      web_search_daily_limit: webSearch.maxPerDay,
    },
    metrics: {
      knowledge_sources_total: sources.length,
      knowledge_sources_active: sources.filter((s) => {
        const rm =
          s.rights_metadata &&
          typeof s.rights_metadata === "object" &&
          !Array.isArray(s.rights_metadata)
            ? (s.rights_metadata as Record<string, unknown>)
            : {};
        return s.status === "published" && rm.ai_allowed !== false;
      }).length,
      knowledge_chunks_total: chunksRes.count ?? 0,
      requests_total: logs.length,
      error_rate_percent: errorRate,
      avg_latency_ms: avgLatency,
      total_input_tokens: totalInputTokens > 0 ? totalInputTokens : null,
      total_output_tokens: totalOutputTokens > 0 ? totalOutputTokens : null,
      helpful_feedback_count: logs.filter((l) => l.feedback_rating === 1)
        .length,
      needs_improvement_count: logs.filter((l) => l.feedback_rating === -1)
        .length,
    },
    privacy_note:
      "Sesuai kebijakan privasi WARISAN Phase 7.11, isi percakapan pengguna tidak disimpan permanen di database; halaman ini hanya menampilkan metadata operasional & umpan balik agregat.",
    recent_logs: logs.slice(0, 20),
  };
}
