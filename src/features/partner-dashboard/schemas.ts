import { z } from "zod";
import { PARTNER_TYPES } from "@/features/partners/schemas";

export const uuidSchema = z.uuid();

export const PUBLISHABLE_STATUSES = [
  "draft",
  "pending_review",
  "published",
  "rejected",
  "archived",
] as const;

export type PublishableStatus = (typeof PUBLISHABLE_STATUSES)[number];

export const PUBLISHABLE_STATUS_LABELS: Record<string, string> = {
  draft: "Draf",
  pending_review: "Menunggu Moderasi Admin",
  published: "Dipublikasikan",
  rejected: "Perlu Revisi",
  archived: "Diarsipkan",
};

/**
 * Partners (non-Admin) may only transition draft -> pending_review,
 * rejected -> draft / pending_review, or published/draft -> archived.
 * Direct publication is strictly reserved for Admin moderation (Phase 7.14).
 */
export function canPartnerTransitionStatus(
  current: PublishableStatus,
  target: PublishableStatus,
): boolean {
  if (current === target) return true;
  if (target === "published" || target === "rejected") return false;
  if (
    current === "draft" &&
    (target === "pending_review" || target === "archived")
  ) {
    return true;
  }
  if (
    current === "rejected" &&
    (target === "draft" || target === "pending_review")
  ) {
    return true;
  }
  if (current === "published" && target === "archived") {
    return true;
  }
  return false;
}

export const partnerProfileUpdateSchema = z.strictObject({
  name: z.string().trim().min(3).max(150),
  type: z.enum(PARTNER_TYPES),
  description: z.string().trim().min(20).max(2000),
  region: z.string().trim().min(2).max(100),
  expertise: z.string().trim().min(3).max(150),
  community_name: z.string().trim().max(150).optional().default(""),
  experience_summary: z.string().trim().max(500).optional().default(""),
  public_location: z.string().trim().max(200).optional().default(""),
  public_contact: z.string().trim().max(200).optional().default(""),
});

export type PartnerProfileUpdateInput = z.infer<
  typeof partnerProfileUpdateSchema
>;

export const partnerCultureCreateSchema = z.strictObject({
  name: z.string().trim().min(3).max(180),
  category_id: uuidSchema,
  description: z.string().trim().min(30).max(4000),
  history: z.string().trim().max(4000).optional().default(""),
  philosophy: z.string().trim().max(3000).optional().default(""),
  location_name: z.string().trim().min(2).max(150),
  province: z.string().trim().min(2).max(100),
  city: z.string().trim().max(100).optional().default(""),
  latitude: z.coerce.number().min(-11).max(6),
  longitude: z.coerce.number().min(95).max(141),
  source_title: z.string().trim().min(3).max(255),
  source_publisher: z.string().trim().min(2).max(255),
  source_url: z
    .string()
    .trim()
    .url("URL sumber harus valid (https://...)")
    .refine((u) => u.startsWith("https://") || u.startsWith("http://"), {
      message: "URL sumber harus menggunakan protokol http atau https.",
    }),
});

export const partnerCultureUpdateSchema = z.strictObject({
  name: z.string().trim().min(3).max(180).optional(),
  category_id: uuidSchema.optional(),
  description: z.string().trim().min(30).max(4000).optional(),
  history: z.string().trim().max(4000).optional(),
  philosophy: z.string().trim().max(3000).optional(),
  action: z.enum(["save_draft", "submit_review", "archive"]).optional(),
});

export const partnerQuizQuestionSchema = z
  .strictObject({
    prompt: z.string().trim().min(5).max(400),
    options: z.array(z.string().trim().min(1).max(200)).min(2).max(6),
    correct_index: z.coerce.number().int().min(0).max(5),
    explanation: z.string().trim().min(5).max(500),
  })
  .refine((q) => q.correct_index < q.options.length, {
    message: "Indeks jawaban benar harus merujuk ke salah satu pilihan.",
  });

export const partnerLearningCreateSchema = z.strictObject({
  culture_id: uuidSchema,
  title: z.string().trim().min(4).max(200),
  description: z.string().trim().min(20).max(2000),
  difficulty: z
    .enum(["beginner", "intermediate", "advanced"])
    .default("beginner"),
  lesson_title: z.string().trim().min(4).max(200),
  lesson_content: z.string().trim().min(30).max(5000),
  passing_score: z.coerce.number().int().min(50).max(100).default(70),
  questions: z.array(partnerQuizQuestionSchema).min(1).max(10),
});

export const partnerLearningUpdateSchema = z.strictObject({
  title: z.string().trim().min(4).max(200).optional(),
  description: z.string().trim().min(20).max(2000).optional(),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  action: z.enum(["save_draft", "submit_review", "archive"]).optional(),
});

