import { randomUUID } from "node:crypto";
import type {
  ApplicationStatus,
  EvidenceUploadUrlInput,
  MentorMeta,
  MilestoneMeta,
  MilestoneStatus,
  ProgramMeta,
  StoredEvidencePayload,
} from "./schemas";

const META_MARKER = "<!-- warisan-regeneration-meta:";
const META_SUFFIX = " -->";

export function parseStructuredDescription<T extends Record<string, unknown>>(
  raw: string | null | undefined,
): { summary: string; meta: Partial<T> } {
  const text = (raw ?? "").trim();
  const start = text.indexOf(META_MARKER);
  if (start === -1) {
    return { summary: text, meta: {} };
  }
  const end = text.indexOf(META_SUFFIX, start + META_MARKER.length);
  if (end === -1) {
    return { summary: text, meta: {} };
  }
  const summary = text.slice(0, start).trim();
  const jsonSlice = text.slice(start + META_MARKER.length, end);
  try {
    const parsed = JSON.parse(jsonSlice) as Partial<T>;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return { summary, meta: parsed };
    }
  } catch {
    // Fall back to plain text if metadata comment is malformed.
  }
  return { summary, meta: {} };
}

export function extractProgramMeta(
  programId: string,
  title: string,
  rawDescription: string,
): { summary: string; meta: ProgramMeta } {
  const { summary, meta } =
    parseStructuredDescription<ProgramMeta>(rawDescription);
  const fallbackSlug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/gu, "-")
      .replace(/^-+|-+$/gu, "") || programId;
  return {
    summary,
    meta: {
      slug:
        typeof meta.slug === "string" && meta.slug ? meta.slug : fallbackSlug,
      category:
        typeof meta.category === "string" && meta.category
          ? meta.category
          : "Budaya Nusantara",
      region:
        typeof meta.region === "string" && meta.region
          ? meta.region
          : "Indonesia",
      format:
        meta.format === "in_person" || meta.format === "online"
          ? meta.format
          : "hybrid",
      duration_weeks:
        typeof meta.duration_weeks === "number" && meta.duration_weeks > 0
          ? meta.duration_weeks
          : 8,
      demo_label:
        typeof meta.demo_label === "string" && meta.demo_label
          ? meta.demo_label
          : null,
      enrollment_opens_at:
        typeof meta.enrollment_opens_at === "string"
          ? meta.enrollment_opens_at
          : null,
      enrollment_closes_at:
        typeof meta.enrollment_closes_at === "string"
          ? meta.enrollment_closes_at
          : null,
      objectives: Array.isArray(meta.objectives)
        ? meta.objectives.filter((x): x is string => typeof x === "string")
        : [],
      requirements: Array.isArray(meta.requirements)
        ? meta.requirements.filter((x): x is string => typeof x === "string")
        : [],
      expected_outcome:
        typeof meta.expected_outcome === "string"
          ? meta.expected_outcome
          : null,
      safety_note:
        typeof meta.safety_note === "string" ? meta.safety_note : null,
      sources: Array.isArray(meta.sources) ? meta.sources : [],
    },
  };
}

export function extractMilestoneMeta(rawDescription: string | null): {
  summary: string;
  meta: MilestoneMeta;
} {
  const { summary, meta } =
    parseStructuredDescription<MilestoneMeta>(rawDescription);
  return {
    summary,
    meta: {
      week_label: typeof meta.week_label === "string" ? meta.week_label : null,
      objective:
        typeof meta.objective === "string" ? meta.objective : summary || null,
      required_activity:
        typeof meta.required_activity === "string"
          ? meta.required_activity
          : null,
      expected_outcome:
        typeof meta.expected_outcome === "string"
          ? meta.expected_outcome
          : null,
      required_submission:
        typeof meta.required_submission === "string"
          ? meta.required_submission
          : null,
    },
  };
}

