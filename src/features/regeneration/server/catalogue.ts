import "server-only";
import {
  catalogueName,
  catalogueRequirements,
  catalogueSummary,
} from "@/features/discovery/catalogue-copy";
import { privateUrlLifetime } from "@/features/auth/server/session";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { parseSupabasePublicEnv } from "@/config/public-env";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { createSystemNotification } from "@/features/notifications/server/service";
import type { Database } from "@/types/database.generated";
import {
  buildSafeEvidenceObjectPath,
  canCompleteProgram,
  canTransitionApplication,
  computeCapacityState,
  computeMilestoneProgression,
  extractMentorMeta,
  extractMilestoneMeta,
  extractProgramMeta,
  formatApplicationMotivation,
  isOwnedEvidencePath,
  parseEvidencePayload,
  serializeEvidencePayload,
  type MilestoneAccessState,
} from "../engine";
import {
  uuidSchema,
  type ApplicationStatus,
  type EvidenceUploadUrlInput,
  type MilestoneStatus,
  type PartnerDecisionInput,
  type ProgramListQuery,
  type PublicProgramSummary,
  type ReviewMilestoneInput,
  type StoredEvidencePayload,
  type SubmitApplicationInput,
  type SubmitEvaluationInput,
  type SubmitMilestoneEvidenceInput,
} from "../schemas";

function publicRegenerationClient() {
  const { url, key } = parseSupabasePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  return createClient<Database>(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

type HydratedProgram = PublicProgramSummary & {
  objectives: string[];
  requirements: string[];
  expected_outcome: string | null;
  safety_note: string | null;
  sources: Array<{
    title: string;
    publisher: string;
    url: string;
    accessed_at?: string;
  }>;
  mentor_bio: string;
  milestones: Array<{
    id: string;
    sort_order: number;
    title: string;
    week_label: string | null;
    objective: string | null;
    required_activity: string | null;
    expected_outcome: string | null;
    required_submission: string | null;
  }>;
  skills: Array<{
    id: string;
    name: string;
    description: string | null;
  }>;
};

async function loadAllPublishedRegenerationPrograms(): Promise<
  HydratedProgram[]
> {
  const pubClient = publicRegenerationClient();
  const { data: rows, error } = await pubClient
    .from("programs")
    .select(
      "id,culture_id,partner_id,type,title,description,capacity,status,culture:cultures!inner(id,slug,name,status,category:culture_categories(name),assessments:regeneration_needs(priority_level,status)),partner:partners!inner(id,name,type,description,status),sessions:program_sessions(id,starts_at,ends_at,capacity,price)",
    )
    .eq("type", "regeneration")
    .eq("status", "published")
    .order("title", { ascending: true })
    .limit(50);
  if (error) throw error;
  if (!rows.length) return [];

  const programIds = rows.map((row) => row.id);
  const cultureIds = [...new Set(rows.map((row) => row.culture_id))];

  // Narrow server-side aggregate queries for public syllabus outline, public location labels,
  // and authoritative seat counts (zero private applicant or contact data exposed).
  const admin = createPrivilegedSupabaseClient();
  const [milestonesRes, appsCountRes, sessionsGeoRes, skillsRes] =
    await Promise.all([
      admin
        .from("program_milestones")
        .select("id,program_id,title,description,sort_order")
        .in("program_id", programIds)
        .order("sort_order", { ascending: true })
        .limit(500),
      admin
        .from("program_applications")
        .select("program_id,status")
        .in("program_id", programIds)
        .in("status", ["accepted", "in_progress", "completed"])
        .limit(1000),
      admin
        .from("program_sessions")
        .select(
          "id,program_id,starts_at,ends_at,location_name,province,city,location_visibility",
        )
        .in("program_id", programIds)
        .order("starts_at", { ascending: true })
        .limit(100),
      pubClient
        .from("skills")
        .select("id,culture_id,name,description")
        .in("culture_id", cultureIds)
        .limit(100),
    ]);

  if (milestonesRes.error) throw milestonesRes.error;
  if (appsCountRes.error) throw appsCountRes.error;
  if (sessionsGeoRes.error) throw sessionsGeoRes.error;
  if (skillsRes.error) throw skillsRes.error;

  const milestonesByProgram = new Map<string, HydratedProgram["milestones"]>();
  for (const m of milestonesRes.data) {
    const list = milestonesByProgram.get(m.program_id) ?? [];
    const parsed = extractMilestoneMeta(m.description);
    list.push({
      id: m.id,
      sort_order: m.sort_order,
      title: m.title,
      week_label: parsed.meta.week_label,
      objective: parsed.meta.objective,
      required_activity: parsed.meta.required_activity,
      expected_outcome: parsed.meta.expected_outcome,
      required_submission: parsed.meta.required_submission,
    });
    milestonesByProgram.set(m.program_id, list);
  }

  const occupiedByProgram = new Map<string, number>();
  for (const app of appsCountRes.data) {
    occupiedByProgram.set(
      app.program_id,
      (occupiedByProgram.get(app.program_id) ?? 0) + 1,
    );
  }

  const sessionByProgram = new Map<
    string,
    {
      starts_at: string;
      ends_at: string;
      location_label: string | null;
    }
  >();
  for (const s of sessionsGeoRes.data) {
    if (sessionByProgram.has(s.program_id)) continue;
    const locationLabel =
      s.location_visibility === "public"
        ? (s.location_name ??
          ([s.city, s.province].filter(Boolean).join(", ") || null))
        : null;
    sessionByProgram.set(s.program_id, {
      starts_at: s.starts_at,
      ends_at: s.ends_at,
      location_label: locationLabel,
    });
  }

  const skillsByCulture = new Map<
    string,
    Array<{ id: string; name: string; description: string | null }>
  >();
  for (const s of skillsRes.data) {
    const list = skillsByCulture.get(s.culture_id) ?? [];
    list.push({ id: s.id, name: s.name, description: s.description });
    skillsByCulture.set(s.culture_id, list);
  }

  return rows.map((row) => {
    const { summary, meta } = extractProgramMeta(
      row.id,
      row.title,
      row.description,
    );
    const { bio: mentorBio, meta: mentorMeta } = extractMentorMeta(
      row.partner.name,
      row.partner.description,
    );
    const milestones = milestonesByProgram.get(row.id) ?? [];
    const occupied = occupiedByProgram.get(row.id) ?? 0;
    const cap = computeCapacityState({
      capacity: row.capacity,
      occupiedSeats: occupied,
      enrollmentOpensAt: meta.enrollment_opens_at,
      enrollmentClosesAt: meta.enrollment_closes_at,
    });
    const session = sessionByProgram.get(row.id);
    const publishedAssessment = row.culture.assessments.find(
      (a) => a.status === "published",
    );

    return {
      id: row.id,
      slug: meta.slug,
      title: row.title,
      summary: catalogueSummary(summary),
      category: meta.category,
      region: meta.region,
      format: meta.format,
      duration_weeks: meta.duration_weeks,
      demo_label: meta.demo_label,
      ...(meta.photo ? { photo: meta.photo, photo_alt: meta.photo_alt } : {}),
      capacity: row.capacity,
      occupied_seats: cap.occupied_seats,
      remaining_seats: cap.remaining_seats,
      enrollment_state: cap.enrollment_state,
      enrollment_opens_at: meta.enrollment_opens_at,
      enrollment_closes_at: meta.enrollment_closes_at,
      starts_at: session?.starts_at ?? row.sessions[0]?.starts_at ?? null,
      ends_at: session?.ends_at ?? row.sessions[0]?.ends_at ?? null,
      location_label: session?.location_label ?? null,
      milestone_count: milestones.length,
      culture: {
        id: row.culture.id,
        slug: row.culture.slug,
        name: row.culture.name,
        category_name: row.culture.category?.name ?? null,
        priority_level: publishedAssessment?.priority_level ?? "unassessed",
      },
      mentor: {
        partner_id: row.partner.id,
        display_name: catalogueName(
          mentorMeta.display_name ?? row.partner.name,
        ),
        partner_name: catalogueName(row.partner.name),
        expertise: mentorMeta.expertise ?? meta.category,
        region: mentorMeta.region ?? meta.region,
        is_demo: mentorMeta.is_demo,
        verified: row.partner.status === "verified",
      },
      objectives: meta.objectives,
      requirements: catalogueRequirements(meta.requirements),
      expected_outcome: meta.expected_outcome,
      safety_note: meta.safety_note,
      sources: meta.sources,
      mentor_bio:
        mentorMeta.is_demo && /^Profil mentor demonstrasi/i.test(mentorBio)
          ? ""
          : mentorBio,
      milestones,
      skills: skillsByCulture.get(row.culture_id) ?? [],
    };
  });
}

function toProgramSummary(program: HydratedProgram): PublicProgramSummary {
  return {
    id: program.id,
    slug: program.slug,
    title: program.title,
    summary: program.summary,
    category: program.category,
    region: program.region,
    format: program.format,
    duration_weeks: program.duration_weeks,
    demo_label: program.demo_label,
    ...(program.photo
      ? { photo: program.photo, photo_alt: program.photo_alt }
      : {}),
    capacity: program.capacity,
    occupied_seats: program.occupied_seats,
    remaining_seats: program.remaining_seats,
    enrollment_state: program.enrollment_state,
    enrollment_opens_at: program.enrollment_opens_at,
    enrollment_closes_at: program.enrollment_closes_at,
    starts_at: program.starts_at,
    ends_at: program.ends_at,
    location_label: program.location_label,
    milestone_count: program.milestone_count,
    culture: program.culture,
    mentor: program.mentor,
  };
}

export async function listPublishedRegenerationPrograms(
  query: Partial<ProgramListQuery> = {},
) {
  const all = await loadAllPublishedRegenerationPrograms();
  const categories = [...new Set(all.map((p) => p.category))].sort((a, b) =>
    a.localeCompare(b, "id"),
  );
  const regions = [...new Set(all.map((p) => p.region))].sort((a, b) =>
    a.localeCompare(b, "id"),
  );

  const term = query.search?.trim().toLocaleLowerCase("id");
  const filtered = all.filter((program) => {
    if (query.category && program.category !== query.category) return false;
    if (query.region && program.region !== query.region) return false;
    if (query.format && program.format !== query.format) return false;
    if (query.availability && query.availability !== "all") {
      if (program.enrollment_state !== query.availability) return false;
    }
    if (term) {
      const hay = [
        program.title,
        program.summary,
        program.category,
        program.region,
        program.culture.name,
        program.mentor.display_name,
      ]
        .join(" ")
        .toLocaleLowerCase("id");
      if (!hay.includes(term)) return false;
    }
    return true;
  });

  const sort = query.sort ?? "title";
  filtered.sort((a, b) => {
    if (sort === "duration_asc") return a.duration_weeks - b.duration_weeks;
    if (sort === "duration_desc") return b.duration_weeks - a.duration_weeks;
    if (sort === "spots_desc") {
      return (b.remaining_seats ?? 0) - (a.remaining_seats ?? 0);
    }
    return a.title.localeCompare(b.title, "id");
  });

  const page = query.page ?? 1;
  const pageSize = query.page_size ?? 8;
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize).map(toProgramSummary);

  return {
    items,
    total,
    page: safePage,
    page_size: pageSize,
    total_pages: totalPages,
    facets: { categories, regions },
  };
}

export async function readPublishedRegenerationProgram(
  idOrSlug: string,
  userClient?: SupabaseClient<Database>,
  userId?: string,
) {
  const all = await loadAllPublishedRegenerationPrograms();
  const isUuid = uuidSchema.safeParse(idOrSlug).success;
  const program =
    all.find((item) =>
      isUuid ? item.id === idOrSlug : item.slug === idOrSlug,
    ) ?? null;
  if (!program) return null;

  let userApplication: {
    id: string;
    status: ApplicationStatus;
    created_at: string;
    updated_at: string;
  } | null = null;

  if (userClient && userId) {
    const { data, error } = await userClient
      .from("program_applications")
      .select("id,status,created_at,updated_at")
      .eq("program_id", program.id)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1);
    if (error) throw error;
    if (data[0]) {
      userApplication = {
        id: data[0].id,
        status: data[0].status as ApplicationStatus,
        created_at: data[0].created_at,
        updated_at: data[0].updated_at,
      };
    }
  }

  return {
    ...program,
    user_application: userApplication,
  };
}

