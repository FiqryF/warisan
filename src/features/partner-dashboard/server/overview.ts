import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.generated";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import {
  computePartnerFinancialSummary,
  type PartnerFinancialSummary,
} from "../schemas";
import { listPartnerOwnedEntityIds } from "./guard";
import {
  TRANSACTION_STATUS_LABELS,
  formatSafePaymentMethod,
} from "@/features/transactions/schemas";
import { computePublishedRatingAggregate } from "@/features/reviews/schemas";
import {
  buildPartnerActivityTrend,
  type PartnerActivityTrendPoint,
} from "../statistics-trend";

export interface PartnerOverviewData {
  readonly partner: {
    readonly id: string;
    readonly name: string;
    readonly type: string;
    readonly status: string;
  };
  readonly metrics: {
    readonly cultures_count: number;
    readonly courses_count: number;
    readonly regeneration_programs_count: number;
    readonly workshops_count: number;
    readonly total_participants_count: number;
    readonly pending_applications_count: number;
    readonly active_activities_count: number;
    readonly upcoming_sessions_count: number;
    readonly validated_competencies_count: number;
    readonly average_rating: number | null;
    readonly published_reviews_count: number;
    readonly financial: PartnerFinancialSummary;
  };
  readonly activity: {
    readonly recent_applications: readonly {
      readonly id: string;
      readonly program_title: string;
      readonly applicant_name: string;
      readonly status: string;
      readonly created_at: string;
    }[];
    readonly upcoming_sessions: readonly {
      readonly id: string;
      readonly program_title: string;
      readonly starts_at: string;
      readonly capacity: number;
      readonly booked_count: number;
    }[];
    readonly pending_moderation_count: number;
    readonly unevaluated_participants_count: number;
    readonly unread_notifications_count: number;
  };
}

export interface PartnerTransactionRow {
  readonly id: string;
  readonly record_kind: "transaction" | "free_booking";
  readonly booking_id: string;
  readonly workshop_title: string;
  readonly session_starts_at: string;
  readonly participant_name: string;
  readonly amount: number;
  readonly is_free: boolean;
  readonly payment_status: string;
  readonly payment_status_label: string;
  readonly booking_status: string;
  readonly payment_method_label: string;
  readonly paid_at: string | null;
  readonly created_at: string;
}

export interface PartnerStatisticsData {
  readonly period: "all" | "30d" | "90d";
  readonly operational: {
    readonly workshops_count: number;
    readonly regeneration_programs_count: number;
    readonly total_workshop_bookings: number;
    readonly attended_workshop_count: number;
    readonly workshop_attendance_rate: number;
    readonly average_rating: number | null;
    readonly published_reviews_count: number;
    readonly financial: PartnerFinancialSummary;
  };
  readonly regeneration_impact: {
    readonly total_applicants: number;
    readonly accepted_count: number;
    readonly active_in_progress_count: number;
    readonly completed_count: number;
    readonly completion_rate: number;
    readonly approved_milestones_count: number;
    readonly unique_validated_skills_count: number;
    readonly verified_learners_count: number;
    readonly skills_breakdown: readonly {
      readonly skill_name: string;
      readonly validated_count: number;
    }[];
  };
  readonly status_distribution: readonly {
    readonly label: string;
    readonly count: number;
  }[];
  readonly activity_trend: readonly PartnerActivityTrendPoint[];
  readonly activities_breakdown: readonly {
    readonly label: string;
    readonly type: "regeneration" | "experience";
    readonly count: number;
  }[];
  readonly content_assets: {
    readonly cultures_count: number;
    readonly courses_count: number;
    readonly published_programs_count: number;
  };
}

async function resolvePartnerForUser(
  admin: SupabaseClient<Database>,
  userId: string,
) {
  const { data } = await admin
    .from("partners")
    .select("id, name, type, status")
    .eq("owner_id", userId)
    .maybeSingle();
  return data ?? null;
}

