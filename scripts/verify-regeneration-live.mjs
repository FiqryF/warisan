import assert from "node:assert/strict";
import { randomUUID, X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import process from "node:process";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";
import { regenerationPrograms } from "../supabase/seed/regeneration-preview.mjs";

const env = parseEnv(readFileSync(".env.local", "utf8"));
const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const serviceKey = env.SUPABASE_SECRET_KEY;
const projectRef = env.SUPABASE_PROJECT_REF;

assert.ok(
  supabaseUrl && anonKey && serviceKey && projectRef,
  "Missing Supabase Development env vars",
);

const expectedProject = "dodcgsuvunvkeihxmtmi";
assert.equal(
  projectRef,
  expectedProject,
  "Refusing to run against unexpected project ref",
);

// 1. Transactional SQL verification (ROLLBACK only)
const caRes = await globalThis.fetch(
  "https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt",
  { redirect: "error", signal: globalThis.AbortSignal.timeout(10000) },
);
assert.ok(caRes.ok, "Failed to download Supabase CA bundle");
const ca = await caRes.text();
const anchor = new X509Certificate(ca);
assert.ok(anchor.ca && anchor.verify(anchor.publicKey));
assert.equal(
  anchor.fingerprint256.replaceAll(":", "").toLowerCase(),
  "807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa",
);

const sqlClient = new pg.Client({
  host: "aws-0-ap-southeast-1.pooler.supabase.com",
  port: 5432,
  user: `postgres.${projectRef}`,
  database: "postgres",
  password: env.SUPABASE_DB_PASSWORD,
  ssl: { ca, rejectUnauthorized: true },
  connectionTimeoutMillis: 10000,
  query_timeout: 25000,
});

const sqlScript = readFileSync(
  "supabase/tests/verify-regeneration-development.sql",
  "utf8",
);
let sqlNotice = "";
sqlClient.on("notice", (msg) => {
  if (msg.message?.includes("PHASE_7_8_SQL_VERIFICATION_PASS")) {
    sqlNotice = msg.message;
  }
});

await sqlClient.connect();
try {
  await sqlClient.query(sqlScript);
} finally {
  await sqlClient.end();
}
assert.ok(
  sqlNotice.includes("PHASE_7_8_SQL_VERIFICATION_PASS"),
  "Transactional SQL verification did not emit pass notice",
);

// 2. Live PostgREST + Auth verification with temporary synthetic users (cleaned up 100% in finally)
const admin = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const anon = createClient(supabaseUrl, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const suffix = randomUUID().slice(0, 8);
const emailA = `warisan-p78-a-${suffix}@example.invalid`;
const emailB = `warisan-p78-b-${suffix}@example.invalid`;
const emailP = `warisan-p78-p-${suffix}@example.invalid`;
const password = `WarisanTemp!${suffix}9`;
const createdUserIds = [];
let cleanupError = null;

async function signInAs(email) {
  const client = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await client.auth.signInWithPassword({ email, password });
  assert.ifError(error);
  return client;
}

try {
  // 2a. Anon PostgREST check: 8 published programs, 8 verified demo partners, 8+ skills; applications blocked
  const { data: anonPrograms, error: anonProgErr } = await anon
    .from("programs")
    .select("id,title,status,type")
    .eq("type", "regeneration")
    .eq("status", "published");
  assert.ifError(anonProgErr);
  assert.equal(
    anonPrograms.length,
    8,
    "Expected 8 published regeneration programs via anon",
  );

  const { data: anonSkills, error: anonSkillsErr } = await anon
    .from("skills")
    .select("id,name");
  assert.ifError(anonSkillsErr);
  assert.ok(anonSkills.length >= 8, "Expected at least 8 skills via anon");

  const anonAppsRes = await anon.from("program_applications").select("id");
  assert.ok(
    Boolean(anonAppsRes.error) || (anonAppsRes.data?.length ?? 0) === 0,
    "Anon must not read program_applications",
  );

  // 2b. Create temporary User A, User B, and unrelated Partner P
  const created = await Promise.all(
    [
      [emailA, "Temp User P78 A"],
      [emailB, "Temp User P78 B"],
      [emailP, "Temp Partner P78"],
    ].map(async ([email, name]) => {
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: name },
      });
      assert.ifError(error);
      return data.user.id;
    }),
  );
  createdUserIds.push(...created);
  const [userAId, userBId, partnerPUserId] = createdUserIds;

  // Ensure active profile rows and make Partner P a verified unrelated partner
  await admin
    .from("profiles")
    .update({ account_status: "active", role: "user" })
    .in("id", [userAId, userBId]);
  await admin
    .from("profiles")
    .update({ account_status: "active", role: "partner" })
    .eq("id", partnerPUserId);

  const { error: pErr } = await admin.from("partners").insert({
    owner_id: partnerPUserId,
    name: `Mitra Uji Isolasi ${suffix}`,
    type: "mentor",
    description: "Temporary verification fixture",
    status: "verified",
  });
  assert.ifError(pErr);

  const clientA = await signInAs(emailA);
  const clientB = await signInAs(emailB);
  const clientP = await signInAs(emailP);

  const angklungProgramId = regenerationPrograms[0].id;

  // 2c. User A applies via authenticated PostgREST client (insert without RETURNING, then read via RLS)
  const { error: applyErr } = await clientA
    .from("program_applications")
    .insert({
      program_id: angklungProgramId,
      user_id: userAId,
      motivation: "Motivasi uji live PostgREST Phase 7.8.",
    });
  assert.ifError(applyErr);

  const { data: insertedApp, error: fetchAppErr } = await clientA
    .from("program_applications")
    .select("id,status")
    .eq("program_id", angklungProgramId)
    .eq("user_id", userAId)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();
  assert.ifError(fetchAppErr);
  assert.equal(insertedApp.status, "submitted");
  const tempAppId = insertedApp.id;

  // 2d. Duplicate active application MUST fail with 23505
  const { error: dupErr } = await clientA.from("program_applications").insert({
    program_id: angklungProgramId,
    user_id: userAId,
    motivation: "Duplikat live harus ditolak.",
  });
  assert.ok(dupErr?.code === "23505", "Duplicate active apply must fail 23505");

  // 2e. User B MUST NOT see User A's application via PostgREST RLS
  const { data: bApps, error: bErr } = await clientB
    .from("program_applications")
    .select("id")
    .eq("id", tempAppId);
  assert.ifError(bErr);
  assert.equal(bApps.length, 0, "User B must not see User A's application");

  // 2f. Unrelated Partner P MUST NOT see or update Angklung application
  const { data: pApps, error: pAppsErr } = await clientP
    .from("program_applications")
    .select("id")
    .eq("id", tempAppId);
  assert.ifError(pAppsErr);
  assert.equal(
    pApps.length,
    0,
    "Unrelated partner must not see foreign program application",
  );

  const { data: pUpdate } = await clientP
    .from("program_applications")
    .update({ status: "under_review" })
    .eq("id", tempAppId)
    .select("id");
  assert.equal(
    pUpdate?.length ?? 0,
    0,
    "Unrelated partner must not update foreign application",
  );

  // 2g. User A withdraws own application via authenticated PostgREST client
  const { data: withdrawn, error: withdrawErr } = await clientA
    .from("program_applications")
    .update({ status: "withdrawn" })
    .eq("id", tempAppId)
    .select("id,status")
    .single();
  assert.ifError(withdrawErr);
  assert.equal(withdrawn.status, "withdrawn");
} finally {
  // 100% deterministic cleanup of ONLY temporary Phase 7.8 test fixtures via TLS-pinned pg
  const cleanupClient = new pg.Client({
    host: "aws-0-ap-southeast-1.pooler.supabase.com",
    port: 5432,
    user: `postgres.${projectRef}`,
    database: "postgres",
    password: env.SUPABASE_DB_PASSWORD,
    ssl: { ca, rejectUnauthorized: true },
    connectionTimeoutMillis: 10000,
    query_timeout: 20000,
  });
  await cleanupClient.connect();
  try {
    await cleanupClient.query("BEGIN");
    const { rows: tempUsers } = await cleanupClient.query(
      "SELECT id FROM auth.users WHERE email LIKE 'warisan-p78-%@example.invalid'",
    );
    const ids = [
      ...new Set([...createdUserIds, ...tempUsers.map((r) => r.id)]),
    ];
    if (ids.length > 0) {
      await cleanupClient.query(
        "DELETE FROM public.program_applications WHERE user_id = ANY($1::uuid[])",
        [ids],
      );
      await cleanupClient.query(
        "DELETE FROM public.partners WHERE owner_id = ANY($1::uuid[])",
        [ids],
      );
      await cleanupClient.query(
        "DELETE FROM public.profiles WHERE id = ANY($1::uuid[])",
        [ids],
      );
      await cleanupClient.query(
        "DELETE FROM auth.users WHERE id = ANY($1::uuid[])",
        [ids],
      );
    }
    await cleanupClient.query("COMMIT");
  } catch (err) {
    await cleanupClient.query("ROLLBACK");
    cleanupError = err;
  } finally {
    await cleanupClient.end();
  }
}
if (cleanupError) throw cleanupError;

