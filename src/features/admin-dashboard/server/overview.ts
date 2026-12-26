import "server-only";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { computeAdminFinancialSummary } from "../schemas";
import { resolveAiRuntimeConfig } from "@/lib/ai/config";

export interface AdminHeaderAlerts {
  readonly pending_partners: number;
  readonly pending_cultures: number;
  readonly pending_courses: number;
  readonly pending_programs: number;
  readonly pending_reviews: number;
  readonly transactions_needs_review: number;
  readonly total_alerts: number;
}

export const EMPTY_ADMIN_HEADER_ALERTS: AdminHeaderAlerts = {
  pending_partners: 0,
  pending_cultures: 0,
  pending_courses: 0,
  pending_programs: 0,
  pending_reviews: 0,
  transactions_needs_review: 0,
  total_alerts: 0,
};

export async function readAdminHeaderAlerts(): Promise<AdminHeaderAlerts> {
  const admin = createPrivilegedSupabaseClient();
  const [partners, cultures, courses, programs, reviews, txs] =
    await Promise.all([
      admin
        .from("partner_verifications")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      admin
        .from("cultures")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending_review"),
      admin
        .from("courses")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending_review"),
      admin
        .from("programs")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending_review"),
      admin
        .from("reviews")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      admin
        .from("transactions")
        .select("id", { count: "exact", head: true })
        .in("status", ["under_review", "review_required"]),
    ]);

  const pending_partners = partners.count ?? 0;
  const pending_cultures = cultures.count ?? 0;
  const pending_courses = courses.count ?? 0;
  const pending_programs = programs.count ?? 0;
  const pending_reviews = reviews.count ?? 0;
  const transactions_needs_review = txs.count ?? 0;
  return {
    pending_partners,
    pending_cultures,
    pending_courses,
    pending_programs,
    pending_reviews,
    transactions_needs_review,
    total_alerts:
      pending_partners +
      pending_cultures +
      pending_courses +
      pending_programs +
      pending_reviews +
      transactions_needs_review,
  };
}

