import { randomUUID } from "node:crypto";
import { Buffer } from "node:buffer";
import {
  categories as cultureCategories,
  records as cultureRecords,
} from "../../supabase/seed/culture-preview.mjs";
import { previewId } from "../../supabase/seed/validate-culture-preview.mjs";
import { regenerationPrograms } from "../../supabase/seed/regeneration-preview.mjs";
import { encodeStructuredDescription } from "../../supabase/seed/validate-regeneration-preview.mjs";

const SERVICE_KEY = "sb_secret_playwright_fixture";

const categoryNameBySlug = new Map(Object.entries(cultureCategories));
const cultureById = new Map(
  cultureRecords.map((r) => {
    const id = previewId("culture", r.slug);
    return [
      id,
      {
        id,
        slug: r.slug,
        name: r.name,
        status: "published",
        category: { name: categoryNameBySlug.get(r.category) ?? r.category },
        assessments: [],
      },
    ];
  }),
);

// Build normalized tables from the validated seed dataset
const fixturePartners = [];
const fixturePrograms = [];
const fixtureSessions = [];
const fixtureMentors = [];
const fixtureMilestones = [];
const fixtureSkills = [];
const fixtureProfiles = new Map([
  ["2bd7b990-89d3-42db-8aad-fe2a3b8129c1", "Rani Uji"],
  ["3ce8ca01-9ae4-43ec-9bbe-0f3b4c9230d2", "Ayu Pembelajar"],
  ["4df9db12-0bf5-44fd-accf-104c5da341e3", "Bima Pembelajar"],
  ["5e0a1b2c-1cf6-45ae-bdd0-215d6eb452f4", "Siti Calon Pewaris"],
  ["6f1b2c3d-2d07-46bf-aee1-326e7fc56305", "Dedi Peserta Lain"],
]);

for (const prog of regenerationPrograms) {
  fixtureProfiles.set(prog.mentor.user_id, prog.mentor.display_name);

  const partnerDesc = encodeStructuredDescription(prog.mentor.bio, {
    is_demo: prog.mentor.is_demo,
    display_name: prog.mentor.display_name,
    expertise: prog.mentor.expertise,
    region: prog.mentor.region,
  });

  const partnerRow = {
    id: prog.mentor.partner_id,
    owner_id: prog.mentor.user_id,
    name: prog.mentor.partner_name,
    type: prog.mentor.partner_type,
    description: partnerDesc,
    status: "verified",
  };
  fixturePartners.push(partnerRow);

  const programDesc = encodeStructuredDescription(prog.summary, {
    slug: prog.slug,
    category: prog.category,
    region: prog.region,
    format: prog.format,
    duration_weeks: prog.duration_weeks,
    demo_label: prog.demo_label,
    enrollment_opens_at: prog.schedule.enrollment_opens_at,
    enrollment_closes_at: prog.schedule.enrollment_closes_at,
    objectives: prog.objectives,
    requirements: prog.requirements,
    expected_outcome: prog.expected_outcome,
    safety_note: prog.safety_note,
    sources: prog.sources,
  });

  const sessionRow = {
    id: prog.schedule.session_id,
    program_id: prog.id,
    starts_at: prog.schedule.starts_at,
    ends_at: prog.schedule.ends_at,
    capacity: prog.capacity,
    price: prog.schedule.price,
    location: {
      province: prog.schedule.province,
      city: prog.schedule.city,
      location_name: prog.schedule.location_name,
    },
  };
  fixtureSessions.push(sessionRow);

  fixturePrograms.push({
    id: prog.id,
    culture_id: prog.culture_id,
    partner_id: prog.mentor.partner_id,
    type: "regeneration",
    title: prog.title,
    description: programDesc,
    capacity: prog.capacity,
    status: "published",
    culture: cultureById.get(prog.culture_id) ?? {
      id: prog.culture_id,
      slug: prog.culture_slug,
      name: prog.title,
      status: "published",
      category: { name: prog.category },
      assessments: [],
    },
    partner: {
      id: partnerRow.id,
      name: partnerRow.name,
      type: partnerRow.type,
      description: partnerRow.description,
      status: partnerRow.status,
    },
    sessions: [
      {
        id: sessionRow.id,
        starts_at: sessionRow.starts_at,
        ends_at: sessionRow.ends_at,
        capacity: sessionRow.capacity,
        price: sessionRow.price,
      },
    ],
  });

  fixtureMentors.push({
    program_id: prog.id,
    mentor_id: prog.mentor.user_id,
  });

  for (const ms of prog.milestones) {
    fixtureMilestones.push({
      id: ms.id,
      program_id: prog.id,
      title: ms.title,
      description: encodeStructuredDescription(ms.objective, {
        week_label: ms.week_label,
        objective: ms.objective,
        required_activity: ms.required_activity,
        expected_outcome: ms.expected_outcome,
        required_submission: ms.required_submission,
      }),
      sort_order: ms.sort_order,
    });
  }

  fixtureSkills.push({
    id: prog.skill.id,
    culture_id: prog.culture_id,
    name: prog.skill.name,
    description: prog.skill.description,
  });
}