export const listPublishedProgramsForCulture = cache(
  async (cultureSlugOrId: string): Promise<PublicProgramSummary[]> => {
    try {
      const all = await loadAllPublishedRegenerationPrograms();
      const isUuid = uuidSchema.safeParse(cultureSlugOrId).success;
      return all
        .filter((p) =>
          isUuid
            ? p.culture.id === cultureSlugOrId
            : p.culture.slug === cultureSlugOrId,
        )
        .map(toProgramSummary);
    } catch {
      return [];
    }
  },
);

const readCachedPublicLandingRegenerationPrograms = unstable_cache(
  async () => {
    const all = await loadAllPublishedRegenerationPrograms();
    return { items: all.slice(0, 2).map(toProgramSummary), unavailable: false };
  },
  [
    "public-landing-regeneration-v1",
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "supabase-unconfigured",
  ],
  { revalidate: 300, tags: ["public-regeneration"] },
);

export const readPublicLandingRegenerationPrograms = cache(async () => {
  try {
    return await readCachedPublicLandingRegenerationPrograms();
  } catch {
    return { items: [] as PublicProgramSummary[], unavailable: true };
  }
});

export async function listPublicMentors() {
  const all = await loadAllPublishedRegenerationPrograms();
  const byPartner = new Map<
    string,
    {
      partner_id: string;
      display_name: string;
      partner_name: string;
      expertise: string;
      region: string;
      bio: string;
      is_demo: boolean;
      verified: boolean;
      programs: PublicProgramSummary[];
    }
  >();

  for (const program of all) {
    const existing = byPartner.get(program.mentor.partner_id) ?? {
      partner_id: program.mentor.partner_id,
      display_name: program.mentor.display_name,
      partner_name: program.mentor.partner_name,
      expertise: program.mentor.expertise,
      region: program.mentor.region,
      bio: program.mentor_bio,
      is_demo: program.mentor.is_demo,
      verified: program.mentor.verified,
      programs: [],
    };
    existing.programs.push(toProgramSummary(program));
    byPartner.set(program.mentor.partner_id, existing);
  }

  return [...byPartner.values()].sort((a, b) =>
    a.display_name.localeCompare(b.display_name, "id"),
  );
}

