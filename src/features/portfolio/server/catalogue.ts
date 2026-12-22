import "server-only";
import { privateUrlLifetime } from "@/features/auth/server/session";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import type { Database, Json } from "@/types/database.generated";
import { readUserLearningOverview } from "@/features/learning/server/catalogue";
import { listApplicationsForUser } from "@/features/regeneration/server/catalogue";
import { listUserWorkshopBookings } from "@/features/experiences/server/catalogue";
import {
  buildLearningAchievementLabel,
  buildSafePortfolioObjectPath,
  computePortfolioStats,
  deduplicateVerifiedSkills,
  detectMediaKind,
  encodePortfolioDescription,
  extractPortfolioDescription,
  isOwnedPortfolioMediaPath,
  isValidExtensionForMime,
  PORTFOLIO_DISCLAIMERS,
  projectPublicPortfolio,
} from "../engine";
import {
  type CreatePortfolioItemInput,
  type PersonalPortfolioView,
  type PortfolioLearningCourseView,
  type PortfolioRegenerationHistoryView,
  type PortfolioVisibility,
  type PortfolioWorkItemView,
  type PortfolioWorkshopAttendanceView,
  type PortfolioUploadUrlInput,
  type PublicPortfolioView,
  type UpdatePortfolioItemInput,
  type UpdatePortfolioVisibilityInput,
  type VerifiedSkillView,
} from "../schemas";

export interface PortfolioServiceError {
  ok: false;
  code:
    | "VALIDATION_ERROR"
    | "NOT_FOUND"
    | "FORBIDDEN"
    | "CONFLICT"
    | "INVALID_MEDIA_PATH"
    | "SERVICE_UNAVAILABLE";
  message: string;
  status: number;
}

export type PortfolioServiceResult<T> =
  { ok: true; data: T } | PortfolioServiceError;

const SIGNED_URL_TTL_SECONDS = 300;

async function createSignedReadUrlMap(
  paths: readonly string[],
  published = false,
): Promise<Map<string, string>> {
  const unique = Array.from(new Set(paths.filter(Boolean)));
  const map = new Map<string, string>();
  if (unique.length === 0) return map;
  const ttl = published
    ? SIGNED_URL_TTL_SECONDS
    : await privateUrlLifetime(SIGNED_URL_TTL_SECONDS);
  if (!ttl) return map;

  const admin = createPrivilegedSupabaseClient();
  const entries = await Promise.all(
    unique.map(async (storagePath) => {
      const { data } = await admin.storage
        .from("portfolio-media")
        .createSignedUrl(storagePath, ttl);
      return [storagePath, data?.signedUrl ?? null] as const;
    }),
  );
  for (const [storagePath, url] of entries) {
    if (url) map.set(storagePath, url);
  }
  return map;
}

async function readPortfolioMediaPathsByIds(
  itemIds: readonly string[],
): Promise<Map<string, string | null>> {
  const map = new Map<string, string | null>();
  if (itemIds.length === 0) return map;

  const admin = createPrivilegedSupabaseClient();
  const { data } = await admin
    .from("portfolio_items")
    .select("id, media_path")
    .in("id", [...itemIds]);

  for (const row of data ?? []) {
    map.set(row.id, row.media_path ?? null);
  }
  return map;
}

async function loadCultureLookup(
  client: SupabaseClient<Database>,
): Promise<Map<string, { id: string; slug: string; name: string }>> {
  const { data } = await client
    .from("cultures")
    .select("id, slug, name")
    .eq("status", "published")
    .order("name", { ascending: true })
    .limit(100);

  return new Map((data ?? []).map((row) => [row.id, row]));
}