function cutoffIsoForPeriod(period: "all" | "30d" | "90d"): string | null {
  if (period === "30d") {
    return new Date(Date.now() - 30 * 86_400_000).toISOString();
  }
  if (period === "90d") {
    return new Date(Date.now() - 90 * 86_400_000).toISOString();
  }
  return null;
}

export async function readPartnerTransactionsData(
  userId: string,
  options?: { status?: string; period?: "all" | "30d" | "90d" },
): Promise<{
  items: PartnerTransactionRow[];
  summary: PartnerFinancialSummary;
}> {
  const admin = createPrivilegedSupabaseClient();
  const partner = await resolvePartnerForUser(admin, userId);
  if (!partner) {
    return {
      items: [],
      summary: computePartnerFinancialSummary([]),
    };
  }

  const { data: programs } = await admin
    .from("programs")
    .select("id, title")
    .eq("partner_id", partner.id)
    .eq("type", "experience");

  const progList = programs ?? [];
  if (progList.length === 0) {
    return {
      items: [],
      summary: computePartnerFinancialSummary([]),
    };
  }

  const progTitleById = new Map(progList.map((p) => [p.id, p.title]));
  const { data: sessions } = await admin
    .from("program_sessions")
    .select("id, program_id, starts_at")
    .in(
      "program_id",
      progList.map((p) => p.id),
    );

  const sessList = sessions ?? [];
  if (sessList.length === 0) {
    return {
      items: [],
      summary: computePartnerFinancialSummary([]),
    };
  }

  const sessById = new Map(sessList.map((s) => [s.id, s]));
  const cutoff = cutoffIsoForPeriod(options?.period ?? "all");

  let bookingQuery = admin
    .from("bookings")
    .select("id, session_id, user_id, total_price, status, created_at")
    .in(
      "session_id",
      sessList.map((s) => s.id),
    )
    .order("created_at", { ascending: false });

  if (cutoff) {
    bookingQuery = bookingQuery.gte("created_at", cutoff);
  }

  const { data: bookings } = await bookingQuery;
  const bkList = bookings ?? [];
  if (bkList.length === 0) {
    return {
      items: [],
      summary: computePartnerFinancialSummary([]),
    };
  }

  const bkIds = bkList.map((b) => b.id);
  const userIds = Array.from(new Set(bkList.map((b) => b.user_id)));

  const [txRes, profRes] = await Promise.all([
    admin
      .from("transactions")
      .select(
        "id, booking_id, amount, payment_method, status, paid_at, created_at",
      )
      .in("booking_id", bkIds)
      .order("created_at", { ascending: false }),
    userIds.length > 0
      ? admin.from("profiles").select("id, full_name").in("id", userIds)
      : Promise.resolve({ data: [] }),
  ]);

  const nameById = new Map(
    (profRes.data ?? []).map((p) => [p.id, p.full_name]),
  );
  const txByBooking = new Map<
    string,
    NonNullable<typeof txRes.data>[number][]
  >();
  for (const tx of txRes.data ?? []) {
    const arr = txByBooking.get(tx.booking_id) ?? [];
    arr.push(tx);
    txByBooking.set(tx.booking_id, arr);
  }

  const allRows: PartnerTransactionRow[] = [];
  for (const b of bkList) {
    const sess = sessById.get(b.session_id);
    const workshopTitle =
      (sess ? progTitleById.get(sess.program_id) : null) ?? "Workshop Budaya";
    const participantName = nameById.get(b.user_id) ?? "Peserta WARISAN";
    const txs = txByBooking.get(b.id) ?? [];

    if (txs.length > 0) {
      for (const tx of txs) {
        allRows.push({
          id: tx.id,
          record_kind: "transaction",
          booking_id: b.id,
          workshop_title: workshopTitle,
          session_starts_at: sess?.starts_at ?? b.created_at,
          participant_name: participantName,
          amount: Number(tx.amount),
          is_free: Number(tx.amount) === 0,
          payment_status: tx.status,
          payment_status_label:
            TRANSACTION_STATUS_LABELS[tx.status] ?? tx.status,
          booking_status: b.status,
          payment_method_label: formatSafePaymentMethod(tx.payment_method),
          paid_at: tx.paid_at,
          created_at: tx.created_at,
        });
      }
    } else if (Number(b.total_price) === 0) {
      const st = b.status === "cancelled" ? "cancelled" : "free_confirmed";
      allRows.push({
        id: b.id,
        record_kind: "free_booking",
        booking_id: b.id,
        workshop_title: workshopTitle,
        session_starts_at: sess?.starts_at ?? b.created_at,
        participant_name: participantName,
        amount: 0,
        is_free: true,
        payment_status: st,
        payment_status_label: TRANSACTION_STATUS_LABELS[st] ?? st,
        booking_status: b.status,
        payment_method_label: formatSafePaymentMethod("free"),
        paid_at: b.created_at,
        created_at: b.created_at,
      });
    }
  }

  const summary = computePartnerFinancialSummary(
    allRows.map((r) => ({
      status: r.payment_status,
      amount: r.amount,
      is_free: r.is_free,
    })),
  );

  const filterStatus = options?.status;
  const filtered =
    filterStatus && filterStatus !== "all"
      ? allRows.filter((r) => r.payment_status === filterStatus)
      : allRows;

  return { items: filtered, summary };
}