// Stateful in-memory stores for E2E sessions
const applicationRows = [];
const milestoneProgressRows = [];
const evaluationRows = [];
const validationRows = [];

function parseEq(raw) {
  return raw?.startsWith("eq.") ? raw.slice(3) : null;
}

function parseIn(raw) {
  if (!raw?.startsWith("in.(") || !raw.endsWith(")")) return null;
  return new Set(
    raw
      .slice(4, -1)
      .split(",")
      .map((s) => s.trim().replace(/^"|"$/gu, ""))
      .filter(Boolean),
  );
}

function getHeaders(input, init) {
  return new globalThis.Headers(
    init?.headers ??
      (input instanceof globalThis.Request ? input.headers : undefined),
  );
}

function readAuth(headers) {
  const apiKey = headers.get("apikey") ?? "";
  const auth = headers.get("authorization") ?? "";
  if (apiKey === SERVICE_KEY || auth === `Bearer ${SERVICE_KEY}`) {
    return { role: "service_role", userId: null };
  }
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const parts = token.split(".");
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(
        Buffer.from(parts[1], "base64url").toString("utf8"),
      );
      if (typeof payload.sub === "string" && payload.sub.length > 0) {
        return { role: "authenticated", userId: payload.sub };
      }
    } catch {
      return { role: "anon", userId: null };
    }
  }
  return { role: "anon", userId: null };
}

function readJson(init) {
  const body = init?.body;
  if (body == null) return {};
  const text =
    typeof body === "string" ? body : Buffer.from(body).toString("utf8");
  return text ? JSON.parse(text) : {};
}

function postgrestJson(rows, headers, status = 200) {
  const accept = headers.get("accept") ?? "";
  if (accept.includes("application/vnd.pgrst.object+json")) {
    if (rows.length === 0) {
      return globalThis.Response.json(
        { code: "PGRST116", message: "The result contains 0 rows" },
        { status: 406 },
      );
    }
    return globalThis.Response.json(rows[0], { status });
  }
  return globalThis.Response.json(rows, { status });
}

function isPartnerProgramOwner(userId, programId) {
  if (!userId) return false;
  const partner = fixturePartners.find((p) => p.owner_id === userId);
  const program = fixturePrograms.find((p) => p.id === programId);
  if (partner && program && program.partner_id === partner.id) return true;
  return fixtureMentors.some(
    (m) => m.program_id === programId && m.mentor_id === userId,
  );
}

function isAssignedMentorForApp(userId, applicationId) {
  const app = applicationRows.find((a) => a.id === applicationId);
  if (!app) return false;
  return fixtureMentors.some(
    (m) => m.program_id === app.program_id && m.mentor_id === userId,
  );
}

function allowedTransition(from, to) {
  if (from === to) return false;
  if (from === "submitted") return to === "under_review" || to === "withdrawn";
  if (from === "under_review")
    return to === "accepted" || to === "rejected" || to === "withdrawn";
  if (from === "accepted") return to === "in_progress" || to === "withdrawn";
  if (from === "in_progress") return to === "completed" || to === "withdrawn";
  return false;
}

