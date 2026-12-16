import assert from "node:assert/strict";
import { X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import process from "node:process";
import { parseEnv } from "node:util";
import { URL } from "node:url";
import pg from "pg";
import { workshopPreviewsSeed } from "../supabase/seed/workshop-preview.mjs";
import {
  encodeWorkshopDescription,
  validateWorkshopPreview,
} from "../supabase/seed/validate-workshop-preview.mjs";

const mode = process.argv[2];
assert.ok(
  process.argv.length === 3 &&
    ["--validate", "--preflight", "--apply-development"].includes(mode),
  "Choose --validate, --preflight or --apply-development",
);

const summary = validateWorkshopPreview(workshopPreviewsSeed);
if (mode === "--validate") {
  process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
  process.exit(0);
}

async function runSequentially(items, fn) {
  return items.reduce(
    (chain, item) => chain.then(() => fn(item)),
    Promise.resolve(),
  );
}

async function ensureParentCultureAndPartner(client, workshop) {
  const cultureCheck = await client.query(
    "SELECT id, status FROM public.cultures WHERE id = $1",
    [workshop.culture_id],
  );
  const partnerCheck = await client.query(
    "SELECT id, status FROM public.partners WHERE id = $1",
    [workshop.partner_id],
  );
  assert.equal(
    cultureCheck.rowCount,
    1,
    `Missing parent culture ${workshop.culture_id} for ${workshop.slug}`,
  );
  assert.equal(cultureCheck.rows[0].status, "published");
  assert.equal(
    partnerCheck.rowCount,
    1,
    `Missing existing demo partner ${workshop.partner_id} for ${workshop.slug}`,
  );
  assert.equal(partnerCheck.rows[0].status, "verified");
}

async function ensureWorkshopProgram(client, workshop, stats) {
  const programDesc = encodeWorkshopDescription(workshop.summary, {
    slug: workshop.slug,
    category: workshop.category,
    region: workshop.region,
    duration_hours: workshop.duration_hours,
    price: workshop.price,
    demo_label: workshop.demo_label,
    payment_notice: workshop.payment_notice,
    photo: workshop.photo,
    photo_alt: workshop.photo_alt,
    activities: workshop.activities,
    requirements: workshop.requirements,
    expected_outcome: workshop.expected_outcome,
    safety_note: workshop.safety_note,
    sources: workshop.sources,
  });

  const existing = await client.query(
    "SELECT id, culture_id, partner_id, type, title, description, capacity, status FROM public.programs WHERE id = $1",
    [workshop.id],
  );
  if (!existing.rowCount) {
    await client.query(
      `INSERT INTO public.programs (id, culture_id, partner_id, type, title, description, capacity, status)
       VALUES ($1, $2, $3, 'experience', $4, $5, $6, 'draft')`,
      [
        workshop.id,
        workshop.culture_id,
        workshop.partner_id,
        workshop.title,
        programDesc,
        workshop.capacity_per_session,
      ],
    );
    await client.query(
      "UPDATE public.programs SET status = 'pending_review' WHERE id = $1",
      [workshop.id],
    );
    await client.query(
      "UPDATE public.programs SET status = 'published' WHERE id = $1",
      [workshop.id],
    );
    stats.inserted.push({ table: "programs", id: workshop.id });
  } else {
    const prior = existing.rows[0];
    assert.equal(prior.status, "published");
    assert.equal(prior.type, "experience");
    assert.equal(prior.culture_id, workshop.culture_id);
    assert.equal(prior.partner_id, workshop.partner_id);
    assert.equal(prior.title, workshop.title);
    assert.equal(prior.description, programDesc);
    stats.unchanged.push({ table: "programs", id: workshop.id });
  }
}

async function ensureWorkshopSession(client, programId, session, stats) {
  const existing = await client.query(
    "SELECT id, program_id, capacity, price FROM public.program_sessions WHERE id = $1",
    [session.id],
  );
  if (!existing.rowCount) {
    await client.query(
      `INSERT INTO public.program_sessions (
        id, program_id, starts_at, ends_at, capacity, price,
        location_name, province, city, latitude, longitude, location_visibility
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NULL, NULL, $10)`,
      [
        session.id,
        programId,
        session.starts_at,
        session.ends_at,
        session.capacity,
        session.price,
        session.location_name,
        session.province,
        session.city,
        session.location_visibility,
      ],
    );
    stats.inserted.push({ table: "program_sessions", id: session.id });
  } else {
    const prior = existing.rows[0];
    assert.equal(prior.program_id, programId);
    assert.equal(Number(prior.capacity), session.capacity);
    assert.equal(Number(prior.price), session.price);
    stats.unchanged.push({ table: "program_sessions", id: session.id });
  }
}

async function seedWorkshopTree(client, workshop, stats) {
  await ensureParentCultureAndPartner(client, workshop);
  await ensureWorkshopProgram(client, workshop, stats);
  await runSequentially(workshop.sessions, (session) =>
    ensureWorkshopSession(client, workshop.id, session, stats),
  );
}

const project = "dodcgsuvunvkeihxmtmi";
const env = parseEnv(readFileSync(".env.local", "utf8"));
assert.equal(env.SUPABASE_PROJECT_REF, project);
assert.equal(
  new URL(env.NEXT_PUBLIC_SUPABASE_URL ?? "").href,
  `https://${project}.supabase.co/`,
);
assert.ok(
  env.SUPABASE_DB_PASSWORD,
  "Development database tooling credential is required",
);

const response = await globalThis.fetch(
  "https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt",
  { redirect: "error", signal: globalThis.AbortSignal.timeout(10000) },
);
assert.ok(response.ok, "Failed to fetch pinned Supabase CA bundle");
const ca = await response.text();
const anchor = new X509Certificate(ca);
assert.ok(anchor.ca && anchor.verify(anchor.publicKey));
assert.equal(
  anchor.fingerprint256.replaceAll(":", "").toLowerCase(),
  "807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa",
);

const client = new pg.Client({
  host: "aws-0-ap-southeast-1.pooler.supabase.com",
  port: 5432,
  user: `postgres.${project}`,
  database: "postgres",
  password: env.SUPABASE_DB_PASSWORD,
  ssl: { ca, rejectUnauthorized: true },
  connectionTimeoutMillis: 10000,
  query_timeout: 25000,
});

const inserted = [];
const unchanged = [];

await client.connect();
try {
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(790012)");

  const before = await client.query(`
    SELECT
      (SELECT count(*)::int FROM public.cultures WHERE status = 'published') AS cultures,
      (SELECT count(*)::int FROM public.courses WHERE status = 'published') AS courses,
      (SELECT count(*)::int FROM public.programs WHERE type = 'regeneration' AND status = 'published') AS regeneration_programs,
      (SELECT count(*)::int FROM public.programs WHERE type = 'experience' AND status = 'published') AS workshops,
      (SELECT count(*)::int FROM public.program_sessions ps JOIN public.programs p ON p.id = ps.program_id WHERE p.type = 'experience' AND p.status = 'published') AS workshop_sessions
  `);

  await runSequentially(workshopPreviewsSeed, (workshop) =>
    seedWorkshopTree(client, workshop, { inserted, unchanged }),
  );

  const after = await client.query(`
    SELECT
      (SELECT count(*)::int FROM public.cultures WHERE status = 'published') AS cultures,
      (SELECT count(*)::int FROM public.courses WHERE status = 'published') AS courses,
      (SELECT count(*)::int FROM public.programs WHERE type = 'regeneration' AND status = 'published') AS regeneration_programs,
      (SELECT count(*)::int FROM public.programs WHERE type = 'experience' AND status = 'published') AS workshops,
      (SELECT count(*)::int FROM public.program_sessions ps JOIN public.programs p ON p.id = ps.program_id WHERE p.type = 'experience' AND p.status = 'published') AS workshop_sessions
  `);

  assert.equal(after.rows[0].cultures, 20, "Published cultures must remain 20");
  assert.equal(after.rows[0].courses, 4, "Published courses must remain 4");
  assert.equal(
    after.rows[0].regeneration_programs,
    8,
    "Published regeneration programs must remain 8",
  );
  assert.equal(after.rows[0].workshops, 8, "Expected 8 published workshops");
  assert.equal(
    after.rows[0].workshop_sessions,
    16,
    "Expected 16 workshop sessions",
  );

  if (mode === "--preflight") {
    await client.query("ROLLBACK");
  } else {
    await client.query("COMMIT");
  }

  process.stdout.write(
    JSON.stringify(
      {
        mode,
        project,
        committed: mode === "--apply-development",
        before: before.rows[0],
        after: after.rows[0],
        inserted_rows: inserted.length,
        unchanged_rows: unchanged.length,
        summary,
      },
      null,
      2,
    ) + "\n",
  );
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