export async function readPublicMentor(partnerId: string) {
  if (!uuidSchema.safeParse(partnerId).success) return null;
  const mentors = await listPublicMentors();
  return mentors.find((m) => m.partner_id === partnerId) ?? null;
}

export async function listApplicationsForUser(
  userClient: SupabaseClient<Database>,
  userId: string,
) {
  const [appsRes, allPrograms] = await Promise.all([
    userClient
      .from("program_applications")
      .select("id,program_id,motivation,status,created_at,updated_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50),
    loadAllPublishedRegenerationPrograms(),
  ]);
  if (appsRes.error) throw appsRes.error;

  const programMap = new Map(allPrograms.map((p) => [p.id, p]));
  const appIds = appsRes.data.map((a) => a.id);

  const progressByApp = new Map<
    string,
    Map<string, { status: MilestoneStatus; reviewed_at: string | null }>
  >();

  if (appIds.length > 0) {
    const { data: progRows, error: progErr } = await userClient
      .from("milestone_progress")
      .select("id,milestone_id,application_id,status,reviewed_at")
      .in("application_id", appIds)
      .limit(500);
    if (progErr) throw progErr;
    for (const row of progRows) {
      const map = progressByApp.get(row.application_id) ?? new Map();
      map.set(row.milestone_id, {
        status: row.status as MilestoneStatus,
        reviewed_at: row.reviewed_at,
      });
      progressByApp.set(row.application_id, map);
    }
  }

  return appsRes.data.map((app) => {
    const program = programMap.get(app.program_id);
    const progression = computeMilestoneProgression(
      program?.milestones ?? [],
      progressByApp.get(app.id) ?? new Map(),
    );
    const nextMilestone =
      program?.milestones.find((m) => m.id === progression.next_milestone_id) ??
      null;

    return {
      id: app.id,
      program_id: app.program_id,
      status: app.status as ApplicationStatus,
      motivation: app.motivation,
      created_at: app.created_at,
      updated_at: app.updated_at,
      program: program ? toProgramSummary(program) : null,
      progress: {
        approved_count: progression.approved_count,
        submitted_count: progression.submitted_count,
        total_count: progression.total_count,
        progress_percent: progression.progress_percent,
        all_approved: progression.all_approved,
        next_milestone_id: progression.next_milestone_id,
        next_milestone_title: nextMilestone?.title ?? null,
      },
    };
  });
}

export async function readUserRegenerationSummary(
  userClient: SupabaseClient<Database>,
  userId: string,
) {
  const [applications, catalog] = await Promise.all([
    listApplicationsForUser(userClient, userId),
    listPublishedRegenerationPrograms({ page: 1, page_size: 12 }),
  ]);

  const activeParticipant =
    applications.find((a) => ["in_progress", "accepted"].includes(a.status)) ??
    null;
  const pendingApplication =
    applications.find((a) =>
      ["submitted", "under_review"].includes(a.status),
    ) ?? null;
  const completedApplication =
    applications.find((a) => a.status === "completed") ?? null;

  return {
    active_participant: activeParticipant,
    pending_application: pendingApplication,
    completed_application: completedApplication,
    applications,
    featured_programs: catalog.items,
    total_programs: catalog.total,
  };
}

async function signEvidenceUrl(storagePath: string | null) {
  if (!storagePath) return null;
  const ttl = await privateUrlLifetime(300);
  if (!ttl) return null;
  try {
    const admin = createPrivilegedSupabaseClient();
    const { data, error } = await admin.storage
      .from("portfolio-media")
      .createSignedUrl(storagePath, ttl);
    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  } catch {
    return null;
  }
}

export async function readApplicationDetailForActor(
  requestClient: SupabaseClient<Database>,
  actor: { id: string; role: string },
  applicationId: string,
) {
  if (!uuidSchema.safeParse(applicationId).success) return null;

  // Step 1: Verify access strictly through RLS-enforced requestClient (`can_read_application`).
  const { data: app, error: appErr } = await requestClient
    .from("program_applications")
    .select("id,program_id,user_id,motivation,status,created_at,updated_at")
    .eq("id", applicationId)
    .maybeSingle();
  if (appErr) throw appErr;
  if (!app) return null;

  const allPrograms = await loadAllPublishedRegenerationPrograms();
  const program = allPrograms.find((p) => p.id === app.program_id) ?? null;
  if (!program) return null;

  const isApplicant = app.user_id === actor.id;
  const isPartnerReviewer = !isApplicant && actor.role === "partner";

  // Step 2: Authorized to read this application -> fetch milestones progress (including evidence_path via narrow server client),
  // evaluations, skill validations, and applicant display name.
  const admin = createPrivilegedSupabaseClient();
  const [progressRes, evalRes, applicantRes] = await Promise.all([
    admin
      .from("milestone_progress")
      .select(
        "id,milestone_id,application_id,evidence_path,status,reviewed_at,created_at,updated_at",
      )
      .eq("application_id", app.id),
    requestClient
      .from("skill_evaluations")
      .select("id,application_id,mentor_id,score,feedback,result,created_at")
      .eq("application_id", app.id)
      .order("created_at", { ascending: false }),
    admin
      .from("profiles")
      .select("id,full_name")
      .eq("id", app.user_id)
      .maybeSingle(),
  ]);

  if (progressRes.error) throw progressRes.error;
  if (evalRes.error) throw evalRes.error;

  const evalIds = evalRes.data.map((e) => e.id);
  const validationsByEval = new Map<
    string,
    Array<{
      id: string;
      skill_id: string;
      skill_name: string;
      level: string;
      status: string;
      validated_at: string;
    }>
  >();

  if (evalIds.length > 0) {
    const { data: valRows, error: valErr } = await requestClient
      .from("skill_validations")
      .select("id,evaluation_id,skill_id,level,status,validated_at")
      .in("evaluation_id", evalIds);
    if (valErr) throw valErr;
    const skillNameMap = new Map(program.skills.map((s) => [s.id, s.name]));
    for (const v of valRows) {
      const list = validationsByEval.get(v.evaluation_id) ?? [];
      list.push({
        id: v.id,
        skill_id: v.skill_id,
        skill_name: skillNameMap.get(v.skill_id) ?? "Keterampilan Budaya",
        level: v.level,
        status: v.status,
        validated_at: v.validated_at,
      });
      validationsByEval.set(v.evaluation_id, list);
    }
  }

  const progressRowByMilestone = new Map(
    progressRes.data.map((row) => [row.milestone_id, row]),
  );
  const progression = computeMilestoneProgression(
    program.milestones,
    new Map(
      progressRes.data.map((row) => [
        row.milestone_id,
        {
          status: row.status as MilestoneStatus,
          reviewed_at: row.reviewed_at,
        },
      ]),
    ),
  );

  const isParticipantActive = ["accepted", "in_progress", "completed"].includes(
    app.status,
  );

  const milestones = await Promise.all(
    program.milestones.map(async (m) => {
      const row = progressRowByMilestone.get(m.id);
      const parsedEvidence = row
        ? parseEvidencePayload(row.evidence_path)
        : null;
      const signedUrl = parsedEvidence?.storage_path
        ? await signEvidenceUrl(parsedEvidence.storage_path)
        : null;
      const accessState: MilestoneAccessState = isParticipantActive
        ? (progression.states.get(m.id) ?? "locked")
        : "locked";

      return {
        ...m,
        progress_id: row?.id ?? null,
        status: (row?.status ?? "pending") as MilestoneStatus,
        access_state: accessState,
        reviewed_at: row?.reviewed_at ?? null,
        evidence: parsedEvidence
          ? {
              summary: parsedEvidence.summary,
              reflection: parsedEvidence.reflection,
              reference_url: parsedEvidence.reference_url,
              file_name: parsedEvidence.file_name,
              file_signed_url: signedUrl,
              submitted_at: parsedEvidence.submitted_at,
              mentor_feedback: parsedEvidence.mentor_feedback,
              reviewed_by_name: parsedEvidence.reviewed_by_name,
            }
          : null,
      };
    }),
  );

  const evaluations = evalRes.data.map((e) => ({
    id: e.id,
    score: Number(e.score),
    feedback: e.feedback,
    result: e.result as "competent" | "not_yet_competent",
    created_at: e.created_at,
    validations: validationsByEval.get(e.id) ?? [],
  }));

  let viewerRole: "applicant" | "mentor" | "other" = "other";
  if (isApplicant) {
    viewerRole = "applicant";
  } else if (isPartnerReviewer) {
    viewerRole = "mentor";
  }

  return {
    id: app.id,
    program_id: app.program_id,
    user_id: app.user_id,
    applicant_name: applicantRes.data?.full_name ?? "Peserta WARISAN",
    motivation: app.motivation,
    status: app.status as ApplicationStatus,
    created_at: app.created_at,
    updated_at: app.updated_at,
    viewer_role: viewerRole,
    program,
    progress: {
      approved_count: progression.approved_count,
      submitted_count: progression.submitted_count,
      total_count: progression.total_count,
      progress_percent: progression.progress_percent,
      all_approved: progression.all_approved,
      next_milestone_id: progression.next_milestone_id,
    },
    milestones,
    evaluations,
  };
}

export async function submitProgramApplicationForUser(
  userClient: SupabaseClient<Database>,
  userId: string,
  programIdOrSlug: string,
  input: SubmitApplicationInput,
) {
  const program = await readPublishedRegenerationProgram(
    programIdOrSlug,
    userClient,
    userId,
  );
  if (!program) {
    return {
      kind: "not_found" as const,
      message: "Program regenerasi tidak ditemukan atau belum dipublikasikan.",
    };
  }
  if (
    program.enrollment_state === "closed" ||
    program.enrollment_state === "upcoming"
  ) {
    return {
      kind: "enrollment_closed" as const,
      message: "Pendaftaran untuk program ini sedang tidak dibuka.",
    };
  }
  if (program.enrollment_state === "full") {
    return {
      kind: "capacity_exceeded" as const,
      message: "Kuota peserta untuk program ini sudah terpenuhi.",
    };
  }

  const formattedMotivation = formatApplicationMotivation(input);
  // Insert without RETURNING so PostgreSQL STABLE SELECT policy (`can_read_application`) runs in a subsequent snapshot.
  const { error } = await userClient.from("program_applications").insert({
    program_id: program.id,
    user_id: userId,
    motivation: formattedMotivation,
  });

  if (error) {
    if (error.code === "23505") {
      return {
        kind: "duplicate_application" as const,
        message: "Kamu sudah memiliki pendaftaran aktif pada program ini.",
      };
    }
    if (error.message?.includes("Program capacity exceeded")) {
      return {
        kind: "capacity_exceeded" as const,
        message: "Kuota peserta untuk program ini sudah terpenuhi.",
      };
    }
    throw error;
  }

  const { data, error: fetchErr } = await userClient
    .from("program_applications")
    .select("id,program_id,status,created_at,updated_at")
    .eq("program_id", program.id)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();
  if (fetchErr) throw fetchErr;

  await createSystemNotification({
    userId,
    type: "regeneration_applied",
    title: "Pendaftaran Program Regenerasi Diterima",
    message: `Pendaftaran Anda untuk program "${program.title}" telah tercatat dan menunggu peninjauan mentor.`,
    href: `/regenerasi/aplikasi/${data.id}`,
  });

  return {
    kind: "ok" as const,
    data: {
      id: data.id,
      program_id: data.program_id,
      program_slug: program.slug,
      status: data.status as ApplicationStatus,
      created_at: data.created_at,
    },
  };
}

export async function withdrawApplicationForUser(
  userClient: SupabaseClient<Database>,
  userId: string,
  applicationId: string,
) {
  const { data: existing, error: readErr } = await userClient
    .from("program_applications")
    .select("id,user_id,status")
    .eq("id", applicationId)
    .maybeSingle();
  if (readErr) throw readErr;
  if (existing?.user_id !== userId) {
    return {
      kind: "not_found" as const,
      message: "Pendaftaran tidak ditemukan.",
    };
  }
  const current = existing.status as ApplicationStatus;
  if (!canTransitionApplication(current, "withdrawn")) {
    return {
      kind: "conflict" as const,
      message: "Pendaftaran pada status ini tidak dapat dibatalkan.",
    };
  }
  const { data, error } = await userClient
    .from("program_applications")
    .update({ status: "withdrawn" })
    .eq("id", applicationId)
    .eq("user_id", userId)
    .select("id,status,updated_at")
    .single();
  if (error) throw error;
  return {
    kind: "ok" as const,
    data: {
      id: data.id,
      status: data.status as ApplicationStatus,
      updated_at: data.updated_at,
    },
  };
}

export async function createEvidenceUploadUrlForUser(
  userClient: SupabaseClient<Database>,
  userId: string,
  applicationId: string,
  input: EvidenceUploadUrlInput,
) {
  const { data: app, error } = await userClient
    .from("program_applications")
    .select("id,user_id,status")
    .eq("id", applicationId)
    .maybeSingle();
  if (error) throw error;
  if (app?.user_id !== userId) {
    return {
      kind: "not_found" as const,
      message: "Pendaftaran peserta tidak ditemukan.",
    };
  }
  if (!["accepted", "in_progress"].includes(app.status)) {
    return {
      kind: "forbidden" as const,
      message:
        "Unggahan bukti praktik hanya tersedia bagi peserta yang telah diterima.",
    };
  }

  const objectPath = buildSafeEvidenceObjectPath(
    userId,
    applicationId,
    input.content_type,
  );
  const admin = createPrivilegedSupabaseClient();
  const { data: signed, error: signErr } = await admin.storage
    .from("portfolio-media")
    .createSignedUploadUrl(objectPath);
  if (signErr || !signed)
    throw signErr ?? new Error("Signed upload URL failed");

  return {
    kind: "ok" as const,
    data: {
      bucket: "portfolio-media",
      storage_path: objectPath,
      upload_url: signed.signedUrl,
      token: signed.token,
      expires_in_seconds: 300,
    },
  };
}

async function persistMilestoneEvidenceRow(params: {
  applicationId: string;
  milestoneId: string;
  applicationStatus: ApplicationStatus;
  priorProgressId: string | null;
  encodedEvidence: string;
}): Promise<{ savedId: string; nextApplicationStatus: ApplicationStatus }> {
  const admin = createPrivilegedSupabaseClient();
  let savedId: string;
  if (params.priorProgressId) {
    const { data: updated, error: updErr } = await admin
      .from("milestone_progress")
      .update({
        evidence_path: params.encodedEvidence,
        status: "submitted",
        reviewed_at: null,
      })
      .eq("id", params.priorProgressId)
      .select("id")
      .single();
    if (updErr) throw updErr;
    savedId = updated.id;
  } else {
    const { data: inserted, error: insErr } = await admin
      .from("milestone_progress")
      .insert({
        milestone_id: params.milestoneId,
        application_id: params.applicationId,
        evidence_path: params.encodedEvidence,
        status: "submitted",
        reviewed_at: null,
      })
      .select("id")
      .single();
    if (insErr) throw insErr;
    savedId = inserted.id;
  }

  let nextApplicationStatus = params.applicationStatus;
  if (params.applicationStatus === "accepted") {
    const { error: statusErr } = await admin
      .from("program_applications")
      .update({ status: "in_progress" })
      .eq("id", params.applicationId);
    if (!statusErr) {
      nextApplicationStatus = "in_progress";
    }
  }
  return { savedId, nextApplicationStatus };
}

export async function submitMilestoneEvidenceForUser(
  userClient: SupabaseClient<Database>,
  userId: string,
  applicationId: string,
  milestoneId: string,
  input: SubmitMilestoneEvidenceInput,
) {
  const { data: app, error: appErr } = await userClient
    .from("program_applications")
    .select("id,program_id,user_id,status")
    .eq("id", applicationId)
    .maybeSingle();
  if (appErr) throw appErr;
  if (app?.user_id !== userId) {
    return {
      kind: "not_found" as const,
      message: "Pendaftaran peserta tidak ditemukan.",
    };
  }
  if (!["accepted", "in_progress"].includes(app.status)) {
    return {
      kind: "forbidden" as const,
      message:
        "Pengiriman bukti milestone hanya diizinkan bagi peserta aktif yang telah diterima.",
    };
  }
  if (input.storage_path && !isOwnedEvidencePath(userId, input.storage_path)) {
    return {
      kind: "validation_error" as const,
      message: "Jalur berkas bukti tidak valid atau bukan milik akun ini.",
    };
  }

  const [msRes, prRes] = await Promise.all([
    userClient
      .from("program_milestones")
      .select("id,sort_order")
      .eq("program_id", app.program_id)
      .order("sort_order", { ascending: true }),
    userClient
      .from("milestone_progress")
      .select("id,milestone_id,status,reviewed_at")
      .eq("application_id", app.id),
  ]);
  if (msRes.error) throw msRes.error;
  if (prRes.error) throw prRes.error;

  if (!msRes.data.some((m) => m.id === milestoneId)) {
    return {
      kind: "not_found" as const,
      message: "Milestone tidak ditemukan pada program ini.",
    };
  }

  const progression = computeMilestoneProgression(
    msRes.data,
    new Map(
      prRes.data.map((row) => [
        row.milestone_id,
        {
          status: row.status as MilestoneStatus,
          reviewed_at: row.reviewed_at,
        },
      ]),
    ),
  );
  const accessState = progression.states.get(milestoneId);
  if (accessState === "locked") {
    return {
      kind: "locked" as const,
      message:
        "Milestone ini masih terkunci. Selesaikan dan tunggu persetujuan milestone sebelumnya terlebih dahulu.",
    };
  }
  if (accessState === "approved") {
    return {
      kind: "conflict" as const,
      message: "Milestone ini sudah disetujui mentor dan tidak dapat diubah.",
    };
  }

  const payload: StoredEvidencePayload = {
    schema_version: 1,
    summary: input.summary,
    reflection: input.reflection,
    reference_url: input.reference_url ?? null,
    storage_path: input.storage_path ?? null,
    file_name: input.file_name ?? null,
    submitted_at: new Date().toISOString(),
    mentor_feedback: null,
    reviewed_by_name: null,
  };
  const priorRow = prRes.data.find((row) => row.milestone_id === milestoneId);
  const { savedId, nextApplicationStatus } = await persistMilestoneEvidenceRow({
    applicationId: app.id,
    milestoneId,
    applicationStatus: app.status as ApplicationStatus,
    priorProgressId: priorRow?.id ?? null,
    encodedEvidence: serializeEvidencePayload(payload),
  });

  return {
    kind: "ok" as const,
    data: {
      id: savedId,
      application_id: app.id,
      milestone_id: milestoneId,
      status: "submitted" as const,
      application_status: nextApplicationStatus,
      submitted_at: payload.submitted_at,
    },
  };
}

type PartnerSubmissionItem = {
  id: string;
  milestone_id: string;
  milestone_title: string;
  sort_order: number;
  status: MilestoneStatus;
  reviewed_at: string | null;
  evidence: {
    summary: string;
    reflection: string;
    reference_url: string | null;
    file_name: string | null;
    file_signed_url: string | null;
    mentor_feedback: string | null;
  } | null;
};

async function buildPartnerProgressMap(
  rows: ReadonlyArray<{
    id: string;
    milestone_id: string;
    application_id: string;
    evidence_path: string | null;
    status: string;
    reviewed_at: string | null;
  }>,
  milestoneTitleById: ReadonlyMap<
    string,
    { id: string; title: string; sort_order: number }
  >,
) {
  const hydrated = await Promise.all(
    rows.map(async (row) => {
      const parsed = parseEvidencePayload(row.evidence_path);
      const signedUrl = parsed?.storage_path
        ? await signEvidenceUrl(parsed.storage_path)
        : null;
      const ms = milestoneTitleById.get(row.milestone_id);
      return {
        application_id: row.application_id,
        item: {
          id: row.id,
          milestone_id: row.milestone_id,
          milestone_title: ms?.title ?? "Milestone",
          sort_order: ms?.sort_order ?? 0,
          status: row.status as MilestoneStatus,
          reviewed_at: row.reviewed_at,
          evidence: parsed
            ? {
                summary: parsed.summary,
                reflection: parsed.reflection,
                reference_url: parsed.reference_url,
                file_name: parsed.file_name,
                file_signed_url: signedUrl,
                mentor_feedback: parsed.mentor_feedback,
              }
            : null,
        } satisfies PartnerSubmissionItem,
      };
    }),
  );

  const progressByApp = new Map<string, PartnerSubmissionItem[]>();
  for (const entry of hydrated) {
    const list = progressByApp.get(entry.application_id) ?? [];
    list.push(entry.item);
    progressByApp.set(entry.application_id, list);
  }
  return progressByApp;
}

function groupByKey<T, K>(items: ReadonlyArray<T>, getKey: (item: T) => K) {
  const grouped = new Map<K, T[]>();
  for (const item of items) {
    const key = getKey(item);
    const list = grouped.get(key) ?? [];
    list.push(item);
    grouped.set(key, list);
  }
  return grouped;
}

async function fetchPartnerWorkspaceDetails(
  partnerClient: SupabaseClient<Database>,
  programIds: string[],
  appIds: string[],
  applicantIds: string[],
  cultureIds: string[],
) {
  const admin = createPrivilegedSupabaseClient();
  const [milestonesRes, progressRes, evalRes, applicantProfilesRes, skillsRes] =
    await Promise.all([
      programIds.length > 0
        ? partnerClient
            .from("program_milestones")
            .select("id,program_id,title,sort_order")
            .in("program_id", programIds)
            .order("sort_order", { ascending: true })
        : Promise.resolve({ data: [], error: null }),
      appIds.length > 0
        ? admin
            .from("milestone_progress")
            .select(
              "id,milestone_id,application_id,evidence_path,status,reviewed_at,updated_at",
            )
            .in("application_id", appIds)
        : Promise.resolve({ data: [], error: null }),
      appIds.length > 0
        ? partnerClient
            .from("skill_evaluations")
            .select("id,application_id,score,feedback,result,created_at")
            .in("application_id", appIds)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      applicantIds.length > 0
        ? admin.from("profiles").select("id,full_name").in("id", applicantIds)
        : Promise.resolve({ data: [], error: null }),
      cultureIds.length > 0
        ? partnerClient
            .from("skills")
            .select("id,culture_id,name,description")
            .in("culture_id", cultureIds)
        : Promise.resolve({ data: [], error: null }),
    ]);

  throwPartnerQueryError("program_milestones", milestonesRes.error);
  throwPartnerQueryError("milestone_progress", progressRes.error);
  throwPartnerQueryError("skill_evaluations", evalRes.error);
  throwPartnerQueryError("skills", skillsRes.error);

  return {
    milestones: milestonesRes.data ?? [],
    progress: progressRes.data ?? [],
    evaluations: evalRes.data ?? [],
    applicantProfiles: applicantProfilesRes.data ?? [],
    skills: skillsRes.data ?? [],
  };
}

function throwPartnerQueryError(
  query: string,
  error: { code: string; message: string } | null,
) {
  if (error) throw new Error(`${query} ${error.code}: ${error.message}`);
}

export async function listPartnerApplications(
  partnerClient: SupabaseClient<Database>,
  partnerProfileId: string,
) {
  // The browser role intentionally cannot read partners.owner_id. Resolve the
  // current partner with the server client, constrained to the authenticated
  // profile ID, while keeping program/application reads under RLS.
  const admin = createPrivilegedSupabaseClient();
  const [partnerRowRes, mentorAssignRes, programsRes, appsRes] =
    await Promise.all([
      admin
        .from("partners")
        .select("id")
        .eq("owner_id", partnerProfileId)
        .maybeSingle(),
      partnerClient
        .from("program_mentors")
        .select("program_id,mentor_id")
        .eq("mentor_id", partnerProfileId),
      partnerClient
        .from("programs")
        .select(
          "id,culture_id,partner_id,type,title,description,capacity,status",
        )
        .eq("type", "regeneration")
        .order("title", { ascending: true })
        .limit(50),
      partnerClient
        .from("program_applications")
        .select("id,program_id,user_id,motivation,status,created_at,updated_at")
        .order("created_at", { ascending: false })
        .limit(200),
    ]);
  throwPartnerQueryError("partners", partnerRowRes.error);
  throwPartnerQueryError("program_mentors", mentorAssignRes.error);
  throwPartnerQueryError("programs", programsRes.error);
  throwPartnerQueryError("program_applications", appsRes.error);

  const ownedPartnerId = partnerRowRes.data?.id ?? null;
  const assignedPrograms = new Set(
    (mentorAssignRes.data ?? []).map((row) => row.program_id),
  );
  const ownedPrograms = (programsRes.data ?? []).filter(
    (p) =>
      (ownedPartnerId !== null && p.partner_id === ownedPartnerId) ||
      assignedPrograms.has(p.id),
  );

  const ownedProgramIds = new Set(ownedPrograms.map((p) => p.id));
  const relevantApps = (appsRes.data ?? []).filter((a) =>
    ownedProgramIds.has(a.program_id),
  );

  const details = await fetchPartnerWorkspaceDetails(
    partnerClient,
    [...ownedProgramIds],
    relevantApps.map((a) => a.id),
    [...new Set(relevantApps.map((a) => a.user_id))],
    [...new Set(ownedPrograms.map((p) => p.culture_id))],
  );

  const nameByUser = new Map(
    details.applicantProfiles.map((u) => [u.id, u.full_name]),
  );
  const milestonesByProgram = groupByKey(
    details.milestones,
    (m) => m.program_id,
  );
  const milestoneTitleById = new Map(details.milestones.map((m) => [m.id, m]));
  const progressByApp = await buildPartnerProgressMap(
    details.progress,
    milestoneTitleById,
  );
  const evalsByApp = groupByKey(
    details.evaluations.map((e) => ({
      id: e.id,
      application_id: e.application_id,
      score: Number(e.score),
      feedback: e.feedback,
      result: e.result,
      created_at: e.created_at,
    })),
    (e) => e.application_id,
  );
  const skillsByCulture = groupByKey(
    details.skills.map((s) => ({
      id: s.id,
      culture_id: s.culture_id,
      name: s.name,
    })),
    (s) => s.culture_id,
  );

  const programs = ownedPrograms.map((p) => {
    const { meta } = extractProgramMeta(p.id, p.title, p.description);
    const programApps = relevantApps.filter((a) => a.program_id === p.id);
    const occupied = programApps.filter((a) =>
      ["accepted", "in_progress", "completed"].includes(a.status),
    ).length;
    return {
      id: p.id,
      slug: meta.slug,
      title: p.title,
      region: meta.region,
      capacity: p.capacity,
      occupied_seats: occupied,
      remaining_seats:
        p.capacity === null ? null : Math.max(0, p.capacity - occupied),
      status: p.status,
      milestone_count: (milestonesByProgram.get(p.id) ?? []).length,
      is_assigned_mentor: assignedPrograms.has(p.id),
      skills: (skillsByCulture.get(p.culture_id) ?? []).map(({ id, name }) => ({
        id,
        name,
      })),
    };
  });

  const programById = new Map(programs.map((p) => [p.id, p]));
  const applications = relevantApps.map((app) => {
    const msList = milestonesByProgram.get(app.program_id) ?? [];
    const subRows = [...(progressByApp.get(app.id) ?? [])].sort(
      (a, b) => a.sort_order - b.sort_order,
    );
    const approvedCount = subRows.filter((r) => r.status === "approved").length;
    const totalCount = msList.length;
    const progSummary = programById.get(app.program_id);
    return {
      id: app.id,
      program_id: app.program_id,
      program_title: progSummary?.title ?? "Program",
      program_slug: progSummary?.slug ?? app.program_id,
      user_id: app.user_id,
      applicant_name: nameByUser.get(app.user_id) ?? "Peserta WARISAN",
      motivation: app.motivation,
      status: app.status as ApplicationStatus,
      created_at: app.created_at,
      updated_at: app.updated_at,
      approved_milestones: approvedCount,
      total_milestones: totalCount,
      all_milestones_approved: totalCount > 0 && approvedCount === totalCount,
      milestone_submissions: subRows,
      evaluations: (evalsByApp.get(app.id) ?? []).map(
        ({ id, score, feedback, result, created_at }) => ({
          id,
          score,
          feedback,
          result,
          created_at,
        }),
      ),
      skills: progSummary?.skills ?? [],
    };
  });

  return { programs, applications };
}

async function advanceApplicationStatusForPartner(
  partnerClient: SupabaseClient<Database>,
  applicationId: string,
  targetStatus: ApplicationStatus,
) {
  const res = await partnerClient
    .from("program_applications")
    .update({ status: targetStatus })
    .eq("id", applicationId)
    .select("id,status,updated_at")
    .maybeSingle();

  if (res.error) {
    if (res.error.message?.includes("Program capacity exceeded")) {
      return {
        kind: "capacity_exceeded" as const,
        message:
          "Kuota peserta program sudah penuh. Tidak dapat menerima peserta tambahan.",
      };
    }
    if (res.error.code === "42501") {
      return {
        kind: "forbidden" as const,
        message: "Anda tidak berwenang meninjau pendaftaran ini.",
      };
    }
    throw res.error;
  }
  if (!res.data) {
    return {
      kind: "forbidden" as const,
      message: "Anda tidak berwenang meninjau pendaftaran ini.",
    };
  }
  return { kind: "ok" as const, data: res.data };
}

export async function decideApplicationForPartner(
  partnerClient: SupabaseClient<Database>,
  applicationId: string,
  input: PartnerDecisionInput,
) {
  const { data: existing, error: readErr } = await partnerClient
    .from("program_applications")
    .select("id,program_id,user_id,status")
    .eq("id", applicationId)
    .maybeSingle();
  if (readErr) throw readErr;
  if (!existing) {
    return {
      kind: "not_found" as const,
      message: "Pendaftaran tidak ditemukan atau bukan milik program Anda.",
    };
  }

  const current = existing.status as ApplicationStatus;
  if (current === input.decision) {
    return {
      kind: "ok" as const,
      data: {
        id: existing.id,
        status: current,
        idempotent_replay: true,
      },
    };
  }

  const needsIntermediateReview =
    current === "submitted" &&
    (input.decision === "accepted" || input.decision === "rejected");

  if (needsIntermediateReview) {
    const step1 = await advanceApplicationStatusForPartner(
      partnerClient,
      applicationId,
      "under_review",
    );
    if (step1.kind !== "ok") return step1;
  } else if (!canTransitionApplication(current, input.decision)) {
    return {
      kind: "conflict" as const,
      message: `Status pendaftaran "${current}" tidak dapat diubah menjadi "${input.decision}".`,
    };
  }

  const step2 = await advanceApplicationStatusForPartner(
    partnerClient,
    applicationId,
    input.decision,
  );
  if (step2.kind !== "ok") return step2;

  let decisionLabel = "sedang ditinjau";
  if (input.decision === "accepted") decisionLabel = "diterima";
  else if (input.decision === "rejected")
    decisionLabel = "belum dapat diterima";
  await createSystemNotification({
    userId: existing.user_id,
    type: "regeneration_decision",
    title: `Pembaruan Pendaftaran Program Regenerasi`,
    message: `Status pendaftaran program regenerasi Anda kini ${decisionLabel}.`,
    href: `/regenerasi/aplikasi/${step2.data.id}`,
  });

  return {
    kind: "ok" as const,
    data: {
      id: step2.data.id,
      status: step2.data.status as ApplicationStatus,
      updated_at: step2.data.updated_at,
      idempotent_replay: false,
    },
  };
}

export async function reviewMilestoneForMentor(
  partnerClient: SupabaseClient<Database>,
  mentorProfile: { id: string; full_name: string },
  milestoneProgressId: string,
  input: ReviewMilestoneInput,
) {
  // 1. Verify RLS visibility & mentor assignment on this application
  const { data: row, error: readErr } = await partnerClient
    .from("milestone_progress")
    .select("id,milestone_id,application_id,status,reviewed_at")
    .eq("id", milestoneProgressId)
    .maybeSingle();
  if (readErr) throw readErr;
  if (!row) {
    return {
      kind: "not_found" as const,
      message:
        "Pengajuan milestone tidak ditemukan atau di luar wewenang Anda.",
    };
  }

  const { data: app, error: appErr } = await partnerClient
    .from("program_applications")
    .select("id,program_id,user_id,status")
    .eq("id", row.application_id)
    .maybeSingle();
  if (appErr) throw appErr;
  if (!app || app.user_id === mentorProfile.id) {
    return {
      kind: "forbidden" as const,
      message: "Peserta tidak dapat menilai bukti praktiknya sendiri.",
    };
  }
  if (!["accepted", "in_progress", "completed"].includes(app.status)) {
    return {
      kind: "conflict" as const,
      message: "Peserta belum berstatus aktif pada program ini.",
    };
  }

  // 2. Update status + reviewed_at using partnerClient (enforcing `milestone_mentor_review` RLS!)
  const reviewedAt = new Date().toISOString();
  const updateRes = await partnerClient
    .from("milestone_progress")
    .update({ status: input.decision, reviewed_at: reviewedAt })
    .eq("id", milestoneProgressId)
    .select("id,status,reviewed_at")
    .maybeSingle();
  if (updateRes.error) {
    if (updateRes.error.code === "42501") {
      return {
        kind: "forbidden" as const,
        message:
          "Hanya mentor yang ditugaskan yang berwenang menilai milestone ini.",
      };
    }
    throw updateRes.error;
  }
  if (!updateRes.data) {
    return {
      kind: "forbidden" as const,
      message:
        "Hanya mentor yang ditugaskan yang berwenang menilai milestone ini.",
    };
  }

  // 3. Persist mentor feedback inside server-protected evidence_path metadata
  const admin = createPrivilegedSupabaseClient();
  const { data: rawEvidence } = await admin
    .from("milestone_progress")
    .select("evidence_path")
    .eq("id", milestoneProgressId)
    .maybeSingle();
  const existingPayload = parseEvidencePayload(rawEvidence?.evidence_path);
  if (existingPayload) {
    existingPayload.mentor_feedback = input.feedback;
    existingPayload.reviewed_by_name = mentorProfile.full_name;
    await admin
      .from("milestone_progress")
      .update({ evidence_path: serializeEvidencePayload(existingPayload) })
      .eq("id", milestoneProgressId);
  }

  return {
    kind: "ok" as const,
    data: {
      id: updateRes.data.id,
      status: updateRes.data.status as MilestoneStatus,
      reviewed_at: updateRes.data.reviewed_at,
      feedback: input.feedback,
    },
  };
}

async function maybeRecordSkillValidation(
  partnerClient: SupabaseClient<Database>,
  evaluationId: string,
  input: SubmitEvaluationInput,
) {
  if (input.result !== "competent" || !input.skill_id) return null;
  const valInsert = await partnerClient
    .from("skill_validations")
    .insert({
      evaluation_id: evaluationId,
      skill_id: input.skill_id,
      level: input.skill_level ?? "dasar",
    })
    .select("id,skill_id,level,status")
    .single();
  return !valInsert.error && valInsert.data ? valInsert.data : null;
}

async function maybeMarkApplicationCompleted(
  partnerClient: SupabaseClient<Database>,
  applicationId: string,
  currentStatus: ApplicationStatus,
  eligible: boolean,
): Promise<ApplicationStatus> {
  if (!eligible || currentStatus === "completed") return currentStatus;
  if (currentStatus === "accepted") {
    await partnerClient
      .from("program_applications")
      .update({ status: "in_progress" })
      .eq("id", applicationId);
  }
  const compRes = await partnerClient
    .from("program_applications")
    .update({ status: "completed" })
    .eq("id", applicationId)
    .select("status")
    .maybeSingle();
  return !compRes.error && compRes.data
    ? (compRes.data.status as ApplicationStatus)
    : currentStatus;
}

async function notifyEvaluationOutcome(
  userId: string,
  applicationId: string,
  completed: boolean,
) {
  await createSystemNotification({
    userId,
    type: completed ? "regeneration_completed" : "regeneration_evaluated",
    title: completed
      ? "Program Regenerasi Selesai & Kompetensi Tercatat"
      : "Evaluasi Mentor Program Regenerasi Tersedia",
    message: completed
      ? "Selamat! Program regenerasi Anda telah selesai dan hasil validasi kompetensi dapat dilihat di Portofolio."
      : "Mentor telah mencatat hasil evaluasi untuk pendaftaran program regenerasi Anda.",
    href: completed ? "/portofolio" : `/regenerasi/aplikasi/${applicationId}`,
  });
}

export async function recordEvaluationForMentor(
  partnerClient: SupabaseClient<Database>,
  mentorProfileId: string,
  applicationId: string,
  input: SubmitEvaluationInput,
) {
  const { data: app, error: appErr } = await partnerClient
    .from("program_applications")
    .select("id,program_id,user_id,status")
    .eq("id", applicationId)
    .maybeSingle();
  if (appErr) throw appErr;
  if (!app) {
    return {
      kind: "not_found" as const,
      message: "Pendaftaran peserta tidak ditemukan.",
    };
  }
  if (app.user_id === mentorProfileId) {
    return {
      kind: "forbidden" as const,
      message: "Peserta tidak dapat membuat evaluasi untuk dirinya sendiri.",
    };
  }
  if (!["accepted", "in_progress", "completed"].includes(app.status)) {
    return {
      kind: "conflict" as const,
      message:
        "Evaluasi hanya dapat diberikan untuk peserta yang telah diterima.",
    };
  }

  const [msRes, prRes] = await Promise.all([
    partnerClient
      .from("program_milestones")
      .select("id,sort_order")
      .eq("program_id", app.program_id),
    partnerClient
      .from("milestone_progress")
      .select("milestone_id,status,reviewed_at")
      .eq("application_id", app.id),
  ]);
  if (msRes.error) throw msRes.error;
  if (prRes.error) throw prRes.error;

  const progression = computeMilestoneProgression(
    msRes.data,
    new Map(
      prRes.data.map((r) => [
        r.milestone_id,
        { status: r.status as MilestoneStatus, reviewed_at: r.reviewed_at },
      ]),
    ),
  );

  const canComplete = canCompleteProgram(
    progression.all_approved,
    input.result === "competent",
  );
  if (input.mark_completed && !canComplete) {
    return {
      kind: "completion_unmet" as const,
      message:
        "Program hanya dapat ditandai selesai setelah seluruh milestone disetujui mentor dan evaluasi akhir berstatus kompeten.",
    };
  }

  const evalInsert = await partnerClient
    .from("skill_evaluations")
    .insert({
      application_id: app.id,
      mentor_id: mentorProfileId,
      score: input.score,
      feedback: input.feedback,
      result: input.result,
    })
    .select("id,application_id,score,feedback,result,created_at")
    .single();
  if (evalInsert.error) {
    if (
      evalInsert.error.code === "42501" ||
      evalInsert.error.message?.includes("assigned mentor")
    ) {
      return {
        kind: "forbidden" as const,
        message:
          "Hanya mentor yang ditugaskan yang berwenang mencatat evaluasi.",
      };
    }
    throw evalInsert.error;
  }

  const validationRecord = await maybeRecordSkillValidation(
    partnerClient,
    evalInsert.data.id,
    input,
  );
  const finalApplicationStatus = await maybeMarkApplicationCompleted(
    partnerClient,
    app.id,
    app.status as ApplicationStatus,
    Boolean(input.mark_completed && canComplete),
  );

  await notifyEvaluationOutcome(
    app.user_id,
    app.id,
    finalApplicationStatus === "completed",
  );

  return {
    kind: "ok" as const,
    data: {
      id: evalInsert.data.id,
      application_id: evalInsert.data.application_id,
      score: Number(evalInsert.data.score),
      feedback: evalInsert.data.feedback,
      result: evalInsert.data.result,
      created_at: evalInsert.data.created_at,
      skill_validation: validationRecord,
      application_status: finalApplicationStatus,
    },
  };
}