function applyCommonFilters(rows, url, fields) {
  let out = [...rows];
  for (const field of fields) {
    const raw = url.searchParams.get(field);
    if (!raw) continue;
    const eq = parseEq(raw);
    if (eq !== null) {
      out = out.filter((r) => String(r[field]) === eq);
      continue;
    }
    const inSet = parseIn(raw);
    if (inSet) {
      out = out.filter((r) => inSet.has(String(r[field])));
    }
  }
  const order = url.searchParams.get("order");
  if (order) {
    const [col, dir] = order.split(".");
    const desc = dir === "desc";
    out.sort((a, b) => {
      const av = a[col];
      const bv = b[col];
      if (typeof av === "number" && typeof bv === "number") {
        return desc ? bv - av : av - bv;
      }
      return desc
        ? String(bv ?? "").localeCompare(String(av ?? ""))
        : String(av ?? "").localeCompare(String(bv ?? ""));
    });
  }
  const limit = Number(url.searchParams.get("limit"));
  if (Number.isFinite(limit) && limit > 0) {
    out = out.slice(0, limit);
  }
  return out;
}

export function regenerationFixture(url, input, init) {
  const { pathname } = url;
  const method = (
    init?.method ?? (input instanceof globalThis.Request ? input.method : "GET")
  ).toUpperCase();
  const headers = getHeaders(input, init);
  const auth = readAuth(headers);

  // Storage signed URL endpoints for portfolio-media
  if (pathname.startsWith("/storage/v1/object/upload/sign/portfolio-media/")) {
    const objectPath = pathname.slice(
      "/storage/v1/object/upload/sign/portfolio-media/".length,
    );
    return globalThis.Response.json({
      url: `/object/upload/sign/portfolio-media/${objectPath}?token=fixture-upload-token`,
      token: "fixture-upload-token",
    });
  }
  if (pathname.startsWith("/storage/v1/object/sign/portfolio-media/")) {
    const objectPath = pathname.slice(
      "/storage/v1/object/sign/portfolio-media/".length,
    );
    return globalThis.Response.json({
      signedURL: `/object/sign/portfolio-media/${objectPath}?token=fixture-read-token`,
    });
  }

  if (pathname === "/rest/v1/programs" && method === "GET") {
    const rows = applyCommonFilters(fixturePrograms, url, [
      "id",
      "type",
      "status",
      "partner_id",
      "culture_id",
    ]);
    return postgrestJson(rows, headers);
  }

  if (pathname === "/rest/v1/partners" && method === "GET") {
    const rows = applyCommonFilters(fixturePartners, url, [
      "id",
      "owner_id",
      "status",
    ]);
    return postgrestJson(rows, headers);
  }

  if (pathname === "/rest/v1/program_sessions" && method === "GET") {
    const rows = applyCommonFilters(fixtureSessions, url, ["id", "program_id"]);
    return postgrestJson(rows, headers);
  }

  if (pathname === "/rest/v1/program_mentors" && method === "GET") {
    const rows = applyCommonFilters(fixtureMentors, url, [
      "program_id",
      "mentor_id",
    ]);
    return postgrestJson(rows, headers);
  }

  if (pathname === "/rest/v1/program_milestones" && method === "GET") {
    const rows = applyCommonFilters(fixtureMilestones, url, [
      "id",
      "program_id",
    ]);
    return postgrestJson(rows, headers);
  }

  if (pathname === "/rest/v1/skills" && method === "GET") {
    const rows = applyCommonFilters(fixtureSkills, url, ["id", "culture_id"]);
    return postgrestJson(rows, headers);
  }

  if (pathname === "/rest/v1/profiles" && method === "GET") {
    const allProfiles = [...fixtureProfiles.entries()].map(
      ([id, full_name]) => ({ id, full_name }),
    );
    const visible =
      auth.role === "service_role"
        ? allProfiles
        : allProfiles.filter((p) => p.id === auth.userId);
    const rows = applyCommonFilters(visible, url, ["id"]);
    return postgrestJson(rows, headers);
  }

  if (pathname === "/rest/v1/program_applications") {
    if (method === "GET") {
      const visible =
        auth.role === "service_role"
          ? applicationRows
          : auth.role === "authenticated"
            ? applicationRows.filter(
                (a) =>
                  a.user_id === auth.userId ||
                  isPartnerProgramOwner(auth.userId, a.program_id),
              )
            : [];
      const rows = applyCommonFilters(visible, url, [
        "id",
        "program_id",
        "user_id",
        "status",
      ]);
      return postgrestJson(rows, headers);
    }

    if (method === "POST") {
      if (auth.role === "anon") {
        return globalThis.Response.json(
          { code: "42501", message: "Permission denied" },
          { status: 403 },
        );
      }
      const body = readJson(init);
      const userId = auth.role === "service_role" ? body.user_id : auth.userId;
      if (body.user_id && body.user_id !== userId) {
        return globalThis.Response.json(
          { code: "42501", message: "Row-level security violation" },
          { status: 403 },
        );
      }
      const activeDup = applicationRows.find(
        (a) =>
          a.program_id === body.program_id &&
          a.user_id === userId &&
          ["submitted", "under_review", "accepted", "in_progress"].includes(
            a.status,
          ),
      );
      if (activeDup) {
        return globalThis.Response.json(
          {
            code: "23505",
            message:
              'duplicate key value violates unique constraint "program_applications_active_uidx"',
          },
          { status: 409 },
        );
      }
      const now = new Date().toISOString();
      const row = {
        id: randomUUID(),
        program_id: body.program_id,
        user_id: userId,
        motivation: body.motivation ?? "",
        status: "submitted",
        created_at: now,
        updated_at: now,
      };
      applicationRows.push(row);
      return postgrestJson([row], headers, 201);
    }

    if (method === "PATCH") {
      const id = parseEq(url.searchParams.get("id"));
      const idx = applicationRows.findIndex((a) => a.id === id);
      if (idx === -1) return postgrestJson([], headers);
      const current = applicationRows[idx];
      const body = readJson(init);
      const nextStatus = body.status ?? current.status;

      const isOwner = auth.userId === current.user_id;
      const isPartner = isPartnerProgramOwner(auth.userId, current.program_id);

      if (auth.role !== "service_role") {
        if (nextStatus === "withdrawn" && !isOwner && !isPartner) {
          return globalThis.Response.json(
            { code: "42501", message: "Forbidden" },
            { status: 403 },
          );
        }
        if (nextStatus !== "withdrawn" && !isPartner) {
          return globalThis.Response.json(
            { code: "42501", message: "Forbidden" },
            { status: 403 },
          );
        }
      }

      if (
        nextStatus !== current.status &&
        !allowedTransition(current.status, nextStatus)
      ) {
        return globalThis.Response.json(
          {
            code: "P0001",
            message: `Invalid application status transition from ${current.status} to ${nextStatus}`,
          },
          { status: 400 },
        );
      }

      if (
        ["accepted", "in_progress", "completed"].includes(nextStatus) &&
        !["accepted", "in_progress", "completed"].includes(current.status)
      ) {
        const prog = fixturePrograms.find((p) => p.id === current.program_id);
        const occupied = applicationRows.filter(
          (a) =>
            a.program_id === current.program_id &&
            a.id !== current.id &&
            ["accepted", "in_progress", "completed"].includes(a.status),
        ).length;
        if (prog && prog.capacity !== null && occupied >= prog.capacity) {
          return globalThis.Response.json(
            { code: "P0001", message: "Program capacity exceeded" },
            { status: 400 },
          );
        }
      }

      const updated = {
        ...current,
        status: nextStatus,
        updated_at: new Date().toISOString(),
      };
      applicationRows[idx] = updated;
      return postgrestJson([updated], headers);
    }
  }

  if (pathname === "/rest/v1/milestone_progress") {
    if (method === "GET") {
      const visible =
        auth.role === "service_role"
          ? milestoneProgressRows
          : auth.role === "authenticated"
            ? milestoneProgressRows.filter((mp) => {
                const app = applicationRows.find(
                  (a) => a.id === mp.application_id,
                );
                if (!app) return false;
                return (
                  app.user_id === auth.userId ||
                  isPartnerProgramOwner(auth.userId, app.program_id)
                );
              })
            : [];
      const rows = applyCommonFilters(visible, url, [
        "id",
        "application_id",
        "milestone_id",
        "status",
      ]);
      return postgrestJson(rows, headers);
    }

    if (method === "POST") {
      if (auth.role !== "service_role") {
        const body = readJson(init);
        if (!isAssignedMentorForApp(auth.userId, body.application_id)) {
          return globalThis.Response.json(
            { code: "42501", message: "Forbidden" },
            { status: 403 },
          );
        }
      }
      const body = readJson(init);
      const now = new Date().toISOString();
      const row = {
        id: randomUUID(),
        milestone_id: body.milestone_id,
        application_id: body.application_id,
        evidence_path: body.evidence_path ?? null,
        status: body.status ?? "submitted",
        reviewed_at: body.reviewed_at ?? null,
        updated_at: now,
      };
      milestoneProgressRows.push(row);
      return postgrestJson([row], headers, 201);
    }

    if (method === "PATCH") {
      const id = parseEq(url.searchParams.get("id"));
      const idx = milestoneProgressRows.findIndex((mp) => mp.id === id);
      if (idx === -1) return postgrestJson([], headers);
      const current = milestoneProgressRows[idx];
      if (
        auth.role !== "service_role" &&
        !isAssignedMentorForApp(auth.userId, current.application_id)
      ) {
        return globalThis.Response.json(
          { code: "42501", message: "Forbidden" },
          { status: 403 },
        );
      }
      const body = readJson(init);
      const updated = {
        ...current,
        ...body,
        updated_at: new Date().toISOString(),
      };
      milestoneProgressRows[idx] = updated;
      return postgrestJson([updated], headers);
    }
  }

  if (pathname === "/rest/v1/skill_evaluations") {
    if (method === "GET") {
      const visible =
        auth.role === "service_role"
          ? evaluationRows
          : auth.role === "authenticated"
            ? evaluationRows.filter((ev) => {
                const app = applicationRows.find(
                  (a) => a.id === ev.application_id,
                );
                if (!app) return false;
                return (
                  app.user_id === auth.userId ||
                  isPartnerProgramOwner(auth.userId, app.program_id)
                );
              })
            : [];
      const rows = applyCommonFilters(visible, url, ["id", "application_id"]);
      return postgrestJson(rows, headers);
    }

    if (method === "POST") {
      const body = readJson(init);
      const app = applicationRows.find((a) => a.id === body.application_id);
      if (!app) {
        return globalThis.Response.json(
          { code: "23503", message: "Application not found" },
          { status: 400 },
        );
      }
      const mentorId =
        auth.role === "service_role" ? body.mentor_id : auth.userId;
      if (
        auth.role !== "service_role" &&
        (!isAssignedMentorForApp(mentorId, app.id) || mentorId === app.user_id)
      ) {
        return globalThis.Response.json(
          {
            code: "42501",
            message: "Self-evaluation or unassigned mentor blocked",
          },
          { status: 403 },
        );
      }
      const row = {
        id: randomUUID(),
        application_id: body.application_id,
        mentor_id: mentorId,
        score: body.score,
        feedback: body.feedback ?? "",
        result: body.result,
        created_at: new Date().toISOString(),
      };
      evaluationRows.push(row);
      return postgrestJson([row], headers, 201);
    }
  }

  if (pathname === "/rest/v1/skill_validations") {
    if (method === "GET") {
      const visible =
        auth.role === "service_role"
          ? validationRows
          : auth.role === "authenticated"
            ? validationRows.filter((v) => {
                const ev = evaluationRows.find((e) => e.id === v.evaluation_id);
                const app = ev
                  ? applicationRows.find((a) => a.id === ev.application_id)
                  : null;
                if (!app) return false;
                return (
                  app.user_id === auth.userId ||
                  isPartnerProgramOwner(auth.userId, app.program_id)
                );
              })
            : [];
      const rows = applyCommonFilters(visible, url, [
        "id",
        "skill_id",
        "evaluation_id",
      ]);
      const withSkill = rows.map((r) => ({
        ...r,
        skill: fixtureSkills.find((s) => s.id === r.skill_id) ?? null,
      }));
      return postgrestJson(withSkill, headers);
    }

    if (method === "POST") {
      const body = readJson(init);
      const row = {
        id: randomUUID(),
        skill_id: body.skill_id,
        evaluation_id: body.evaluation_id,
        level: body.level ?? "dasar",
        status: "valid",
        validated_at: new Date().toISOString(),
      };
      validationRows.push(row);
      return postgrestJson([row], headers, 201);
    }
  }

  return null;
}
