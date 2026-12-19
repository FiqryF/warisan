import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.generated";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { createSystemNotification } from "@/features/notifications/server/service";
import {
  REVIEW_STATUS_LABELS,
  computePublishedRatingAggregate,
  type ProgramReviewItem,
  type ProgramReviewsSummary,
  type ReviewCreateInput,
} from "../schemas";

export async function readProgramReviews(params: {
  programId: string;
  viewerUserId?: string | null;
}): Promise<ProgramReviewsSummary> {
  const admin = createPrivilegedSupabaseClient();
  const { data: sessions } = await admin
    .from("program_sessions")
    .select("id")
    .eq("program_id", params.programId);

  const sessionIds = (sessions ?? []).map((s) => s.id);
  if (sessionIds.length === 0) {
    return {
      program_id: params.programId,
      average_rating: null,
      review_count: 0,
      items: [],
      eligible_booking_ids: [],
      own_reviews: [],
    };
  }

  const { data: bookings } = await admin
    .from("bookings")
    .select("id, user_id, status")
    .in("session_id", sessionIds);

  const bookingList = bookings ?? [];
  const bookingIds = bookingList.map((b) => b.id);
  const bookingById = new Map(bookingList.map((b) => [b.id, b]));

  const { data: rawReviews } =
    bookingIds.length > 0
      ? await admin
          .from("reviews")
          .select("id, booking_id, rating, comment, status, created_at")
          .in("booking_id", bookingIds)
          .order("created_at", { ascending: false })
      : { data: [] };

  const allReviews = rawReviews ?? [];
  const reviewedBookingIds = new Set(allReviews.map((r) => r.booking_id));

  const reviewerUserIds = Array.from(
    new Set(
      allReviews
        .map((r) => bookingById.get(r.booking_id)?.user_id)
        .filter((v): v is string => Boolean(v)),
    ),
  );
  const { data: profiles } =
    reviewerUserIds.length > 0
      ? await admin
          .from("profiles")
          .select("id, full_name")
          .in("id", reviewerUserIds)
      : { data: [] };
  const nameById = new Map((profiles ?? []).map((p) => [p.id, p.full_name]));

  const aggregate = computePublishedRatingAggregate(allReviews);

  const toItem = (r: (typeof allReviews)[number]): ProgramReviewItem => {
    const ownerId = bookingById.get(r.booking_id)?.user_id;
    return {
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      status: r.status,
      status_label: REVIEW_STATUS_LABELS[r.status] ?? r.status,
      reviewer_name:
        (ownerId ? nameById.get(ownerId) : null) ?? "Peserta WARISAN",
      is_own: Boolean(params.viewerUserId && ownerId === params.viewerUserId),
      created_at: r.created_at,
    };
  };

  const publishedItems = allReviews
    .filter((r) => r.status === "published")
    .map(toItem);

  const ownReviews = params.viewerUserId
    ? allReviews
        .filter(
          (r) => bookingById.get(r.booking_id)?.user_id === params.viewerUserId,
        )
        .map(toItem)
    : [];

  // Check organizer ownership to prevent self-review eligibility
  const { data: prog } = await admin
    .from("programs")
    .select("partner_id")
    .eq("id", params.programId)
    .maybeSingle();
  const { data: partner } = prog?.partner_id
    ? await admin
        .from("partners")
        .select("owner_id")
        .eq("id", prog.partner_id)
        .maybeSingle()
    : { data: null };

  const isOrganizer = Boolean(
    params.viewerUserId && partner?.owner_id === params.viewerUserId,
  );

  const eligibleBookingIds =
    params.viewerUserId && !isOrganizer
      ? bookingList
          .filter(
            (b) =>
              b.user_id === params.viewerUserId &&
              b.status === "completed" &&
              !reviewedBookingIds.has(b.id),
          )
          .map((b) => b.id)
      : [];

  return {
    program_id: params.programId,
    average_rating: aggregate.average_rating,
    review_count: aggregate.review_count,
    items: publishedItems,
    eligible_booking_ids: eligibleBookingIds,
    own_reviews: ownReviews,
  };
}

export async function createVerifiedReview(params: {
  client: SupabaseClient<Database>;
  userId: string;
  input: ReviewCreateInput;
}): Promise<
  | {
      ok: true;
      review: {
        id: string;
        booking_id: string;
        rating: number;
        comment: string;
        status: string;
        status_label: string;
        created_at: string;
      };
    }
  | { ok: false; status: number; code: string; message: string }
> {
  const { client, userId, input } = params;
  const admin = createPrivilegedSupabaseClient();

  const { data: booking } = await admin
    .from("bookings")
    .select("id, user_id, session_id, status")
    .eq("id", input.booking_id)
    .maybeSingle();

  if (!booking || booking.user_id !== userId) {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      message:
        "Anda hanya dapat memberikan ulasan untuk partisipasi kegiatan milik Anda sendiri.",
    };
  }

  if (booking.status !== "completed") {
    return {
      ok: false,
      status: 403,
      code: "REVIEW_INELIGIBLE",
      message:
        "Ulasan hanya dapat dikirim setelah kehadiran atau kegiatan Anda berstatus selesai.",
    };
  }

  // Prevent organizer self-review
  const { data: session } = await admin
    .from("program_sessions")
    .select("program_id")
    .eq("id", booking.session_id)
    .maybeSingle();
  const { data: program } = session?.program_id
    ? await admin
        .from("programs")
        .select("id, title, partner_id")
        .eq("id", session.program_id)
        .maybeSingle()
    : { data: null };
  const { data: partner } = program?.partner_id
    ? await admin
        .from("partners")
        .select("owner_id")
        .eq("id", program.partner_id)
        .maybeSingle()
    : { data: null };

  if (partner?.owner_id === userId) {
    return {
      ok: false,
      status: 403,
      code: "SELF_REVIEW_FORBIDDEN",
      message:
        "Penyelenggara tidak diizinkan memberikan ulasan pada kegiatannya sendiri.",
    };
  }

  // Insert via user-scoped client so RLS policy `completed_booking_review` is also enforced at DB level
  const { data: created, error } = await client
    .from("reviews")
    .insert({
      booking_id: input.booking_id,
      rating: input.rating,
      comment: input.comment,
    })
    .select("id, booking_id, rating, comment, status, created_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        status: 409,
        code: "CONFLICT",
        message:
          "Anda sudah mengirimkan ulasan untuk partisipasi kegiatan ini.",
      };
    }
    if (error.code === "42501") {
      return {
        ok: false,
        status: 403,
        code: "REVIEW_INELIGIBLE",
        message:
          "Ulasan ditolak oleh kebijakan kelayakan server (hanya untuk kegiatan selesai).",
      };
    }
    return {
      ok: false,
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      message: "Ulasan belum dapat disimpan saat ini.",
    };
  }

  await createSystemNotification({
    userId,
    type: "review_submitted",
    title: "Ulasan Anda Diterima",
    message: `Terima kasih telah memberikan ulasan untuk "${program?.title ?? "Workshop Budaya"}". Ulasan Anda sedang menunggu moderasi sebelum dipublikasikan.`,
    href: "/aktivitas",
  });

  return {
    ok: true,
    review: {
      id: created.id,
      booking_id: created.booking_id,
      rating: created.rating,
      comment: created.comment ?? "",
      status: created.status,
      status_label: REVIEW_STATUS_LABELS[created.status] ?? created.status,
      created_at: created.created_at,
    },
  };
}