export async function readAdminOverviewData() {
  const admin = createPrivilegedSupabaseClient();

  const [
    profilesRes,
    partnersRes,
    verificationsRes,
    culturesRes,
    coursesRes,
    programsRes,
    appsRes,
    bookingsRes,
    validationsRes,
    txRes,
    reviewsRes,
    ksRes,
    kcRes,
    aiLogsRes,
    auditRes,
  ] = await Promise.all([
    admin.from("profiles").select("id, role, account_status"),
    admin.from("partners").select("id, name, status, created_at"),
    admin
      .from("partner_verifications")
      .select("id, partner_id, status, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
    admin.from("cultures").select("id, name, status, updated_at"),
    admin.from("courses").select("id, title, status, updated_at"),
    admin.from("programs").select("id, title, type, status, updated_at"),
    admin.from("program_applications").select("id, status"),
    admin.from("bookings").select("id, total_price, status"),
    admin
      .from("skill_validations")
      .select("id", { count: "exact", head: true })
      .eq("status", "valid"),
    admin.from("transactions").select("id, amount, status"),
    admin
      .from("reviews")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    admin.from("knowledge_sources").select("id, status, rights_metadata"),
    admin.from("knowledge_chunks").select("id", { count: "exact", head: true }),
    admin.from("ai_request_logs").select("id, status, feedback_rating"),
    admin
      .from("audit_logs")
      .select(
        "id, actor_id, action, entity_type, entity_id, metadata, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const profiles = profilesRes.data ?? [];
  const partners = partnersRes.data ?? [];
  const verifications = verificationsRes.data ?? [];
  const cultures = culturesRes.data ?? [];
  const courses = coursesRes.data ?? [];
  const programs = programsRes.data ?? [];
  const apps = appsRes.data ?? [];
  const bookings = bookingsRes.data ?? [];
  const txs = txRes.data ?? [];
  const knowledgeSources = ksRes.data ?? [];
  const aiLogs = aiLogsRes.data ?? [];

  const partnerNameById = new Map(partners.map((p) => [p.id, p.name]));
  const pendingVerifications = verifications.filter(
    (v) => v.status === "pending",
  );
  const pendingCultures = cultures.filter((c) => c.status === "pending_review");
  const pendingCourses = courses.filter((c) => c.status === "pending_review");
  const pendingPrograms = programs.filter((p) => p.status === "pending_review");

  const financial = computeAdminFinancialSummary([
    ...txs.map((t) => ({
      status: t.status,
      amount: Number(t.amount),
      is_free: Number(t.amount) === 0,
    })),
    ...bookings
      .filter((b) => Number(b.total_price) === 0 && b.status !== "cancelled")
      .map(() => ({
        status: "free_confirmed",
        amount: 0,
        is_free: true,
      })),
  ]);

  const txNeedsReview = txs.filter(
    (t) => t.status === "under_review" || t.status === "review_required",
  ).length;

  const aiFailed = aiLogs.filter((l) => l.status === "failed").length;

  return {
    metrics: {
      total_users: profiles.length,
      active_users: profiles.filter((p) => p.account_status === "active")
        .length,
      total_partners: partners.length,
      verified_partners: partners.filter((p) => p.status === "verified").length,
      pending_partner_verifications: pendingVerifications.length,
      published_cultures: cultures.filter((c) => c.status === "published")
        .length,
      pending_moderation_total:
        pendingCultures.length + pendingCourses.length + pendingPrograms.length,
      total_courses: courses.length,
      active_regeneration_programs: programs.filter(
        (p) => p.type === "regeneration" && p.status === "published",
      ).length,
      active_workshops: programs.filter(
        (p) => p.type === "experience" && p.status === "published",
      ).length,
      total_participants:
        apps.filter((a) =>
          ["accepted", "in_progress", "completed"].includes(a.status),
        ).length +
        bookings.filter(
          (b) => b.status === "confirmed" || b.status === "completed",
        ).length,
      validated_competencies: validationsRes.count ?? 0,
      pending_reviews: reviewsRes.count ?? 0,
      knowledge_sources_total: knowledgeSources.length,
      knowledge_sources_active: knowledgeSources.filter((k) => {
        const rm =
          k.rights_metadata &&
          typeof k.rights_metadata === "object" &&
          !Array.isArray(k.rights_metadata)
            ? (k.rights_metadata as Record<string, unknown>)
            : {};
        return k.status === "published" && rm.ai_allowed !== false;
      }).length,
      knowledge_chunks_total: kcRes.count ?? 0,
      ai_requests_total: aiLogs.length,
      ai_failed_total: aiFailed,
      transactions_needs_review: txNeedsReview,
      financial,
    },
    operational: {
      recent_verifications: pendingVerifications.slice(0, 5).map((v) => ({
        id: v.id,
        partner_id: v.partner_id,
        partner_name: partnerNameById.get(v.partner_id) ?? "Calon Mitra",
        status: v.status,
        created_at: v.created_at,
      })),
      moderation_queue: [
        ...pendingCultures.slice(0, 3).map((c) => ({
          id: c.id,
          kind: "Arsip Budaya",
          title: c.name,
          href: "/admin/budaya",
        })),
        ...pendingCourses.slice(0, 3).map((c) => ({
          id: c.id,
          kind: "Materi Belajar",
          title: c.title,
          href: "/admin/pembelajaran",
        })),
        ...pendingPrograms.slice(0, 3).map((p) => ({
          id: p.id,
          kind: p.type === "experience" ? "Workshop" : "Program Regenerasi",
          title: p.title,
          href: "/admin/kegiatan",
        })),
      ],
      recent_audits: (auditRes.data ?? []).map((a) => ({
        id: a.id,
        action: a.action,
        entity_type: a.entity_type,
        entity_id: a.entity_id,
        created_at: a.created_at,
      })),
    },
  };
}

export async function readAdminPlatformStatistics(
  period: "all" | "30d" | "90d" = "all",
) {
  const admin = createPrivilegedSupabaseClient();
  const cutoff =
    period === "30d"
      ? new Date(Date.now() - 30 * 86_400_000).toISOString()
      : period === "90d"
        ? new Date(Date.now() - 90 * 86_400_000).toISOString()
        : null;

  const [
    profilesRes,
    partnersRes,
    culturesRes,
    categoriesRes,
    locationsRes,
    sourcesRes,
    needsRes,
    coursesRes,
    progressRes,
    programsRes,
    appsRes,
    msProgRes,
    validationsRes,
    bookingsRes,
    txRes,
    reviewsRes,
    aiLogsRes,
  ] = await Promise.all([
    cutoff
      ? admin
          .from("profiles")
          .select("id, role, account_status, created_at")
          .gte("created_at", cutoff)
      : admin.from("profiles").select("id, role, account_status, created_at"),
    admin.from("partners").select("id, status, contact_info, created_at"),
    admin.from("cultures").select("id, category_id, status"),
    admin.from("culture_categories").select("id, name"),
    admin
      .from("culture_locations")
      .select("id, province, status")
      .eq("status", "published"),
    admin.from("culture_sources").select("id, verification_status"),
    admin.from("regeneration_needs").select("id, priority_level, status"),
    admin.from("courses").select("id, status"),
    admin.from("learning_progress").select("id, user_id, status, created_at"),
    admin.from("programs").select("id, type, status"),
    cutoff
      ? admin
          .from("program_applications")
          .select("id, user_id, status, created_at")
          .gte("created_at", cutoff)
      : admin
          .from("program_applications")
          .select("id, user_id, status, created_at"),
    admin
      .from("milestone_progress")
      .select("id", { count: "exact", head: true })
      .eq("status", "approved"),
    admin
      .from("skill_validations")
      .select("id, evaluation_id, skill_id")
      .eq("status", "valid"),
    cutoff
      ? admin
          .from("bookings")
          .select("id, total_price, status, created_at")
          .gte("created_at", cutoff)
      : admin.from("bookings").select("id, total_price, status, created_at"),
    cutoff
      ? admin
          .from("transactions")
          .select("id, amount, status, created_at")
          .gte("created_at", cutoff)
      : admin.from("transactions").select("id, amount, status, created_at"),
    admin.from("reviews").select("rating, status").eq("status", "published"),
    cutoff
      ? admin
          .from("ai_request_logs")
          .select("id, status, latency_ms, feedback_rating, created_at")
          .gte("created_at", cutoff)
      : admin
          .from("ai_request_logs")
          .select("id, status, latency_ms, feedback_rating, created_at"),
  ]);

  const profiles = profilesRes.data ?? [];
  const partners = partnersRes.data ?? [];
  const cultures = culturesRes.data ?? [];
  const catNameById = new Map(
    (categoriesRes.data ?? []).map((c) => [c.id, c.name]),
  );
  const locations = locationsRes.data ?? [];
  const progress = progressRes.data ?? [];
  const programs = programsRes.data ?? [];
  const apps = appsRes.data ?? [];
  const bookings = bookingsRes.data ?? [];
  const txs = txRes.data ?? [];
  const pubReviews = reviewsRes.data ?? [];
  const aiLogs = aiLogsRes.data ?? [];

  const publishedCultures = cultures.filter((c) => c.status === "published");
  const categoryDist = new Map<string, number>();
  for (const c of publishedCultures) {
    const label = catNameById.get(c.category_id) ?? "Lainnya";
    categoryDist.set(label, (categoryDist.get(label) ?? 0) + 1);
  }

  const provinceDist = new Map<string, number>();
  for (const loc of locations) {
    if (loc.province) {
      provinceDist.set(loc.province, (provinceDist.get(loc.province) ?? 0) + 1);
    }
  }

  const completedLessons = progress.filter((p) => p.status === "completed");
  const distinctLearners = new Set(progress.map((p) => p.user_id)).size;

  const acceptedApps = apps.filter((a) =>
    ["accepted", "in_progress", "completed"].includes(a.status),
  );
  const completedApps = apps.filter((a) => a.status === "completed");
  const confirmedWs = bookings.filter(
    (b) => b.status === "confirmed" || b.status === "completed",
  );
  const attendedWs = bookings.filter((b) => b.status === "completed");

  const avgRating =
    pubReviews.length > 0
      ? Number(
          (
            pubReviews.reduce((acc, r) => acc + r.rating, 0) / pubReviews.length
          ).toFixed(2),
        )
      : null;

  const aiCompleted = aiLogs.filter((l) => l.status === "completed").length;
  const aiSuccessRate =
    aiLogs.length > 0 ? Math.round((aiCompleted / aiLogs.length) * 100) : 0;

  // Real role composition from profiles (handles partial/missing role safely)
  const roleBuckets = {
    user: 0,
    partner: 0,
    admin: 0,
    other: 0,
  };
  for (const p of profiles) {
    if (p.role === "user") roleBuckets.user += 1;
    else if (p.role === "partner") roleBuckets.partner += 1;
    else if (p.role === "admin") roleBuckets.admin += 1;
    else roleBuckets.other += 1;
  }
  const usersByRole = [
    { label: "Pengguna", count: roleBuckets.user, color: "#1a3a2e" },
    { label: "Mitra Budaya", count: roleBuckets.partner, color: "#b4821a" },
    { label: "Administrator", count: roleBuckets.admin, color: "#2d6a4f" },
    ...(roleBuckets.other > 0
      ? [{ label: "Lainnya", count: roleBuckets.other, color: "#6b9e86" }]
      : []),
  ];

  // Real 6-bucket chronological activity trend in Asia/Jakarta (WIB)
  const nowMs = Date.now();
  const shortDayFmt = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Jakarta",
  });
  const shortMonthFmt = new Intl.DateTimeFormat("id-ID", {
    month: "short",
    year: "2-digit",
    timeZone: "Asia/Jakarta",
  });
  const trendBuckets: {
    label: string;
    startMs: number;
    endMs: number;
    users: number;
    learning: number;
    ai: number;
    activities: number;
    total: number;
  }[] = [];

  if (period === "30d" || period === "90d") {
    const daysPerBucket = period === "30d" ? 5 : 15;
    const spanMs = daysPerBucket * 86_400_000;
    const endAnchor = nowMs + 1;
    for (let i = 5; i >= 0; i--) {
      const endMs = endAnchor - i * spanMs;
      const startMs = endMs - spanMs;
      trendBuckets.push({
        label: shortDayFmt.format(new Date(endMs - 1)),
        startMs,
        endMs,
        users: 0,
        learning: 0,
        ai: 0,
        activities: 0,
        total: 0,
      });
    }
  } else {
    const nowDate = new Date(nowMs);
    const wibYear = Number(
      new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        timeZone: "Asia/Jakarta",
      }).format(nowDate),
    );
    const wibMonth = Number(
      new Intl.DateTimeFormat("en-US", {
        month: "numeric",
        timeZone: "Asia/Jakarta",
      }).format(nowDate),
    );
    for (let i = 5; i >= 0; i--) {
      const mStart = new Date(Date.UTC(wibYear, wibMonth - 1 - i, 1, -7, 0, 0));
      const mEnd = new Date(Date.UTC(wibYear, wibMonth - i, 1, -7, 0, 0));
      trendBuckets.push({
        label: shortMonthFmt.format(new Date(mStart.getTime() + 86_400_000)),
        startMs: mStart.getTime(),
        endMs: mEnd.getTime(),
        users: 0,
        learning: 0,
        ai: 0,
        activities: 0,
        total: 0,
      });
    }
  }

  function addToBucket(
    isoValue: string | null | undefined,
    field: "users" | "learning" | "ai" | "activities",
  ) {
    if (!isoValue) return;
    const ts = Date.parse(isoValue);
    if (Number.isNaN(ts)) return;
    const bucket = trendBuckets.find((b) => ts >= b.startMs && ts < b.endMs);
    if (bucket) {
      bucket[field] += 1;
      bucket.total += 1;
    }
  }

  for (const p of profiles) {
    addToBucket((p as { created_at?: string | null }).created_at, "users");
  }
  for (const lp of progress) {
    addToBucket((lp as { created_at?: string | null }).created_at, "learning");
  }
  for (const log of aiLogs) {
    addToBucket((log as { created_at?: string | null }).created_at, "ai");
  }
  for (const app of apps) {
    addToBucket(
      (app as { created_at?: string | null }).created_at,
      "activities",
    );
  }
  for (const bk of bookings) {
    addToBucket(
      (bk as { created_at?: string | null }).created_at,
      "activities",
    );
  }

  const activityTrend = trendBuckets.map(
    ({ label, users, learning, ai, activities, total }) => ({
      label,
      users,
      learning,
      ai,
      activities,
      total,
    }),
  );

  return {
    period,
    users_by_role: usersByRole,
    activity_trend: activityTrend,
    users_and_partners: {
      total_users: profiles.length,
      active_users: profiles.filter((p) => p.account_status === "active")
        .length,
      verified_partners: partners.filter((p) => p.status === "verified").length,
      pending_partners: partners.filter((p) => p.status === "pending").length,
    },
    cultural: {
      published_cultures: publishedCultures.length,
      verified_sources: (sourcesRes.data ?? []).filter(
        (s) => s.verification_status === "verified",
      ).length,
      published_assessments: (needsRes.data ?? []).filter(
        (n) => n.status === "published",
      ).length,
      by_category: Array.from(categoryDist.entries()).map(([label, count]) => ({
        label,
        count,
      })),
      by_province: Array.from(provinceDist.entries())
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8),
    },
    learning: {
      published_courses: (coursesRes.data ?? []).filter(
        (c) => c.status === "published",
      ).length,
      learners_count: distinctLearners,
      completed_lessons_count: completedLessons.length,
      total_progress_records: progress.length,
      completion_rate:
        progress.length > 0
          ? Math.round((completedLessons.length / progress.length) * 100)
          : 0,
    },
    regeneration: {
      published_programs: programs.filter(
        (p) => p.type === "regeneration" && p.status === "published",
      ).length,
      applicants: apps.length,
      accepted: acceptedApps.length,
      completed: completedApps.length,
      approved_milestones: msProgRes.count ?? 0,
      validated_competencies: (validationsRes.data ?? []).length,
    },
    workshops: {
      published_workshops: programs.filter(
        (p) => p.type === "experience" && p.status === "published",
      ).length,
      confirmed_bookings: confirmedWs.length,
      attended_count: attendedWs.length,
      attendance_rate:
        confirmedWs.length > 0
          ? Math.round((attendedWs.length / confirmedWs.length) * 100)
          : 0,
      average_rating: avgRating,
      financial: computeAdminFinancialSummary(
        txs.map((t) => ({
          status: t.status,
          amount: Number(t.amount),
          is_free: Number(t.amount) === 0,
        })),
      ),
    },
    ai: {
      total_requests: aiLogs.length,
      completed_requests: aiCompleted,
      success_rate: aiSuccessRate,
      helpful_feedback: aiLogs.filter((l) => l.feedback_rating === 1).length,
      needs_improvement_feedback: aiLogs.filter((l) => l.feedback_rating === -1)
        .length,
    },
  };
}