// 3. Final post-cleanup baseline verification
const [progCount, msCount, cultCount, courseCount, leftoverApps] =
  await Promise.all([
    admin
      .from("programs")
      .select("id", { count: "exact", head: true })
      .eq("type", "regeneration")
      .eq("status", "published"),
    admin
      .from("program_milestones")
      .select("id", { count: "exact", head: true }),
    admin
      .from("cultures")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    admin
      .from("courses")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    admin
      .from("program_applications")
      .select("id", { count: "exact", head: true }),
  ]);

assert.equal(progCount.count, 8, "Expected 8 retained regeneration programs");
assert.ok(msCount.count >= 56, "Expected at least 56 retained milestones");
assert.ok(
  cultCount.count >= 20,
  "Expected at least 20 retained published cultures",
);
assert.equal(courseCount.count, 4, "Expected 4 retained published courses");
assert.equal(
  leftoverApps.count,
  0,
  "Expected 0 leftover temporary applications",
);

process.stdout.write(
  `${JSON.stringify(
    {
      status: "PASS",
      project_ref: projectRef,
      sql_rollback_verification: "PASS",
      postgrest_live_verification: "PASS",
      cleanup_verified: true,
      retained_baseline: {
        published_regeneration_programs: progCount.count,
        milestones: msCount.count,
        published_cultures: cultCount.count,
        published_courses: courseCount.count,
        temporary_applications_remaining: leftoverApps.count,
      },
    },
    null,
    2,
  )}\n`,
);
process.exit(0);
