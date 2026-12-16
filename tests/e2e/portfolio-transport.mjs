import { Buffer } from "node:buffer";
import { randomUUID } from "node:crypto";
import { records as culturePreviewRecords } from "../../supabase/seed/culture-preview.mjs";
import { previewId } from "../../supabase/seed/validate-culture-preview.mjs";
import { regenerationPrograms } from "../../supabase/seed/regeneration-preview.mjs";

const fixtureCulturesById = new Map(
  culturePreviewRecords.map((item) => {
    const id = previewId("culture", item.slug);
    return [id, { id, slug: item.slug, name: item.name }];
  }),
);

const applicantUid = "5e0a1b2c-1cf6-45ae-bdd0-215d6eb452f4";
const applicant2Uid = "6f1b2c3d-2d07-46bf-aee1-326e7fc56305";
const angklungProgram = regenerationPrograms[0];

const profilesStore = new Map([
  [
    applicantUid,
    {
      id: applicantUid,
      full_name: "Siti Calon Pewaris",
      bio: null,
      portfolio_visibility: "private",
      privacy_settings: {},
      account_status: "active",
      role: "user",
    },
  ],
  [
    applicant2Uid,
    {
      id: applicant2Uid,
      full_name: "Dedi Peserta Lain",
      bio: null,
      portfolio_visibility: "private",
      privacy_settings: {},
      account_status: "active",
      role: "user",
    },
  ],
]);

const portfolioItems = new Map();
const storageObjects = new Set();

const TINY_PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2m8AAAAASUVORK5CYII=";

function json(body, status = 200) {
  return globalThis.Response.json(body, { status });
}

function readJsonBody(init) {
  const body = init?.body;
  if (body == null) return {};
  return JSON.parse(
    typeof body === "string" ? body : Buffer.from(body).toString("utf8"),
  );
}

function parseEq(val) {
  return val?.startsWith("eq.") ? val.slice(3) : null;
}

function parseIn(val) {
  if (!val || !val.startsWith("in.(") || !val.endsWith(")")) return null;
  return val
    .slice(4, -1)
    .split(",")
    .map((s) => s.trim().replaceAll('"', ""))
    .filter(Boolean);
}

function isSingle(input, init) {
  const headers = new globalThis.Headers(
    init?.headers ??
      (input instanceof globalThis.Request ? input.headers : undefined),
  );
  return (headers.get("accept") ?? "").includes("vnd.pgrst.object+json");
}

function formatRows(rows, single) {
  if (!single) return json(rows);
  if (rows.length === 0) return json(null, 200);
  return json(rows[0]);
}

function handlePortfolioItemsRest(url, method, init, single) {
  if (method === "POST") {
    const body = readJsonBody(init);
    const id = randomUUID();
    const now = new Date().toISOString();
    const row = {
      id,
      user_id: body.user_id,
      culture_id: body.culture_id,
      title: body.title,
      description: body.description ?? null,
      media_path: body.media_path ?? null,
      visibility: body.visibility ?? "private",
      created_at: now,
      updated_at: now,
    };
    portfolioItems.set(id, row);
    return formatRows([row], single);
  }

  const idEq = parseEq(url.searchParams.get("id"));
  const userEq = parseEq(url.searchParams.get("user_id"));
  const visEq = parseEq(url.searchParams.get("visibility"));
  const idIn = parseIn(url.searchParams.get("id"));
  const mediaEq = parseEq(url.searchParams.get("media_path"));

  if (method === "PATCH") {
    const patch = readJsonBody(init);
    const target = idEq ? portfolioItems.get(idEq) : null;
    if (!target || (userEq && target.user_id !== userEq)) {
      return json([], 200);
    }
    Object.assign(target, patch, { updated_at: new Date().toISOString() });
    return formatRows([target], single);
  }

  if (method === "DELETE") {
    const target = idEq ? portfolioItems.get(idEq) : null;
    if (target && (!userEq || target.user_id === userEq)) {
      portfolioItems.delete(target.id);
    }
    return new globalThis.Response(null, { status: 204 });
  }

  let rows = Array.from(portfolioItems.values());
  if (idEq) rows = rows.filter((r) => r.id === idEq);
  if (idIn) {
    const set = new Set(idIn);
    rows = rows.filter((r) => set.has(r.id));
  }
  if (userEq) rows = rows.filter((r) => r.user_id === userEq);
  if (visEq) rows = rows.filter((r) => r.visibility === visEq);
  if (mediaEq) rows = rows.filter((r) => r.media_path === mediaEq);
  rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  return formatRows(rows, single);
}