export function extractMentorMeta(
  partnerName: string,
  rawDescription: string | null,
): { bio: string; meta: MentorMeta } {
  const { summary, meta } =
    parseStructuredDescription<MentorMeta>(rawDescription);
  return {
    bio: summary,
    meta: {
      is_demo: Boolean(meta.is_demo) || partnerName.includes("Demo"),
      display_name:
        typeof meta.display_name === "string" ? meta.display_name : null,
      expertise: typeof meta.expertise === "string" ? meta.expertise : null,
      region: typeof meta.region === "string" ? meta.region : null,
    },
  };
}

export function formatApplicationMotivation(input: {
  motivation: string;
  experience?: string;
  learning_goal?: string;
}): string {
  const sections = [`Motivasi:\n${input.motivation.trim()}`];
  if (input.experience?.trim()) {
    sections.push(`Pengalaman Relevan:\n${input.experience.trim()}`);
  }
  if (input.learning_goal?.trim()) {
    sections.push(`Target Pembelajaran:\n${input.learning_goal.trim()}`);
  }
  return sections.join("\n\n");
}

export function serializeEvidencePayload(
  payload: StoredEvidencePayload,
): string {
  return JSON.stringify(payload);
}

export function parseEvidencePayload(
  raw: string | null | undefined,
): StoredEvidencePayload | null {
  if (!raw?.trim()) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredEvidencePayload>;
    if (
      parsed &&
      parsed.schema_version === 1 &&
      typeof parsed.summary === "string" &&
      typeof parsed.reflection === "string"
    ) {
      return {
        schema_version: 1,
        summary: parsed.summary,
        reflection: parsed.reflection,
        reference_url:
          typeof parsed.reference_url === "string"
            ? parsed.reference_url
            : null,
        storage_path:
          typeof parsed.storage_path === "string" ? parsed.storage_path : null,
        file_name:
          typeof parsed.file_name === "string" ? parsed.file_name : null,
        submitted_at:
          typeof parsed.submitted_at === "string"
            ? parsed.submitted_at
            : new Date().toISOString(),
        mentor_feedback:
          typeof parsed.mentor_feedback === "string"
            ? parsed.mentor_feedback
            : null,
        reviewed_by_name:
          typeof parsed.reviewed_by_name === "string"
            ? parsed.reviewed_by_name
            : null,
      };
    }
  } catch {
    // Legacy or plain storage path fallback.
  }
  return {
    schema_version: 1,
    summary: "Bukti praktik tersimpan",
    reflection: "",
    reference_url: null,
    storage_path: raw.trim(),
    file_name: raw.trim().split("/").at(-1) ?? null,
    submitted_at: "",
    mentor_feedback: null,
    reviewed_by_name: null,
  };
}

export function canTransitionApplication(
  from: ApplicationStatus,
  to: ApplicationStatus,
): boolean {
  if (from === to) return false;
  switch (from) {
    case "submitted":
      return to === "under_review" || to === "withdrawn";
    case "under_review":
      return to === "accepted" || to === "rejected" || to === "withdrawn";
    case "accepted":
      return to === "in_progress" || to === "withdrawn";
    case "in_progress":
      return to === "completed" || to === "withdrawn";
    case "rejected":
    case "completed":
    case "withdrawn":
      return false;
  }
}

export function computeCapacityState(params: {
  capacity: number | null;
  occupiedSeats: number;
  enrollmentOpensAt: string | null;
  enrollmentClosesAt: string | null;
  now?: Date;
}) {
  const nowMs = (params.now ?? new Date()).getTime();
  const occupied = Math.max(0, params.occupiedSeats);
  const remaining =
    params.capacity === null ? null : Math.max(0, params.capacity - occupied);
  const isFull = remaining !== null && remaining <= 0;

  const opensMs = params.enrollmentOpensAt
    ? Date.parse(params.enrollmentOpensAt)
    : Number.NaN;
  const closesMs = params.enrollmentClosesAt
    ? Date.parse(params.enrollmentClosesAt)
    : Number.NaN;

  let enrollmentState: "open" | "full" | "closed" | "upcoming" = "open";
  if (Number.isFinite(opensMs) && nowMs < opensMs) {
    enrollmentState = "upcoming";
  } else if (Number.isFinite(closesMs) && nowMs > closesMs) {
    enrollmentState = "closed";
  } else if (isFull) {
    enrollmentState = "full";
  }

  return {
    occupied_seats: occupied,
    remaining_seats: remaining,
    is_full: isFull,
    enrollment_state: enrollmentState,
  };
}