async function loadOwnedPortfolioWorks(
  client: SupabaseClient<Database>,
  userId: string,
  cultureMap: Map<string, { id: string; slug: string; name: string }>,
  onlyPublic = false,
): Promise<PortfolioWorkItemView[]> {
  let query = client
    .from("portfolio_items")
    .select(
      "id, user_id, culture_id, title, description, visibility, created_at, updated_at",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (onlyPublic) {
    query = query.eq("visibility", "public");
  }

  const { data, error } = await query;
  if (error || !data || data.length === 0) return [];

  const mediaPathMap = await readPortfolioMediaPathsByIds(
    data.map((row) => row.id),
  );
  const ownedPaths = Array.from(mediaPathMap.values()).filter(
    (p): p is string => Boolean(p && isOwnedPortfolioMediaPath(userId, p)),
  );
  const signedMap = await createSignedReadUrlMap(ownedPaths, onlyPublic);

  return data.map((row) => {
    const { summary, meta } = extractPortfolioDescription(row.description);
    const rawMediaPath = mediaPathMap.get(row.id) ?? null;
    const safePath =
      rawMediaPath && isOwnedPortfolioMediaPath(userId, rawMediaPath)
        ? rawMediaPath
        : null;
    const culture = cultureMap.get(row.culture_id);

    return {
      id: row.id,
      user_id: row.user_id,
      culture_id: row.culture_id,
      culture_slug: culture?.slug ?? "",
      culture_name: culture?.name ?? "Budaya Nusantara",
      title: row.title,
      description: summary,
      visibility: row.visibility === "public" ? "public" : "private",
      media_path: safePath,
      media_signed_url: safePath ? (signedMap.get(safePath) ?? null) : null,
      media_kind: detectMediaKind(safePath),
      category_label: meta.category_label,
      created_date: meta.created_date,
      learning_context: meta.learning_context,
      attribution: meta.attribution,
      verification_label: "Karya Mandiri",
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  });
}

async function loadAuthoritativeVerifiedSkills(
  client: SupabaseClient<Database>,
  applications: Awaited<ReturnType<typeof listApplicationsForUser>>,
  cultureMap: Map<string, { id: string; slug: string; name: string }>,
): Promise<VerifiedSkillView[]> {
  if (applications.length === 0) return [];

  const completedAppMap = new Map(
    applications
      .filter((app) => app.status === "completed")
      .map((app) => [app.id, app]),
  );
  const completedAppIds = Array.from(completedAppMap.keys());
  if (completedAppIds.length === 0) return [];

  const { data: evals } = await client
    .from("skill_evaluations")
    .select("id, application_id, mentor_id, result, created_at")
    .in("application_id", completedAppIds);

  const competentEvals = (evals ?? []).filter((e) => e.result === "competent");
  if (competentEvals.length === 0) return [];

  const evalMap = new Map(competentEvals.map((e) => [e.id, e]));
  const evalIds = competentEvals.map((e) => e.id);

  const { data: validations } = await client
    .from("skill_validations")
    .select("id, evaluation_id, skill_id, level, status, validated_at")
    .in("evaluation_id", evalIds);

  if (!validations || validations.length === 0) return [];

  const skillIds = Array.from(new Set(validations.map((v) => v.skill_id)));
  const { data: skillsRows } = await client
    .from("skills")
    .select("id, culture_id, name, description")
    .in("id", skillIds);

  const skillMap = new Map((skillsRows ?? []).map((s) => [s.id, s]));

  const assembled: VerifiedSkillView[] = [];
  for (const val of validations) {
    const evaluation = evalMap.get(val.evaluation_id);
    const skill = skillMap.get(val.skill_id);
    if (!evaluation || !skill) continue;

    const app = completedAppMap.get(evaluation.application_id);
    if (!app) continue;

    const culture = cultureMap.get(skill.culture_id);
    const status = val.status === "revoked" ? "revoked" : "valid";

    assembled.push({
      id: val.id,
      evaluation_id: val.evaluation_id,
      skill_id: val.skill_id,
      skill_name: skill.name,
      skill_description: skill.description,
      level: val.level,
      status,
      validated_at: val.validated_at,
      evaluation_result: "competent",
      program_id: app.program_id,
      program_slug: app.program?.slug ?? app.program_id,
      program_title: app.program?.title ?? "Program Regenerasi",
      culture_id: skill.culture_id,
      culture_slug: culture?.slug ?? "",
      culture_name: culture?.name ?? "Budaya Nusantara",
      mentor_name: app.program?.mentor?.display_name ?? "Mentor Budaya WARISAN",
      verification_statement:
        status === "valid"
          ? "Keterampilan tervalidasi melalui Program Regenerasi WARISAN"
          : "Status validasi keterampilan telah dicabut",
    });
  }

  return deduplicateVerifiedSkills(assembled);
}

function classifyWorkshopParticipations(
  bookings: Awaited<ReturnType<typeof listUserWorkshopBookings>>,
): {
  attended: PortfolioWorkshopAttendanceView[];
  other_reservations: PortfolioWorkshopAttendanceView[];
} {
  const attended: PortfolioWorkshopAttendanceView[] = [];
  const other: PortfolioWorkshopAttendanceView[] = [];

  for (const booking of bookings) {
    const isAttended =
      booking.status === "completed" || booking.ticket?.status === "used";
    if (isAttended) {
      attended.push({
        booking_id: booking.id,
        workshop_id: booking.workshop_id,
        workshop_slug: booking.workshop_slug,
        workshop_title: booking.workshop_title,
        workshop_region: booking.workshop_region,
        organizer_name: booking.organizer_name,
        starts_at: booking.starts_at,
        checked_in_at: booking.ticket?.checked_in_at ?? null,
        participation_status: "attended",
        verification_label: "Partisipasi Terverifikasi",
      });
      continue;
    }

    let status: PortfolioWorkshopAttendanceView["participation_status"] =
      "cancelled";
    let label = "Reservasi Dibatalkan / Kedaluwarsa";
    if (booking.status === "confirmed") {
      status = "upcoming";
      label = "Terkonfirmasi (Belum Check-in)";
    } else if (
      booking.status === "awaiting_payment" ||
      booking.status === "pending"
    ) {
      status = "awaiting_payment";
      label = "Menunggu Pembayaran";
    }

    other.push({
      booking_id: booking.id,
      workshop_id: booking.workshop_id,
      workshop_slug: booking.workshop_slug,
      workshop_title: booking.workshop_title,
      workshop_region: booking.workshop_region,
      organizer_name: booking.organizer_name,
      starts_at: booking.starts_at,
      checked_in_at: null,
      participation_status: status,
      verification_label: label,
    });
  }

  return { attended, other_reservations: other };
}

function mapLearningCourses(
  overview: Awaited<ReturnType<typeof readUserLearningOverview>> | null,
): PortfolioLearningCourseView[] {
  if (!overview) return [];
  return overview.courses
    .filter((c) => c.enrolled || c.completed_lessons > 0)
    .map((c) => {
      const base = {
        course_id: c.id,
        language_slug: c.language.slug,
        language_name: c.language.name,
        region: c.language.region,
        completed_lessons: c.completed_lessons,
        total_lessons: c.total_lessons,
        completed_units: c.completed_units,
        total_units: c.total_units,
        progress_percent: c.progress_percent,
      };
      return {
        ...base,
        achievement_label: buildLearningAchievementLabel(base),
      };
    });
}

function mapRegenerationHistory(
  applications: Awaited<ReturnType<typeof listApplicationsForUser>>,
): PortfolioRegenerationHistoryView[] {
  return applications.map((app) => ({
    application_id: app.id,
    program_id: app.program_id,
    program_slug: app.program?.slug ?? app.program_id,
    program_title: app.program?.title ?? "Program Regenerasi",
    region: app.program?.region ?? "Indonesia",
    mentor_name: app.program?.mentor?.display_name ?? "Mentor Budaya",
    status: app.status,
    approved_milestones: app.progress.approved_count,
    total_milestones: app.progress.total_count,
    progress_percent: app.progress.progress_percent,
  }));
}

function resolveShowPortfolioFlag(privacySettings: unknown): boolean {
  if (typeof privacySettings !== "object" || privacySettings === null) {
    return true;
  }
  const rec = privacySettings as Record<string, unknown>;
  if ("show_portfolio" in rec && rec.show_portfolio === false) {
    return false;
  }
  return true;
}

async function assemblePortfolioForUser(
  client: SupabaseClient<Database>,
  userId: string,
  profileRow: {
    id: string;
    full_name: string;
    bio: string | null;
    portfolio_visibility: string;
    privacy_settings: Json;
  },
  onlyPublicWorks = false,
): Promise<PersonalPortfolioView> {
  const [cultureMap, applications, learningOverview, workshopBookings] =
    await Promise.all([
      loadCultureLookup(client),
      listApplicationsForUser(client, userId).catch(() => []),
      readUserLearningOverview(client, userId).catch(() => null),
      listUserWorkshopBookings(client, userId).catch(() => []),
    ]);

  const [culturalWorks, verifiedSkills] = await Promise.all([
    loadOwnedPortfolioWorks(client, userId, cultureMap, onlyPublicWorks),
    loadAuthoritativeVerifiedSkills(client, applications, cultureMap),
  ]);

  const learningCourses = mapLearningCourses(learningOverview);
  const workshopPartition = classifyWorkshopParticipations(workshopBookings);
  const regenerationHistory = mapRegenerationHistory(applications);

  const totalXp = learningOverview?.gamification.total_xp ?? 0;
  const currentStreak =
    learningOverview?.gamification.streak.current_streak ?? 0;
  const longestStreak =
    learningOverview?.gamification.streak.longest_streak ?? 0;
  const achievements = (learningOverview?.gamification.achievements ?? []).map(
    (a) => ({
      id: a.id,
      title: a.title,
      description: a.description,
      earned: a.unlocked,
    }),
  );

  const stats = computePortfolioStats({
    verifiedSkills,
    culturalWorks,
    regenerationHistory,
    learningCourses,
    totalXp,
    currentStreak,
    attendedWorkshopsCount: workshopPartition.attended.length,
  });

  const visibility: PortfolioVisibility =
    profileRow.portfolio_visibility === "public" ? "public" : "private";
  const showPortfolio = resolveShowPortfolioFlag(profileRow.privacy_settings);

  return {
    owner: {
      id: profileRow.id,
      full_name: profileRow.full_name || "Pelestari WARISAN",
      bio: profileRow.bio,
      portfolio_visibility: visibility,
      show_portfolio: visibility === "public" && showPortfolio,
      public_url: `/portofolio/${profileRow.id}`,
    },
    stats,
    verified_skills: verifiedSkills,
    cultural_works: culturalWorks,
    learning: {
      total_xp: totalXp,
      current_streak: currentStreak,
      longest_streak: longestStreak,
      achievements,
      courses: learningCourses,
      disclaimer: PORTFOLIO_DISCLAIMERS.learning,
    },
    workshop_participation: {
      attended: workshopPartition.attended,
      other_reservations: workshopPartition.other_reservations,
      disclaimer: PORTFOLIO_DISCLAIMERS.workshop,
    },
    regeneration_history: regenerationHistory,
    available_cultures: Array.from(cultureMap.values()),
  };
}

export async function readPersonalPortfolio(
  userClient: SupabaseClient<Database>,
  userId: string,
): Promise<PortfolioServiceResult<PersonalPortfolioView>> {
  const { data: profile, error } = await userClient
    .from("profiles")
    .select("id, full_name, bio, portfolio_visibility, privacy_settings")
    .eq("id", userId)
    .maybeSingle();

  if (error || !profile) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "Profil pemilik portofolio tidak ditemukan.",
      status: 404,
    };
  }

  const assembled = await assemblePortfolioForUser(
    userClient,
    userId,
    profile,
    false,
  );
  return { ok: true, data: assembled };
}