export async function readPartnerOverviewData(
  userId: string,
): Promise<PartnerOverviewData | null> {
  const admin = createPrivilegedSupabaseClient();
  const partner = await resolvePartnerForUser(admin, userId);
  if (!partner) return null;

  const [ownedCultureIds, ownedCourseIds, programsRes, notifRes, txData] =
    await Promise.all([
      listPartnerOwnedEntityIds(admin, userId, "culture"),
      listPartnerOwnedEntityIds(admin, userId, "course"),
      admin
        .from("programs")
        .select("id, title, type, status")
        .eq("partner_id", partner.id),
      admin
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .is("read_at", null),
      readPartnerTransactionsData(userId),
    ]);

  const programs = programsRes.data ?? [];
  const regenPrograms = programs.filter((p) => p.type === "regeneration");
  const workshops = programs.filter((p) => p.type === "experience");
  const programIds = programs.map((p) => p.id);
  const programTitleById = new Map(programs.map((p) => [p.id, p.title]));

  const [culturesStatusRes, coursesStatusRes, appsRes, sessionsRes] =
    await Promise.all([
      ownedCultureIds.length > 0
        ? admin.from("cultures").select("id, status").in("id", ownedCultureIds)
        : Promise.resolve({ data: [] }),
      ownedCourseIds.length > 0
        ? admin.from("courses").select("id, status").in("id", ownedCourseIds)
        : Promise.resolve({ data: [] }),
      programIds.length > 0
        ? admin
            .from("program_applications")
            .select("id, program_id, user_id, status, created_at")
            .in("program_id", programIds)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      programIds.length > 0
        ? admin
            .from("program_sessions")
            .select("id, program_id, starts_at, capacity")
            .in("program_id", programIds)
            .order("starts_at", { ascending: true })
        : Promise.resolve({ data: [] }),
    ]);

  const apps = appsRes.data ?? [];
  const sessions = sessionsRes.data ?? [];
  const sessionIds = sessions.map((s) => s.id);
  const appIds = apps.map((a) => a.id);

  const [bookingsRes, evalsRes, applicantProfilesRes] = await Promise.all([
    sessionIds.length > 0
      ? admin
          .from("bookings")
          .select("id, session_id, status")
          .in("session_id", sessionIds)
      : Promise.resolve({ data: [] }),
    appIds.length > 0
      ? admin
          .from("skill_evaluations")
          .select("id, application_id")
          .in("application_id", appIds)
      : Promise.resolve({ data: [] }),
    apps.length > 0
      ? admin
          .from("profiles")
          .select("id, full_name")
          .in(
            "id",
            Array.from(new Set(apps.slice(0, 10).map((a) => a.user_id))),
          )
      : Promise.resolve({ data: [] }),
  ]);

  const bookings = bookingsRes.data ?? [];
  const bookingIds = bookings.map((b) => b.id);
  const evals = evalsRes.data ?? [];
  const evalIds = evals.map((e) => e.id);

  const [reviewsRes, validationsRes] = await Promise.all([
    bookingIds.length > 0
      ? admin
          .from("reviews")
          .select("rating, status")
          .in("booking_id", bookingIds)
      : Promise.resolve({ data: [] }),
    evalIds.length > 0
      ? admin
          .from("skill_validations")
          .select("id")
          .in("evaluation_id", evalIds)
          .eq("status", "valid")
      : Promise.resolve({ data: [] }),
  ]);

  const ratingAgg = computePublishedRatingAggregate(reviewsRes.data ?? []);
  const applicantNameById = new Map(
    (applicantProfilesRes.data ?? []).map((p) => [p.id, p.full_name]),
  );

  const nowIso = new Date().toISOString();
  const upcomingSessions = sessions.filter((s) => s.starts_at > nowIso);
  const bookedBySession = new Map<string, number>();
  for (const b of bookings) {
    if (
      b.status === "confirmed" ||
      b.status === "completed" ||
      b.status === "pending" ||
      b.status === "awaiting_payment"
    ) {
      bookedBySession.set(
        b.session_id,
        (bookedBySession.get(b.session_id) ?? 0) + 1,
      );
    }
  }

  const evaluatedAppIds = new Set(evals.map((e) => e.application_id));
  const pendingApps = apps.filter(
    (a) => a.status === "submitted" || a.status === "under_review",
  );
  const activeAcceptedApps = apps.filter(
    (a) => a.status === "accepted" || a.status === "in_progress",
  );
  const unevaluatedCount = activeAcceptedApps.filter(
    (a) => !evaluatedAppIds.has(a.id),
  ).length;

  const pendingModerationCount =
    (culturesStatusRes.data ?? []).filter((c) => c.status === "pending_review")
      .length +
    (coursesStatusRes.data ?? []).filter((c) => c.status === "pending_review")
      .length +
    programs.filter((p) => p.status === "pending_review").length;

  const activeParticipantBookings = bookings.filter(
    (b) => b.status === "confirmed" || b.status === "completed",
  ).length;

  return {
    partner,
    metrics: {
      cultures_count: (culturesStatusRes.data ?? []).length,
      courses_count: (coursesStatusRes.data ?? []).length,
      regeneration_programs_count: regenPrograms.length,
      workshops_count: workshops.length,
      total_participants_count:
        apps.filter((a) =>
          ["accepted", "in_progress", "completed"].includes(a.status),
        ).length + activeParticipantBookings,
      pending_applications_count: pendingApps.length,
      active_activities_count: programs.filter((p) => p.status === "published")
        .length,
      upcoming_sessions_count: upcomingSessions.length,
      validated_competencies_count: (validationsRes.data ?? []).length,
      average_rating: ratingAgg.average_rating,
      published_reviews_count: ratingAgg.review_count,
      financial: txData.summary,
    },
    activity: {
      recent_applications: apps.slice(0, 5).map((a) => ({
        id: a.id,
        program_title:
          programTitleById.get(a.program_id) ?? "Program Regenerasi",
        applicant_name: applicantNameById.get(a.user_id) ?? "Peserta WARISAN",
        status: a.status,
        created_at: a.created_at,
      })),
      upcoming_sessions: upcomingSessions.slice(0, 5).map((s) => ({
        id: s.id,
        program_title: programTitleById.get(s.program_id) ?? "Kegiatan Budaya",
        starts_at: s.starts_at,
        capacity: s.capacity,
        booked_count: bookedBySession.get(s.id) ?? 0,
      })),
      pending_moderation_count: pendingModerationCount,
      unevaluated_participants_count: unevaluatedCount,
      unread_notifications_count: notifRes.count ?? 0,
    },
  };
}