export const partnerProgramCreateSchema = z.strictObject({
  type: z.enum(["regeneration", "experience"]),
  culture_id: uuidSchema,
  title: z.string().trim().min(4).max(200),
  summary: z.string().trim().min(20).max(2000),
  region: z.string().trim().min(2).max(100),
  category: z.string().trim().min(2).max(100).default("Budaya Nusantara"),
  capacity: z.coerce.number().int().min(1).max(200),
  format: z
    .enum(["in_person", "online", "hybrid"])
    .optional()
    .default("hybrid"),
  duration_weeks: z.coerce.number().int().min(1).max(52).optional().default(6),
  duration_hours: z.coerce.number().min(1).max(24).optional().default(2),
  price: z.coerce.number().int().min(0).max(10_000_000).optional().default(0),
  requirements: z.string().trim().max(1500).optional().default(""),
  expected_outcome: z.string().trim().max(1000).optional().default(""),
});

export const partnerProgramUpdateSchema = z.strictObject({
  title: z.string().trim().min(4).max(200).optional(),
  summary: z.string().trim().min(20).max(2000).optional(),
  capacity: z.coerce.number().int().min(1).max(200).optional(),
  action: z.enum(["save_draft", "submit_review", "archive"]).optional(),
});

export const partnerMilestoneCreateSchema = z.strictObject({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(1500),
  sort_order: z.coerce.number().int().min(1).max(50),
});

export const partnerSessionCreateSchema = z
  .strictObject({
    starts_at: z.string().datetime({ offset: true }),
    ends_at: z.string().datetime({ offset: true }),
    capacity: z.coerce.number().int().min(1).max(500),
    price: z.coerce.number().int().min(0).max(10_000_000),
    location_name: z.string().trim().min(2).max(150),
    province: z.string().trim().min(2).max(100),
    city: z.string().trim().max(100).optional().default(""),
    location_visibility: z.enum(["public", "private"]).default("public"),
  })
  .refine((s) => Date.parse(s.starts_at) < Date.parse(s.ends_at), {
    message: "Waktu mulai sesi harus lebih awal daripada waktu selesai.",
  });

export const partnerSessionUpdateSchema = z
  .strictObject({
    session_id: uuidSchema,
    starts_at: z.string().datetime({ offset: true }).optional(),
    ends_at: z.string().datetime({ offset: true }).optional(),
    capacity: z.coerce.number().int().min(1).max(500).optional(),
    location_name: z.string().trim().min(2).max(150).optional(),
  })
  .refine(
    (s) =>
      !s.starts_at ||
      !s.ends_at ||
      Date.parse(s.starts_at) < Date.parse(s.ends_at),
    {
      message: "Waktu mulai sesi harus lebih awal daripada waktu selesai.",
    },
  );

export function validateSessionCapacityUpdate(
  newCapacity: number,
  occupiedSeats: number,
): { ok: true } | { ok: false; message: string } {
  if (newCapacity < occupiedSeats) {
    return {
      ok: false,
      message: `Kapasitas baru (${newCapacity}) tidak boleh lebih kecil dari kursi yang sudah terisi atau ditahan (${occupiedSeats}).`,
    };
  }
  return { ok: true };
}

export interface PartnerFinancialSummary {
  readonly confirmed_count: number;
  readonly pending_count: number;
  readonly failed_or_cancelled_count: number;
  readonly free_confirmed_count: number;
  readonly gross_recorded_idr: number;
  readonly platform_fee_idr: number;
  readonly net_recorded_idr: number;
  readonly is_sandbox: true;
}

export function computePartnerFinancialSummary(
  rows: readonly { status: string; amount: number; is_free: boolean }[],
): PartnerFinancialSummary {
  let confirmed_count = 0;
  let pending_count = 0;
  let failed_or_cancelled_count = 0;
  let free_confirmed_count = 0;
  let gross_recorded_idr = 0;

  for (const r of rows) {
    if (r.is_free && r.status === "free_confirmed") {
      free_confirmed_count += 1;
    } else if (r.status === "confirmed" || r.status === "paid") {
      confirmed_count += 1;
      gross_recorded_idr += Math.max(0, Number(r.amount || 0));
    } else if (r.status === "pending" || r.status === "under_review") {
      pending_count += 1;
    } else {
      failed_or_cancelled_count += 1;
    }
  }

  // Development baseline: 0% platform fee deducted on Sandbox (no hardcoded BMC production commission).
  const platform_fee_idr = 0;
  const net_recorded_idr = gross_recorded_idr - platform_fee_idr;

  return {
    confirmed_count,
    pending_count,
    failed_or_cancelled_count,
    free_confirmed_count,
    gross_recorded_idr,
    platform_fee_idr,
    net_recorded_idr,
    is_sandbox: true,
  };
}

export function slugifyTitle(title: string, suffix: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-+|-+$/gu, "")
    .slice(0, 64);
  return `${base || "warisan"}-${suffix.slice(0, 6)}`;
}