export type MilestoneAccessState =
  "locked" | "available" | "submitted" | "revision_required" | "approved";

export function computeMilestoneProgression(
  orderedMilestones: ReadonlyArray<{ id: string; sort_order: number }>,
  progressByMilestone: ReadonlyMap<
    string,
    { status: MilestoneStatus; reviewed_at: string | null }
  >,
) {
  const sorted = [...orderedMilestones].sort(
    (a, b) => a.sort_order - b.sort_order,
  );
  const states = new Map<string, MilestoneAccessState>();
  let approvedCount = 0;
  let submittedCount = 0;
  let previousApproved = true;
  let nextMilestoneId: string | null = null;

  for (const milestone of sorted) {
    const progress = progressByMilestone.get(milestone.id);
    if (progress?.status === "approved") {
      states.set(milestone.id, "approved");
      approvedCount += 1;
      previousApproved = true;
    } else if (!previousApproved) {
      states.set(milestone.id, "locked");
    } else if (progress?.status === "submitted") {
      states.set(milestone.id, "submitted");
      submittedCount += 1;
      nextMilestoneId ??= milestone.id;
      previousApproved = false;
    } else if (progress?.status === "rejected") {
      states.set(milestone.id, "revision_required");
      nextMilestoneId ??= milestone.id;
      previousApproved = false;
    } else {
      states.set(milestone.id, "available");
      nextMilestoneId ??= milestone.id;
      previousApproved = false;
    }
  }

  const totalCount = sorted.length;
  const progressPercent =
    totalCount > 0 ? Math.round((approvedCount / totalCount) * 100) : 0;

  return {
    states,
    approved_count: approvedCount,
    submitted_count: submittedCount,
    total_count: totalCount,
    progress_percent: progressPercent,
    all_approved: totalCount > 0 && approvedCount === totalCount,
    next_milestone_id: nextMilestoneId,
  };
}

export function canCompleteProgram(
  allMilestonesApproved: boolean,
  hasCompetentEvaluation: boolean,
): boolean {
  return allMilestonesApproved && hasCompetentEvaluation;
}

const MIME_EXTENSIONS: Record<EvidenceUploadUrlInput["content_type"], string> =
  {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "application/pdf": ".pdf",
  };

export function buildSafeEvidenceObjectPath(
  userId: string,
  applicationId: string,
  contentType: EvidenceUploadUrlInput["content_type"],
): string {
  const ext = MIME_EXTENSIONS[contentType];
  return `${userId}/regeneration-${applicationId}-${randomUUID()}${ext}`;
}

export function isOwnedEvidencePath(
  userId: string,
  storagePath: string,
): boolean {
  if (!storagePath.startsWith(`${userId}/`)) return false;
  if (storagePath.includes("..") || storagePath.includes("\\")) return false;
  return /^[0-9a-f-]+\/[a-zA-Z0-9._-]+$/u.test(storagePath);
}

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  submitted: "Menunggu Tinjauan",
  under_review: "Sedang Ditinjau",
  accepted: "Diterima",
  rejected: "Belum Diterima",
  in_progress: "Sedang Berlangsung",
  completed: "Program Selesai",
  withdrawn: "Dibatalkan Pemohon",
};

export const PROGRAM_FORMAT_LABELS = {
  hybrid: "Campuran (Daring & Luring)",
  in_person: "Tatap Muka",
  online: "Daring Terbimbing",
} as const;