export async function readPartnerStatisticsData(
  userId: string,
  period: "all" | "30d" | "90d" = "all",
): Promise<PartnerStatisticsData | null> {
  const admin = createPrivilegedSupabaseClient();
  const partner = await resolvePartnerForUser(admin, userId);
  if (!partner) return null;

  const cutoff = cutoffIsoForPeriod(period);
  const [ownedCultureIds, ownedCourseIds, programsRes, txData] =
    await Promise.all([
      listPartnerOwnedEntityIds(admin, userId, "culture"),
      listPartnerOwnedEntityIds(admin, userId, "course"),
      admin
        .from("programs")
        .select("id, title, type, status")
        .eq("partner_id", partner.id),
      readPartnerTransactionsData(userId, { period }),
    ]);

  const programs = programsRes.data ?? [];
  const regenIds = programs
    .filter((p) => p.type === "regeneration")
    .map((p) => p.id);
  const workshopIds = programs
    .filter((p) => p.type === "experience")
    .map((p) => p.id);

  let appsQuery =
    regenIds.length > 0
      ? admin
          .from("program_applications")
          .select("id, program_id, user_id, status, created_at")
          .in("program_id", regenIds)
      : null;
  if (appsQuery && cutoff) appsQuery = appsQuery.gte("created_at", cutoff);

  const [appsRes, wsSessionsRes] = await Promise.all([
    appsQuery ?? Promise.resolve({ data: [] }),
    workshopIds.length > 0
      ? admin
          .from("program_sessions")
          .select("id, program_id")
          .in("program_id", workshopIds)
      : Promise.resolve({ data: [] }),
  ]);

  const apps = appsRes.data ?? [];
  const appIds = apps.map((a) => a.id);
  const wsSessions = wsSessionsRes.data ?? [];
  const wsSessionIds = wsSessions.map((s) => s.id);
  const wsProgramBySessionId = new Map(
    wsSessions.map((s) => [s.id, s.program_id]),
  );

  let wsBookingsQuery =
    wsSessionIds.length > 0
      ? admin
          .from("bookings")
          .select("id, session_id, status, created_at")
          .in("session_id", wsSessionIds)
      : null;
  if (wsBookingsQuery && cutoff) {
    wsBookingsQuery = wsBookingsQuery.gte("created_at", cutoff);
  }

  const [wsBookingsRes, msProgRes, evalsRes] = await Promise.all([
    wsBookingsQuery ?? Promise.resolve({ data: [] }),
    appIds.length > 0
      ? admin
          .from("milestone_progress")
          .select("id, status, reviewed_at, created_at")
          .in("application_id", appIds)
          .eq("status", "approved")
      : Promise.resolve({ data: [] }),
    appIds.length > 0
      ? admin
          .from("skill_evaluations")
          .select("id, application_id")
          .in("application_id", appIds)
      : Promise.resolve({ data: [] }),
  ]);

  const wsBookings = wsBookingsRes.data ?? [];
  const wsBookingIds = wsBookings.map((b) => b.id);
  const evals = evalsRes.data ?? [];
  const evalIds = evals.map((e) => e.id);
  const appUserById = new Map(apps.map((a) => [a.id, a.user_id]));
  const evalAppById = new Map(evals.map((e) => [e.id, e.application_id]));

  const [reviewsRes, validationsRes] = await Promise.all([
    wsBookingIds.length > 0
      ? admin
          .from("reviews")
          .select("rating, status")
          .in("booking_id", wsBookingIds)
      : Promise.resolve({ data: [] }),
    evalIds.length > 0
      ? admin
          .from("skill_validations")
          .select("id, evaluation_id, skill_id, validated_at, created_at")
          .in("evaluation_id", evalIds)
          .eq("status", "valid")
      : Promise.resolve({ data: [] }),
  ]);

  const validations = validationsRes.data ?? [];
  const skillIds = Array.from(new Set(validations.map((v) => v.skill_id)));
  const { data: skills } =
    skillIds.length > 0
      ? await admin.from("skills").select("id, name").in("id", skillIds)
      : { data: [] };
  const skillNameById = new Map((skills ?? []).map((s) => [s.id, s.name]));

  const skillCountMap = new Map<string, number>();
  const verifiedLearnerIds = new Set<string>();
  for (const v of validations) {
    const sName = skillNameById.get(v.skill_id) ?? "Keterampilan Budaya";
    skillCountMap.set(sName, (skillCountMap.get(sName) ?? 0) + 1);
    const appId = evalAppById.get(v.evaluation_id);
    const uid = appId ? appUserById.get(appId) : null;
    if (uid) verifiedLearnerIds.add(uid);
  }

  const acceptedCount = apps.filter((a) =>
    ["accepted", "in_progress", "completed"].includes(a.status),
  ).length;
  const activeCount = apps.filter(
    (a) => a.status === "accepted" || a.status === "in_progress",
  ).length;
  const completedCount = apps.filter((a) => a.status === "completed").length;
  const completionRate =
    acceptedCount > 0 ? Math.round((completedCount / acceptedCount) * 100) : 0;

  const confirmedOrDoneWs = wsBookings.filter(
    (b) => b.status === "confirmed" || b.status === "completed",
  );
  const attendedWs = wsBookings.filter((b) => b.status === "completed");
  const wsAttendanceRate =
    confirmedOrDoneWs.length > 0
      ? Math.round((attendedWs.length / confirmedOrDoneWs.length) * 100)
      : 0;

  const ratingAgg = computePublishedRatingAggregate(reviewsRes.data ?? []);

  const activityTrend = buildPartnerActivityTrend({
    period,
    applicationDates: apps.map((a) => a.created_at),
    bookingDates: wsBookings.map((b) => b.created_at),
    milestoneDates: (msProgRes.data ?? []).map(
      (m) => m.reviewed_at ?? m.created_at,
    ),
    validationDates: validations.map((v) => v.validated_at ?? v.created_at),
  });

  const participationByProgramId = new Map<string, number>();
  for (const app of apps) {
    participationByProgramId.set(
      app.program_id,
      (participationByProgramId.get(app.program_id) ?? 0) + 1,
    );
  }
  for (const bk of confirmedOrDoneWs) {
    const programId = wsProgramBySessionId.get(bk.session_id);
    if (!programId) continue;
    participationByProgramId.set(
      programId,
      (participationByProgramId.get(programId) ?? 0) + 1,
    );
  }

  const activitiesBreakdown = programs
    .filter((p) => p.type === "regeneration" || p.type === "experience")
    .map((p) => ({
      label: p.title,
      type: p.type as "regeneration" | "experience",
      count: participationByProgramId.get(p.id) ?? 0,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "id"))
    .slice(0, 8);

  return {
    period,
    operational: {
      workshops_count: workshopIds.length,
      regeneration_programs_count: regenIds.length,
      total_workshop_bookings: confirmedOrDoneWs.length,
      attended_workshop_count: attendedWs.length,
      workshop_attendance_rate: wsAttendanceRate,
      average_rating: ratingAgg.average_rating,
      published_reviews_count: ratingAgg.review_count,
      financial: txData.summary,
    },
    regeneration_impact: {
      total_applicants: apps.length,
      accepted_count: acceptedCount,
      active_in_progress_count: activeCount,
      completed_count: completedCount,
      completion_rate: completionRate,
      approved_milestones_count: (msProgRes.data ?? []).length,
      unique_validated_skills_count: skillIds.length,
      verified_learners_count: verifiedLearnerIds.size,
      skills_breakdown: Array.from(skillCountMap.entries()).map(
        ([skill_name, validated_count]) => ({ skill_name, validated_count }),
      ),
    },
    status_distribution: [
      {
        label: "Menunggu Seleksi",
        count: apps.filter(
          (a) => a.status === "submitted" || a.status === "under_review",
        ).length,
      },
      { label: "Aktif Berjalan", count: activeCount },
      { label: "Selesai", count: completedCount },
      {
        label: "Ditolak / Mundur",
        count: apps.filter(
          (a) => a.status === "rejected" || a.status === "withdrawn",
        ).length,
      },
    ],
    activity_trend: activityTrend,
    activities_breakdown: activitiesBreakdown,
    content_assets: {
      cultures_count: ownedCultureIds.length,
      courses_count: ownedCourseIds.length,
      published_programs_count: programs.filter((p) => p.status === "published")
        .length,
    },
  };
}
