import { randomUUID } from "node:crypto";
import type {
  PersonalPortfolioView,
  PortfolioAllowedMimeType,
  PortfolioLearningCourseView,
  PortfolioSummaryStats,
  PortfolioWorkMeta,
  PublicPortfolioView,
  VerifiedSkillView,
} from "./schemas";

const PORTFOLIO_META_PREFIX = "<!-- warisan-portfolio-meta:";
const PORTFOLIO_META_END = "-->";

const MIME_TO_EXTENSIONS: Record<PortfolioAllowedMimeType, readonly string[]> =
  {
    "image/jpeg": ["jpg", "jpeg"],
    "image/png": ["png"],
    "image/webp": ["webp"],
    "application/pdf": ["pdf"],
  };

const MIME_TO_CANONICAL_EXT: Record<PortfolioAllowedMimeType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export const PORTFOLIO_DISCLAIMERS = {
  verified_skill:
    "Keterampilan tervalidasi melalui Program Regenerasi WARISAN berdasarkan evaluasi mentor berwenang. Validasi ini bukan sertifikasi profesi resmi negara atau gelar akademik.",
  cultural_work:
    "Karya Mandiri diunggah langsung oleh pemilik portofolio sebagai dokumentasi praktik budaya dan dibedakan dari kompetensi yang divalidasi mentor.",
  learning:
    "Pencapaian Pembelajaran mencerminkan progres modul bahasa daerah pengantar di WARISAN (DD-015) dan bukan sertifikasi kemahiran bahasa formal.",
  workshop:
    "Partisipasi Terverifikasi mencerminkan kehadiran nyata pada sesi Katalog Workshop dan tidak otomatis merupakan sertifikasi kompetensi budaya.",
} as const;

export function encodePortfolioDescription(
  summary: string,
  meta: PortfolioWorkMeta,
): string {
  const cleanSummary = summary.trim();
  const hasMeta = Boolean(
    meta.category_label ||
    meta.created_date ||
    meta.learning_context ||
    meta.attribution,
  );
  if (!hasMeta) return cleanSummary;
  return `${cleanSummary}\n\n${PORTFOLIO_META_PREFIX}${JSON.stringify(meta)} ${PORTFOLIO_META_END}`;
}

export function extractPortfolioDescription(
  raw: string | null | undefined = "",
): {
  summary: string;
  meta: PortfolioWorkMeta;
} {
  const fallbackMeta: PortfolioWorkMeta = {
    category_label: null,
    created_date: null,
    learning_context: null,
    attribution: null,
  };
  const source = typeof raw === "string" ? raw : "";
  const startIdx = source.indexOf(PORTFOLIO_META_PREFIX);
  const endIdx =
    startIdx >= 0
      ? source.indexOf(
          PORTFOLIO_META_END,
          startIdx + PORTFOLIO_META_PREFIX.length,
        )
      : -1;
  if (startIdx < 0 || endIdx < 0) {
    return { summary: source.trim(), meta: fallbackMeta };
  }
  const summary = source.slice(0, startIdx).trim();
  const payload = source
    .slice(startIdx + PORTFOLIO_META_PREFIX.length, endIdx)
    .trim();

  try {
    const parsed: unknown = JSON.parse(payload);
    if (typeof parsed !== "object" || parsed === null) {
      return { summary, meta: fallbackMeta };
    }
    const rec = parsed as Record<string, unknown>;
    return {
      summary,
      meta: {
        category_label:
          typeof rec.category_label === "string" &&
          rec.category_label.trim().length > 0
            ? rec.category_label.trim()
            : null,
        created_date:
          typeof rec.created_date === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(rec.created_date.trim())
            ? rec.created_date.trim()
            : null,
        learning_context:
          typeof rec.learning_context === "string" &&
          rec.learning_context.trim().length > 0
            ? rec.learning_context.trim()
            : null,
        attribution:
          typeof rec.attribution === "string" &&
          rec.attribution.trim().length > 0
            ? rec.attribution.trim()
            : null,
      },
    };
  } catch {
    return { summary, meta: fallbackMeta };
  }
}