export async function readPublicPortfolioByUserId(
  targetUserId: string,
): Promise<PublicPortfolioView | null> {
  const admin = createPrivilegedSupabaseClient();
  const { data: profile } = await admin
    .from("profiles")
    .select(
      "id, full_name, bio, portfolio_visibility, privacy_settings, account_status, role",
    )
    .eq("id", targetUserId)
    .maybeSingle();

  if (
    profile?.account_status !== "active" ||
    profile.role !== "user" ||
    profile.portfolio_visibility !== "public" ||
    !resolveShowPortfolioFlag(profile.privacy_settings)
  ) {
    return null;
  }

  const personal = await assemblePortfolioForUser(
    admin,
    targetUserId,
    profile,
    true,
  );
  return projectPublicPortfolio(personal);
}

export async function readUserPortfolioPreview(
  userClient: SupabaseClient<Database>,
  userId: string,
) {
  const res = await readPersonalPortfolio(userClient, userId);
  if (!res.ok) return null;
  return {
    visibility: res.data.owner.portfolio_visibility,
    public_url: res.data.owner.public_url,
    stats: res.data.stats,
    latest_skill:
      res.data.verified_skills.find((s) => s.status === "valid") ?? null,
    latest_work: res.data.cultural_works[0] ?? null,
  };
}