export async function listAdminAuditLogs(options: {
  action?: string;
  entityType?: string;
  page: number;
  pageSize: number;
}) {
  const admin = createPrivilegedSupabaseClient();
  const from = (options.page - 1) * options.pageSize;
  const to = from + options.pageSize - 1;

  let query = admin
    .from("audit_logs")
    .select(
      "id, actor_id, action, entity_type, entity_id, metadata, created_at",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  if (options.action && options.action !== "all") {
    query = query.eq("action", options.action);
  }
  if (options.entityType && options.entityType !== "all") {
    query = query.eq("entity_type", options.entityType);
  }

  const { data, count } = await query;
  const rows = data ?? [];
  const actorIds = Array.from(
    new Set(rows.map((r) => r.actor_id).filter((v): v is string => Boolean(v))),
  );
  const { data: profiles } =
    actorIds.length > 0
      ? await admin
          .from("profiles")
          .select("id, full_name, role")
          .in("id", actorIds)
      : { data: [] };
  const actorById = new Map((profiles ?? []).map((p) => [p.id, p]));

  return {
    items: rows.map((r) => {
      const actor = r.actor_id ? actorById.get(r.actor_id) : null;
      const meta =
        r.metadata &&
        typeof r.metadata === "object" &&
        !Array.isArray(r.metadata)
          ? (r.metadata as Record<string, unknown>)
          : {};
      return {
        id: r.id,
        actor_name: actor?.full_name ?? "Sistem / Service",
        actor_role: actor?.role ?? "system",
        action: r.action,
        entity_type: r.entity_type,
        entity_id: r.entity_id,
        reason: typeof meta.reason === "string" ? meta.reason : null,
        outcome: typeof meta.outcome === "string" ? meta.outcome : "success",
        created_at: r.created_at,
      };
    }),
    total: count ?? rows.length,
    page: options.page,
    page_size: options.pageSize,
  };
}

export function readSafePlatformSettings() {
  const ai = resolveAiRuntimeConfig();
  const chatModel = ai.ready ? ai.config.chatModel : ai.chatModel;
  const embeddingModel = ai.ready
    ? ai.config.embeddingModel
    : ai.embeddingModel;
  const webSearch = ai.ready ? ai.config.webSearch : ai.webSearch;
  return {
    environment: process.env.NODE_ENV ?? "development",
    app_name: process.env.NEXT_PUBLIC_APP_NAME ?? "WARISAN",
    payment_gateway: "Midtrans Snap Sandbox (Development Only)",
    platform_commission_dev: "Rp0 (0% — baseline development)",
    auth_policy: {
      admin_login: "Email & Password (Google OAuth dilarang untuk Admin)",
      mfa_2fa: "Tidak aktif (sesuai keputusan desain baseline)",
      reauthentication: "Wajib konfirmasi kata sandi pada aksi sensitif Admin",
    },
    ai_runtime: {
      provider: ai.ready ? ai.config.provider : ai.provider,
      chat_model: chatModel,
      embedding_model: embeddingModel,
      web_search_enabled: webSearch.enabled,
      web_search_provider: webSearch.provider,
      web_search_daily_limit: webSearch.maxPerDay,
      chat_history_storage:
        "Sesi browser sementara (tidak disimpan permanen di DB)",
    },
  };
}