export function isValidExtensionForMime(
  filename: string,
  mime: PortfolioAllowedMimeType,
): boolean {
  const cleaned = filename.trim().toLowerCase();
  if (
    cleaned.includes("/") ||
    cleaned.includes("\\") ||
    cleaned.includes("..")
  ) {
    return false;
  }
  const dotIdx = cleaned.lastIndexOf(".");
  if (dotIdx < 1 || dotIdx === cleaned.length - 1) return false;
  const ext = cleaned.slice(dotIdx + 1);
  return MIME_TO_EXTENSIONS[mime].includes(ext);
}

export function buildSafePortfolioObjectPath(
  userId: string,
  mime: PortfolioAllowedMimeType,
  uniqueToken: string = randomUUID().replaceAll("-", "").slice(0, 16),
): string {
  const ext = MIME_TO_CANONICAL_EXT[mime];
  return `${userId}/pf_${uniqueToken}.${ext}`;
}

export function isOwnedPortfolioMediaPath(
  userId: string,
  mediaPath: string | null | undefined,
): boolean {
  if (!mediaPath) return false;
  const trimmed = mediaPath.trim();
  if (trimmed.includes("..") || trimmed.includes("\\")) return false;
  const pattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[a-z0-9_-]+\.(jpg|jpeg|png|webp|pdf)$/i;
  if (!pattern.test(trimmed)) return false;
  return trimmed.startsWith(`${userId}/`);
}

export function detectMediaKind(
  mediaPath: string | null | undefined,
): "image" | "pdf" | null {
  if (!mediaPath) return null;
  const lower = mediaPath.trim().toLowerCase();
  if (lower.endsWith(".pdf")) return "pdf";
  if (
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".png") ||
    lower.endsWith(".webp")
  ) {
    return "image";
  }
  return null;
}

export function formatSkillLevelLabel(level: string): string {
  const lower = level.trim().toLowerCase();
  if (lower === "dasar" || lower === "beginner" || lower === "basic") {
    return "Tingkat Dasar";
  }
  if (lower === "menengah" || lower === "intermediate") {
    return "Tingkat Menengah";
  }
  if (lower === "lanjut" || lower === "advanced") {
    return "Tingkat Lanjut";
  }
  return level.trim() || "Dasar";
}

export function buildLearningAchievementLabel(
  course: Pick<
    PortfolioLearningCourseView,
    "language_name" | "completed_lessons" | "total_lessons" | "completed_units"
  >,
): string {
  if (
    course.total_lessons > 0 &&
    course.completed_lessons >= course.total_lessons
  ) {
    return `Menyelesaikan ${course.language_name} Dasar (${course.completed_lessons} pelajaran)`;
  }
  if (course.completed_units > 0) {
    return `Menuntaskan ${course.completed_units} unit & ${course.completed_lessons} pelajaran ${course.language_name}`;
  }
  if (course.completed_lessons > 0) {
    return `Menyelesaikan ${course.completed_lessons} pelajaran ${course.language_name}`;
  }
  return `Terdaftar pada modul ${course.language_name}`;
}

export function deduplicateVerifiedSkills(
  skills: readonly VerifiedSkillView[],
): VerifiedSkillView[] {
  const byKey = new Map<string, VerifiedSkillView>();
  for (const item of skills) {
    const key = `${item.skill_id}:${item.evaluation_id}`;
    const existing = byKey.get(key);
    if (
      !existing ||
      item.validated_at.localeCompare(existing.validated_at) > 0
    ) {
      byKey.set(key, item);
    }
  }
  return Array.from(byKey.values()).sort((a, b) =>
    b.validated_at.localeCompare(a.validated_at),
  );
}