function handleStorageFixture(url, method, init) {
  const { pathname } = url;
  if (
    pathname.startsWith("/storage/v1/object/upload/sign/portfolio-media/") &&
    method === "POST"
  ) {
    const objectPath = pathname.slice(
      "/storage/v1/object/upload/sign/portfolio-media/".length,
    );
    const token = `fixture-tok-${randomUUID().slice(0, 8)}`;
    return json({
      url: `/object/upload/sign/portfolio-media/${objectPath}?token=${token}`,
      token,
    });
  }
  if (
    pathname.startsWith("/storage/v1/object/upload/sign/portfolio-media/") &&
    method === "PUT"
  ) {
    const objectPath = pathname.slice(
      "/storage/v1/object/upload/sign/portfolio-media/".length,
    );
    storageObjects.add(objectPath);
    return json({ Key: `portfolio-media/${objectPath}` });
  }
  if (
    pathname.startsWith("/storage/v1/object/sign/portfolio-media/") &&
    method === "POST"
  ) {
    return json({ signedURL: TINY_PNG_DATA_URL });
  }
  if (
    pathname === "/storage/v1/object/portfolio-media" &&
    method === "DELETE"
  ) {
    const body = readJsonBody(init);
    for (const p of body.prefixes ?? []) {
      storageObjects.delete(p);
    }
    return json([]);
  }
  return null;
}

export function portfolioFixture(url, input, init) {
  const { pathname } = url;
  const method = (init?.method ?? "GET").toUpperCase();
  const single = isSingle(input, init);

  const storageRes = handleStorageFixture(url, method, init);
  if (storageRes) return storageRes;

  if (pathname === "/rest/v1/cultures") {
    const idEq = parseEq(url.searchParams.get("id"));
    if (idEq) {
      const found = fixtureCulturesById.get(idEq);
      return formatRows(found ? [found] : [], single);
    }
  }

  if (pathname === "/rest/v1/portfolio_items") {
    return handlePortfolioItemsRest(url, method, init, single);
  }

  if (pathname === "/rest/v1/profiles") {
    const idEq = parseEq(url.searchParams.get("id"));
    if (method === "PATCH" && idEq && profilesStore.has(idEq)) {
      const patch = readJsonBody(init);
      const prof = profilesStore.get(idEq);
      Object.assign(prof, patch);
      return formatRows([prof], single);
    }
    if (method === "GET" && idEq && profilesStore.has(idEq)) {
      return formatRows([profilesStore.get(idEq)], single);
    }
    return null;
  }

  // Provide authoritative demo skill validation for applicantUid if regeneration fixture hasn't created one yet
  if (pathname === "/rest/v1/skills") {
    const skillRows = regenerationPrograms.map((p) => ({
      id: p.skill.id,
      culture_id: p.culture_id,
      name: p.skill.name,
      description: p.skill.description,
    }));
    const idIn = parseIn(url.searchParams.get("id"));
    if (idIn) {
      const set = new Set(idIn);
      return formatRows(
        skillRows.filter((s) => set.has(s.id)),
        single,
      );
    }
    return formatRows(skillRows, single);
  }

  if (
    pathname === "/rest/v1/milestone_progress" &&
    url.searchParams.has("evidence_path")
  ) {
    return formatRows([], single);
  }

  // Provide one verified skill fixture specifically when querying skill_validations for applicantUid's completed evaluation
  if (pathname === "/rest/v1/skill_validations") {
    const evalIn = parseIn(url.searchParams.get("evaluation_id"));
    if (evalIn && evalIn.includes("00000000-0000-4000-8000-00000000e710")) {
      return formatRows(
        [
          {
            id: "00000000-0000-4000-8000-00000000v710",
            evaluation_id: "00000000-0000-4000-8000-00000000e710",
            skill_id: angklungProgram.skill.id,
            level: "dasar",
            status: "valid",
            validated_at: "2026-12-16T08:00:00Z",
          },
        ],
        single,
      );
    }
    return null;
  }

  return null;
}