async function isPublishedCulture(
  client: SupabaseClient<Database>,
  cultureId: string,
): Promise<{ id: string; slug: string; name: string } | null> {
  const { data } = await client
    .from("cultures")
    .select("id, slug, name")
    .eq("id", cultureId)
    .eq("status", "published")
    .maybeSingle();
  return data ?? null;
}

async function removeUnreferencedPortfolioMedia(
  userId: string,
  mediaPath: string | null | undefined,
): Promise<void> {
  if (!mediaPath || !isOwnedPortfolioMediaPath(userId, mediaPath)) return;

  const admin = createPrivilegedSupabaseClient();
  const [otherPortfolioRefs, regenerationEvidenceRefs] = await Promise.all([
    admin
      .from("portfolio_items")
      .select("id")
      .eq("media_path", mediaPath)
      .limit(1),
    admin
      .from("milestone_progress")
      .select("id")
      .like("evidence_path", `%${mediaPath}%`)
      .limit(1),
  ]);

  const stillReferencedByPortfolio = (otherPortfolioRefs.data?.length ?? 0) > 0;
  const stillReferencedByRegeneration =
    (regenerationEvidenceRefs.data?.length ?? 0) > 0;

  if (stillReferencedByPortfolio || stillReferencedByRegeneration) {
    return;
  }

  await admin.storage
    .from("portfolio-media")
    .remove([mediaPath])
    .catch(() => {});
}