export function computePortfolioStats(params: {
  verifiedSkills: readonly VerifiedSkillView[];
  culturalWorks: readonly { visibility: "private" | "public" }[];
  regenerationHistory: readonly { status: string }[];
  learningCourses: readonly {
    completed_lessons: number;
    completed_units: number;
  }[];
  totalXp: number;
  currentStreak: number;
  attendedWorkshopsCount: number;
}): PortfolioSummaryStats {
  const validSkills = params.verifiedSkills.filter(
    (s) => s.status === "valid" && s.evaluation_result === "competent",
  );
  const revokedSkills = params.verifiedSkills.filter(
    (s) => s.status === "revoked",
  );
  const completedLessons = params.learningCourses.reduce(
    (sum, c) => sum + c.completed_lessons,
    0,
  );
  const completedUnits = params.learningCourses.reduce(
    (sum, c) => sum + c.completed_units,
    0,
  );
  const completedRegenerations = params.regenerationHistory.filter(
    (r) => r.status === "completed",
  ).length;
  const publicWorksCount = params.culturalWorks.filter(
    (w) => w.visibility === "public",
  ).length;

  return {
    verified_skills_count: validSkills.length,
    revoked_skills_count: revokedSkills.length,
    cultural_works_count: params.culturalWorks.length,
    public_works_count: publicWorksCount,
    completed_regeneration_count: completedRegenerations,
    completed_lessons_count: completedLessons,
    completed_units_count: completedUnits,
    total_xp: Math.max(0, Math.trunc(params.totalXp)),
    current_streak: Math.max(0, Math.trunc(params.currentStreak)),
    attended_workshops_count: Math.max(
      0,
      Math.trunc(params.attendedWorkshopsCount),
    ),
  };
}

export function projectPublicPortfolio(
  personal: PersonalPortfolioView,
): PublicPortfolioView | null {
  if (
    personal.owner.portfolio_visibility !== "public" ||
    !personal.owner.show_portfolio
  ) {
    return null;
  }

  const publicSkills = personal.verified_skills.filter(
    (s) => s.status === "valid" && s.evaluation_result === "competent",
  );
  const publicWorks = personal.cultural_works
    .filter((w) => w.visibility === "public")
    .map((w) => ({
      id: w.id,
      title: w.title,
      description: w.description,
      culture_slug: w.culture_slug,
      culture_name: w.culture_name,
      media_signed_url: w.media_signed_url,
      media_kind: w.media_kind,
      category_label: w.category_label,
      created_date: w.created_date,
      learning_context: w.learning_context,
      attribution: w.attribution,
      verification_label: "Karya Mandiri" as const,
      created_at: w.created_at,
    }));

  const activeCourses = personal.learning.courses.filter(
    (c) => c.completed_lessons > 0,
  );
  const earnedAchievements = personal.learning.achievements
    .filter((a) => a.earned)
    .map(({ id, title, description }) => ({ id, title, description }));

  const attended = personal.workshop_participation.attended.map((w) => ({
    workshop_title: w.workshop_title,
    workshop_region: w.workshop_region,
    organizer_name: w.organizer_name,
    starts_at: w.starts_at,
    checked_in_at: w.checked_in_at,
    verification_label: w.verification_label,
  }));

  return {
    owner: {
      id: personal.owner.id,
      display_name: personal.owner.full_name,
      bio: personal.owner.bio,
    },
    stats: {
      verified_skills_count: publicSkills.length,
      public_works_count: publicWorks.length,
      completed_regeneration_count: personal.stats.completed_regeneration_count,
      completed_lessons_count: personal.stats.completed_lessons_count,
      completed_units_count: personal.stats.completed_units_count,
      total_xp: personal.stats.total_xp,
      attended_workshops_count: attended.length,
    },
    verified_skills: publicSkills,
    cultural_works: publicWorks,
    learning: {
      total_xp: personal.learning.total_xp,
      courses: activeCourses,
      earned_achievements: earnedAchievements,
      disclaimer: PORTFOLIO_DISCLAIMERS.learning,
    },
    attended_workshops: attended,
    disclaimers: { ...PORTFOLIO_DISCLAIMERS },
  };
}
