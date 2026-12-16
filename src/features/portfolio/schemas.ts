import { z } from "zod";

export const uuidSchema = z.uuid();

export const PORTFOLIO_VISIBILITIES = ["private", "public"] as const;
export type PortfolioVisibility = (typeof PORTFOLIO_VISIBILITIES)[number];

export const PORTFOLIO_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export type PortfolioAllowedMimeType =
  (typeof PORTFOLIO_ALLOWED_MIME_TYPES)[number];

export const MAX_PORTFOLIO_MEDIA_BYTES = 10_000_000;

export const safeStoragePathSchema = z
  .string()
  .trim()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|pdf)$/i,
    "Jalur media portofolio tidak valid.",
  );

export const createPortfolioItemSchema = z.strictObject({
  title: z.string().trim().min(3).max(200),
  culture_id: uuidSchema,
  description: z.string().trim().min(10).max(2000),
  visibility: z.enum(PORTFOLIO_VISIBILITIES).default("private"),
  media_path: safeStoragePathSchema.nullable().optional(),
  category_label: z.string().trim().max(80).optional(),
  created_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  learning_context: z.string().trim().max(400).optional(),
  attribution: z.string().trim().max(240).optional(),
});

export type CreatePortfolioItemInput = z.infer<
  typeof createPortfolioItemSchema
>;

export const updatePortfolioItemSchema = z
  .strictObject({
    title: z.string().trim().min(3).max(200).optional(),
    culture_id: uuidSchema.optional(),
    description: z.string().trim().min(10).max(2000).optional(),
    visibility: z.enum(PORTFOLIO_VISIBILITIES).optional(),
    media_path: safeStoragePathSchema.nullable().optional(),
    remove_media: z.boolean().optional(),
    category_label: z.string().trim().max(80).nullable().optional(),
    created_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
    learning_context: z.string().trim().max(400).nullable().optional(),
    attribution: z.string().trim().max(240).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu kolom perubahan karya budaya harus diisi.",
  });

export type UpdatePortfolioItemInput = z.infer<
  typeof updatePortfolioItemSchema
>;

export const portfolioUploadUrlSchema = z.strictObject({
  filename: z.string().trim().min(3).max(160),
  content_type: z.enum(PORTFOLIO_ALLOWED_MIME_TYPES),
  size_bytes: z.number().int().min(1).max(MAX_PORTFOLIO_MEDIA_BYTES),
});

export type PortfolioUploadUrlInput = z.infer<typeof portfolioUploadUrlSchema>;

export const updatePortfolioVisibilitySchema = z.strictObject({
  portfolio_visibility: z.enum(PORTFOLIO_VISIBILITIES),
  bio: z.string().trim().max(500).nullable().optional(),
});

export type UpdatePortfolioVisibilityInput = z.infer<
  typeof updatePortfolioVisibilitySchema
>;

export interface PortfolioWorkMeta {
  category_label: string | null;
  created_date: string | null;
  learning_context: string | null;
  attribution: string | null;
}

export interface PortfolioWorkItemView {
  id: string;
  user_id: string;
  culture_id: string;
  culture_slug: string;
  culture_name: string;
  title: string;
  description: string;
  visibility: PortfolioVisibility;
  media_path: string | null;
  media_signed_url: string | null;
  media_kind: "image" | "pdf" | null;
  category_label: string | null;
  created_date: string | null;
  learning_context: string | null;
  attribution: string | null;
  verification_label: "Karya Mandiri";
  created_at: string;
  updated_at: string;
}

export interface VerifiedSkillView {
  id: string;
  evaluation_id: string;
  skill_id: string;
  skill_name: string;
  skill_description: string | null;
  level: string;
  status: "valid" | "revoked";
  validated_at: string;
  evaluation_result: "competent" | "not_yet_competent";
  program_id: string;
  program_slug: string;
  program_title: string;
  culture_id: string;
  culture_slug: string;
  culture_name: string;
  mentor_name: string;
  verification_statement: string;
}

export interface PortfolioLearningCourseView {
  course_id: string;
  language_slug: string;
  language_name: string;
  region: string;
  completed_lessons: number;
  total_lessons: number;
  completed_units: number;
  total_units: number;
  progress_percent: number;
  achievement_label: string;
}

export interface PortfolioWorkshopAttendanceView {
  booking_id: string;
  workshop_id: string;
  workshop_slug: string;
  workshop_title: string;
  workshop_region: string;
  organizer_name: string;
  starts_at: string;
  checked_in_at: string | null;
  participation_status:
    "attended" | "upcoming" | "awaiting_payment" | "cancelled";
  verification_label: string;
}

export interface PortfolioRegenerationHistoryView {
  application_id: string;
  program_id: string;
  program_slug: string;
  program_title: string;
  region: string;
  mentor_name: string;
  status: string;
  approved_milestones: number;
  total_milestones: number;
  progress_percent: number;
}

export interface PortfolioSummaryStats {
  verified_skills_count: number;
  revoked_skills_count: number;
  cultural_works_count: number;
  public_works_count: number;
  completed_regeneration_count: number;
  completed_lessons_count: number;
  completed_units_count: number;
  total_xp: number;
  current_streak: number;
  attended_workshops_count: number;
}

export interface PersonalPortfolioView {
  owner: {
    id: string;
    full_name: string;
    bio: string | null;
    portfolio_visibility: PortfolioVisibility;
    show_portfolio: boolean;
    public_url: string;
  };
  stats: PortfolioSummaryStats;
  verified_skills: VerifiedSkillView[];
  cultural_works: PortfolioWorkItemView[];
  learning: {
    total_xp: number;
    current_streak: number;
    longest_streak: number;
    achievements: Array<{
      id: string;
      title: string;
      description: string;
      earned: boolean;
    }>;
    courses: PortfolioLearningCourseView[];
    disclaimer: string;
  };
  workshop_participation: {
    attended: PortfolioWorkshopAttendanceView[];
    other_reservations: PortfolioWorkshopAttendanceView[];
    disclaimer: string;
  };
  regeneration_history: PortfolioRegenerationHistoryView[];
  available_cultures: Array<{
    id: string;
    slug: string;
    name: string;
  }>;
}

export interface PublicPortfolioView {
  owner: {
    id: string;
    display_name: string;
    bio: string | null;
  };
  stats: {
    verified_skills_count: number;
    public_works_count: number;
    completed_regeneration_count: number;
    completed_lessons_count: number;
    completed_units_count: number;
    total_xp: number;
    attended_workshops_count: number;
  };
  verified_skills: VerifiedSkillView[];
  cultural_works: Array<{
    id: string;
    title: string;
    description: string;
    culture_slug: string;
    culture_name: string;
    media_signed_url: string | null;
    media_kind: "image" | "pdf" | null;
    category_label: string | null;
    created_date: string | null;
    learning_context: string | null;
    attribution: string | null;
    verification_label: "Karya Mandiri";
    created_at: string;
  }>;
  learning: {
    total_xp: number;
    courses: PortfolioLearningCourseView[];
    earned_achievements: Array<{
      id: string;
      title: string;
      description: string;
    }>;
    disclaimer: string;
  };
  attended_workshops: Array<{
    workshop_title: string;
    workshop_region: string;
    organizer_name: string;
    starts_at: string;
    checked_in_at: string | null;
    verification_label: string;
  }>;
  disclaimers: {
    verified_skill: string;
    cultural_work: string;
    learning: string;
    workshop: string;
  };
}