export async function createPortfolioItemForUser(
  userClient: SupabaseClient<Database>,
  userId: string,
  input: CreatePortfolioItemInput,
): Promise<PortfolioServiceResult<PortfolioWorkItemView>> {
  const culture = await isPublishedCulture(userClient, input.culture_id);
  if (!culture) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Budaya terkait tidak ditemukan atau belum dipublikasikan.",
      status: 400,
    };
  }

  if (
    input.media_path &&
    !isOwnedPortfolioMediaPath(userId, input.media_path)
  ) {
    return {
      ok: false,
      code: "INVALID_MEDIA_PATH",
      message: "Jalur media karya tidak valid atau bukan milik akun Anda.",
      status: 403,
    };
  }

  const encodedDescription = encodePortfolioDescription(input.description, {
    category_label: input.category_label?.trim() || null,
    created_date: input.created_date ?? null,
    learning_context: input.learning_context?.trim() || null,
    attribution: input.attribution?.trim() || null,
  });

  const { data: created, error } = await userClient
    .from("portfolio_items")
    .insert({
      user_id: userId,
      culture_id: input.culture_id,
      title: input.title,
      description: encodedDescription,
      media_path: input.media_path ?? null,
      visibility: input.visibility,
    })
    .select(
      "id, user_id, culture_id, title, description, visibility, created_at, updated_at",
    )
    .single();

  if (error || !created) {
    return {
      ok: false,
      code: "SERVICE_UNAVAILABLE",
      message: "Karya budaya tidak dapat disimpan saat ini.",
      status: 503,
    };
  }

  const signedMap = input.media_path
    ? await createSignedReadUrlMap([input.media_path])
    : new Map<string, string>();
  const { summary, meta } = extractPortfolioDescription(created.description);

  return {
    ok: true,
    data: {
      id: created.id,
      user_id: created.user_id,
      culture_id: created.culture_id,
      culture_slug: culture.slug,
      culture_name: culture.name,
      title: created.title,
      description: summary,
      visibility: created.visibility === "public" ? "public" : "private",
      media_path: input.media_path ?? null,
      media_signed_url: input.media_path
        ? (signedMap.get(input.media_path) ?? null)
        : null,
      media_kind: detectMediaKind(input.media_path),
      category_label: meta.category_label,
      created_date: meta.created_date,
      learning_context: meta.learning_context,
      attribution: meta.attribution,
      verification_label: "Karya Mandiri",
      created_at: created.created_at,
      updated_at: created.updated_at,
    },
  };
}

