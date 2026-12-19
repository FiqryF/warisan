import { z } from "zod";

export const REVIEW_MAX_COMMENT_CHARS = 1000;

export const reviewCreateSchema = z.strictObject({
  booking_id: z.uuid(),
  rating: z
    .number()
    .int()
    .min(1, "Rating minimal 1.")
    .max(5, "Rating maksimal 5."),
  comment: z
    .string()
    .trim()
    .min(5, "Komentar ulasan minimal 5 karakter.")
    .max(
      REVIEW_MAX_COMMENT_CHARS,
      `Komentar ulasan maksimal ${REVIEW_MAX_COMMENT_CHARS} karakter.`,
    ),
});

export type ReviewCreateInput = z.infer<typeof reviewCreateSchema>;

export const reviewListQuerySchema = z.object({
  program_id: z.uuid(),
});

export const REVIEW_STATUS_LABELS: Record<string, string> = {
  pending: "Menunggu Moderasi",
  published: "Dipublikasikan",
  rejected: "Ditolak Moderasi",
  archived: "Diarsipkan",
};

export function computePublishedRatingAggregate(
  reviews: ReadonlyArray<{ rating: number; status: string }>,
): { average_rating: number | null; review_count: number } {
  const published = reviews.filter((r) => r.status === "published");
  if (published.length === 0) {
    return { average_rating: null, review_count: 0 };
  }
  const sum = published.reduce((acc, r) => acc + r.rating, 0);
  return {
    average_rating: Number((sum / published.length).toFixed(2)),
    review_count: published.length,
  };
}

export interface ProgramReviewItem {
  readonly id: string;
  readonly rating: number;
  readonly comment: string | null;
  readonly status: string;
  readonly status_label: string;
  readonly reviewer_name: string;
  readonly is_own: boolean;
  readonly created_at: string;
}

export interface ProgramReviewsSummary {
  readonly program_id: string;
  readonly average_rating: number | null;
  readonly review_count: number;
  readonly items: ProgramReviewItem[];
  readonly eligible_booking_ids: string[];
  readonly own_reviews: ProgramReviewItem[];
}
