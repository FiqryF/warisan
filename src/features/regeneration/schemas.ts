import { z } from "zod";

export const uuidSchema = z.uuid();

export const programFormatSchema = z.enum(["hybrid", "in_person", "online"]);
export const programAvailabilitySchema = z.enum([
  "all",
  "open",
  "full",
  "closed",
]);
export const programSortSchema = z.enum([
  "title",
  "duration_asc",
  "duration_desc",
  "spots_desc",
]);

export const applicationStatusSchema = z.enum([
  "submitted",
  "under_review",
  "accepted",
  "rejected",
  "in_progress",
  "completed",
  "withdrawn",
]);

export const milestoneStatusSchema = z.enum([
  "pending",
  "submitted",
  "approved",
  "rejected",
]);

export const evaluationResultSchema = z.enum([
  "competent",
  "not_yet_competent",
]);

export const skillLevelSchema = z.enum(["dasar", "menengah", "mahir"]);

export const allowedEvidenceMimeSchema = z.enum([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

export const programListQuerySchema = z
  .object({
    search: z.string().trim().max(120).optional(),
    category: z.string().trim().max(120).optional(),
    region: z.string().trim().max(120).optional(),
    availability: programAvailabilitySchema.default("all"),
    format: programFormatSchema.optional(),
    sort: programSortSchema.default("title"),
    page: z.coerce.number().int().min(1).max(100).default(1),
    page_size: z.coerce.number().int().min(1).max(24).default(8),
  })
  .strict();

export const submitApplicationInputSchema = z
  .object({
    motivation: z.string().trim().min(20).max(2000),
    experience: z.string().trim().max(1000).optional().default(""),
    learning_goal: z.string().trim().max(1000).optional().default(""),
    availability_confirmed: z.literal(true),
    demo_acknowledged: z.literal(true),
  })
  .strict();

export const withdrawApplicationInputSchema = z
  .object({
    action: z.literal("withdraw"),
  })
  .strict();

export const partnerDecisionInputSchema = z
  .object({
    decision: z.enum(["under_review", "accepted", "rejected"]),
    note: z.string().trim().max(500).optional(),
  })
  .strict();

export const submitMilestoneEvidenceInputSchema = z
  .object({
    summary: z.string().trim().min(10).max(500),
    reflection: z.string().trim().min(20).max(3000),
    reference_url: z
      .string()
      .trim()
      .pipe(z.url())
      .refine((url) => url.startsWith("https://"), {
        message: "Tautan rujukan harus menggunakan HTTPS.",
      })
      .optional(),
    storage_path: z.string().trim().min(5).max(300).optional(),
    file_name: z.string().trim().min(1).max(160).optional(),
  })
  .strict();

export const reviewMilestoneInputSchema = z
  .object({
    decision: z.enum(["approved", "rejected"]),
    feedback: z.string().trim().min(5).max(1500),
  })
  .strict();

export const submitEvaluationInputSchema = z
  .object({
    score: z.number().min(0).max(100),
    feedback: z.string().trim().min(10).max(2000),
    result: evaluationResultSchema,
    skill_id: uuidSchema.optional(),
    skill_level: skillLevelSchema.optional(),
    mark_completed: z.boolean().optional().default(false),
  })
  .strict();

export const evidenceUploadUrlInputSchema = z
  .object({
    filename: z.string().trim().min(1).max(160),
    content_type: allowedEvidenceMimeSchema,
    size_bytes: z.number().int().min(1).max(10_000_000),
  })
  .strict();

export type ProgramFormat = z.infer<typeof programFormatSchema>;
export type ProgramAvailability = z.infer<typeof programAvailabilitySchema>;
export type ProgramListQuery = z.infer<typeof programListQuerySchema>;
export type ApplicationStatus = z.infer<typeof applicationStatusSchema>;
export type MilestoneStatus = z.infer<typeof milestoneStatusSchema>;
export type EvaluationResult = z.infer<typeof evaluationResultSchema>;
export type SubmitApplicationInput = z.infer<
  typeof submitApplicationInputSchema
>;
export type PartnerDecisionInput = z.infer<typeof partnerDecisionInputSchema>;
export type SubmitMilestoneEvidenceInput = z.infer<
  typeof submitMilestoneEvidenceInputSchema
>;
export type ReviewMilestoneInput = z.infer<typeof reviewMilestoneInputSchema>;
export type SubmitEvaluationInput = z.infer<typeof submitEvaluationInputSchema>;
export type EvidenceUploadUrlInput = z.infer<
  typeof evidenceUploadUrlInputSchema
>;

export type ProgramSourceRef = {
  title: string;
  publisher: string;
  url: string;
  accessed_at?: string;
};

export type ProgramMeta = {
  photo?: string;
  photo_alt?: string;
  slug: string;
  category: string;
  region: string;
  format: ProgramFormat;
  duration_weeks: number;
  demo_label: string | null;
  enrollment_opens_at: string | null;
  enrollment_closes_at: string | null;
  objectives: string[];
  requirements: string[];
  expected_outcome: string | null;
  safety_note: string | null;
  sources: ProgramSourceRef[];
};

export type MilestoneMeta = {
  week_label: string | null;
  objective: string | null;
  required_activity: string | null;
  expected_outcome: string | null;
  required_submission: string | null;
};

export type MentorMeta = {
  is_demo: boolean;
  display_name: string | null;
  expertise: string | null;
  region: string | null;
};

export type StoredEvidencePayload = {
  schema_version: 1;
  summary: string;
  reflection: string;
  reference_url: string | null;
  storage_path: string | null;
  file_name: string | null;
  submitted_at: string;
  mentor_feedback: string | null;
  reviewed_by_name: string | null;
};

export type PublicProgramSummary = {
  photo?: string;
  photo_alt?: string;
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  region: string;
  format: ProgramFormat;
  duration_weeks: number;
  demo_label: string | null;
  capacity: number | null;
  occupied_seats: number;
  remaining_seats: number | null;
  enrollment_state: "open" | "full" | "closed" | "upcoming";
  enrollment_opens_at: string | null;
  enrollment_closes_at: string | null;
  starts_at: string | null;
  ends_at: string | null;
  location_label: string | null;
  milestone_count: number;
  culture: {
    id: string;
    slug: string;
    name: string;
    category_name: string | null;
    priority_level: string;
  };
  mentor: {
    partner_id: string;
    display_name: string;
    partner_name: string;
    expertise: string;
    region: string;
    is_demo: boolean;
    verified: boolean;
  };
};