export async function readOwnedPortfolioItemById(
  userClient: SupabaseClient<Database>,
  userId: string,
  itemId: string,
): Promise<PortfolioWorkItemView | null> {
  const { data: row } = await userClient
    .from("portfolio_items")
    .select(
      "id, user_id, culture_id, title, description, visibility, created_at, updated_at",
    )
    .eq("id", itemId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!row) return null;

  const [cultureMap, mediaMap] = await Promise.all([
    loadCultureLookup(userClient),
    readPortfolioMediaPathsByIds([row.id]),
  ]);
  const rawPath = mediaMap.get(row.id) ?? null;
  const safePath =
    rawPath && isOwnedPortfolioMediaPath(userId, rawPath) ? rawPath : null;
  const signedMap = safePath
    ? await createSignedReadUrlMap([safePath])
    : new Map<string, string>();
  const { summary, meta } = extractPortfolioDescription(row.description);
  const culture = cultureMap.get(row.culture_id);

  return {
    id: row.id,
    user_id: row.user_id,
    culture_id: row.culture_id,
    culture_slug: culture?.slug ?? "",
    culture_name: culture?.name ?? "Budaya Nusantara",
    title: row.title,
    description: summary,
    visibility: row.visibility === "public" ? "public" : "private",
    media_path: safePath,
    media_signed_url: safePath ? (signedMap.get(safePath) ?? null) : null,
    media_kind: detectMediaKind(safePath),
    category_label: meta.category_label,
    created_date: meta.created_date,
    learning_context: meta.learning_context,
    attribution: meta.attribution,
    verification_label: "Karya Mandiri",
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function resolveUpdatedMediaPath(
  userId: string,
  existingMediaPath: string | null,
  input: UpdatePortfolioItemInput,
): PortfolioServiceResult<string | null> {
  if (input.remove_media) return { ok: true, data: null };
  if (input.media_path === undefined) {
    return { ok: true, data: existingMediaPath };
  }
  if (
    input.media_path &&
    !isOwnedPortfolioMediaPath(userId, input.media_path)
  ) {
    return {
      ok: false,
      code: "INVALID_MEDIA_PATH",
      message: "Jalur media karya tidak valid atau bukan milik akun Anda.",
      status: 403,
    };
  }
  return { ok: true, data: input.media_path };
}

function mergeUpdatedWorkMeta(
  existing: PortfolioWorkItemView,
  input: UpdatePortfolioItemInput,
) {
  return {
    category_label:
      input.category_label === undefined
        ? existing.category_label
        : input.category_label?.trim() || null,
    created_date:
      input.created_date === undefined
        ? existing.created_date
        : input.created_date,
    learning_context:
      input.learning_context === undefined
        ? existing.learning_context
        : input.learning_context?.trim() || null,
    attribution:
      input.attribution === undefined
        ? existing.attribution
        : input.attribution?.trim() || null,
  };
}

export async function updatePortfolioItemForUser(
  userClient: SupabaseClient<Database>,
  userId: string,
  itemId: string,
  input: UpdatePortfolioItemInput,
): Promise<PortfolioServiceResult<PortfolioWorkItemView>> {
  const existing = await readOwnedPortfolioItemById(userClient, userId, itemId);
  if (!existing) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "Karya budaya tidak ditemukan atau bukan milik akun Anda.",
      status: 404,
    };
  }

  let targetCultureId = existing.culture_id;
  if (input.culture_id && input.culture_id !== existing.culture_id) {
    const culture = await isPublishedCulture(userClient, input.culture_id);
    if (!culture) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Budaya terkait tidak ditemukan atau belum dipublikasikan.",
        status: 400,
      };
    }
    targetCultureId = culture.id;
  }

  const mediaRes = resolveUpdatedMediaPath(userId, existing.media_path, input);
  if (!mediaRes.ok) return mediaRes;
  const nextMediaPath = mediaRes.data;

  const nextSummary = input.description ?? existing.description;
  const nextMeta = mergeUpdatedWorkMeta(existing, input);

  const { error } = await userClient
    .from("portfolio_items")
    .update({
      culture_id: targetCultureId,
      title: input.title ?? existing.title,
      description: encodePortfolioDescription(nextSummary, nextMeta),
      media_path: nextMediaPath,
      visibility: input.visibility ?? existing.visibility,
    })
    .eq("id", itemId)
    .eq("user_id", userId);

  if (error) {
    return {
      ok: false,
      code: "SERVICE_UNAVAILABLE",
      message: "Perubahan karya budaya gagal disimpan.",
      status: 503,
    };
  }

  if (existing.media_path && existing.media_path !== nextMediaPath) {
    await removeUnreferencedPortfolioMedia(userId, existing.media_path);
  }

  const updated = await readOwnedPortfolioItemById(userClient, userId, itemId);
  if (!updated) {
    return {
      ok: false,
      code: "SERVICE_UNAVAILABLE",
      message: "Gagal memuat ulang karya budaya yang diperbarui.",
      status: 503,
    };
  }

  return { ok: true, data: updated };
}

export async function deletePortfolioItemForUser(
  userClient: SupabaseClient<Database>,
  userId: string,
  itemId: string,
): Promise<PortfolioServiceResult<{ id: string; deleted: true }>> {
  const existing = await readOwnedPortfolioItemById(userClient, userId, itemId);
  if (!existing) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "Karya budaya tidak ditemukan atau bukan milik akun Anda.",
      status: 404,
    };
  }

  const { error } = await userClient
    .from("portfolio_items")
    .delete()
    .eq("id", itemId)
    .eq("user_id", userId);

  if (error) {
    return {
      ok: false,
      code: "SERVICE_UNAVAILABLE",
      message: "Karya budaya gagal dihapus.",
      status: 503,
    };
  }

  if (existing.media_path) {
    await removeUnreferencedPortfolioMedia(userId, existing.media_path);
  }

  return { ok: true, data: { id: itemId, deleted: true } };
}

export async function createPortfolioUploadUrlForUser(
  userId: string,
  input: PortfolioUploadUrlInput,
): Promise<
  PortfolioServiceResult<{
    bucket: "portfolio-media";
    storage_path: string;
    upload_url: string;
    token: string;
    expires_in_seconds: number;
  }>
> {
  if (!isValidExtensionForMime(input.filename, input.content_type)) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message:
        "Ekstensi berkas tidak cocok dengan tipe MIME yang diizinkan (JPG, PNG, WebP, atau PDF).",
      status: 400,
    };
  }

  const objectPath = buildSafePortfolioObjectPath(userId, input.content_type);
  const admin = createPrivilegedSupabaseClient();
  const { data: signed, error } = await admin.storage
    .from("portfolio-media")
    .createSignedUploadUrl(objectPath);

  if (error || !signed) {
    return {
      ok: false,
      code: "SERVICE_UNAVAILABLE",
      message: "Gagal menyiapkan tautan unggah media portofolio.",
      status: 503,
    };
  }

  return {
    ok: true,
    data: {
      bucket: "portfolio-media",
      storage_path: objectPath,
      upload_url: signed.signedUrl,
      token: signed.token,
      expires_in_seconds: SIGNED_URL_TTL_SECONDS,
    },
  };
}

export async function updatePortfolioVisibilityForUser(
  userClient: SupabaseClient<Database>,
  userId: string,
  input: UpdatePortfolioVisibilityInput,
): Promise<
  PortfolioServiceResult<{
    portfolio_visibility: PortfolioVisibility;
    show_portfolio: boolean;
    bio: string | null;
    public_url: string;
  }>
> {
  const { data: current } = await userClient
    .from("profiles")
    .select("bio, privacy_settings")
    .eq("id", userId)
    .maybeSingle();

  const existingPrivacy =
    typeof current?.privacy_settings === "object" &&
    current.privacy_settings !== null &&
    !Array.isArray(current.privacy_settings)
      ? (current.privacy_settings as Record<string, Json>)
      : {};

  const showPortfolio = input.portfolio_visibility === "public";
  const nextPrivacy: Json = {
    ...existingPrivacy,
    show_portfolio: showPortfolio,
  };
  const nextBio =
    input.bio !== undefined
      ? input.bio?.trim() || null
      : (current?.bio ?? null);

  const { error } = await userClient
    .from("profiles")
    .update({
      portfolio_visibility: input.portfolio_visibility,
      privacy_settings: nextPrivacy,
      bio: nextBio,
    })
    .eq("id", userId);

  if (error) {
    return {
      ok: false,
      code: "SERVICE_UNAVAILABLE",
      message: "Pengaturan visibilitas portofolio gagal diperbarui.",
      status: 503,
    };
  }

  return {
    ok: true,
    data: {
      portfolio_visibility: input.portfolio_visibility,
      show_portfolio: showPortfolio,
      bio: nextBio,
      public_url: `/portofolio/${userId}`,
    },
  };
}
