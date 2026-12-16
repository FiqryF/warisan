import assert from "node:assert/strict";
import { randomUUID, X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import process from "node:process";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";
import { learningCourses } from "../supabase/seed/learning-preview.mjs";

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

// 1. Run transactional SQL verification (ROLLBACK only)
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
  query_timeout: 20000,
});

const sqlScript = readFileSync(
  "supabase/tests/verify-learning-development.sql",
  "utf8",
);
let sqlNotice = "";
sqlClient.on("notice", (msg) => {
  if (msg.message?.includes("PHASE_7_7_SQL_VERIFICATION_PASS")) {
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
  sqlNotice.includes("PHASE_7_7_SQL_VERIFICATION_PASS"),
  "Transactional SQL verification did not emit pass notice",
);

// 2. Live PostgREST + Auth verification with 2 temporary synthetic users (cleaned up in finally)
const admin = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const anon = createClient(supabaseUrl, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const suffix = randomUUID().slice(0, 8);
const emailA = `warisan-p77-a-${suffix}@example.invalid`;
const emailB = `warisan-p77-b-${suffix}@example.invalid`;
const password = `WarisanTemp!${suffix}9`;
const createdUserIds = [];

try {
  // 2a. Anon PostgREST check: 4 published courses & 36 lessons visible, quizzes/progress hidden
  const { data: anonCourses, error: anonCoursesErr } = await anon
    .from("courses")
    .select("id,title,status")
    .eq("status", "published");
  assert.ifError(anonCoursesErr);
  assert.equal(
    anonCourses.length,
    4,
    "Expected 4 published courses via anon PostgREST",
  );

  const { data: anonLessons, error: anonLessonsErr } = await anon
    .from("lessons")
    .select("id,status")
    .eq("status", "published");
  assert.ifError(anonLessonsErr);
  assert.equal(
    anonLessons.length,
    36,
    "Expected 36 published lessons via anon PostgREST",
  );

  const anonQuizzesRes = await anon.from("quizzes").select("id");
  assert.ok(
    Boolean(anonQuizzesRes.error) || (anonQuizzesRes.data?.length ?? 0) === 0,
    "Anon must not read quizzes",
  );

  // 2b. Create temporary synthetic users A and B
  const { data: userAData, error: createAErr } =
    await admin.auth.admin.createUser({
      email: emailA,
      password,
      email_confirm: true,
      user_metadata: { full_name: "Uji Sintetis P77 A" },
    });
  assert.ifError(createAErr);
  createdUserIds.push(userAData.user.id);

  const { data: userBData, error: createBErr } =
    await admin.auth.admin.createUser({
      email: emailB,
      password,
      email_confirm: true,
      user_metadata: { full_name: "Uji Sintetis P77 B" },
    });
  assert.ifError(createBErr);
  createdUserIds.push(userBData.user.id);

  // Sign in both users via real Supabase Auth
  const clientA = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const signInA = await clientA.auth.signInWithPassword({
    email: emailA,
    password,
  });
  assert.ifError(signInA.error);

  const clientB = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const signInB = await clientB.auth.signInWithPassword({
    email: emailB,
    password,
  });
  assert.ifError(signInB.error);

  // 2c. Authenticated User A CANNOT select quizzes.questions directly via PostgREST
  const leakAttempt = await clientA
    .from("quizzes")
    .select("id,questions")
    .limit(1);
  assert.ok(
    Boolean(leakAttempt.error),
    "SECURITY VIOLATION: authenticated client read quizzes.questions!",
  );

  // Authenticated User A CAN read quiz metadata (id, lesson_id, version, passing_score)
  const metaAttempt = await clientA
    .from("quizzes")
    .select("id,lesson_id,version,passing_score,status")
    .eq("status", "published");
  assert.ifError(metaAttempt.error);
  assert.equal(metaAttempt.data.length, 36);

  // Authenticated User A CANNOT insert quiz_attempts directly
  const lesson1 = learningCourses[0].units[0].lessons[0];
  const directInsertAttempt = await clientA.from("quiz_attempts").insert({
    user_id: userAData.user.id,
    quiz_id: lesson1.quiz_id,
    quiz_version: 1,
    answers: {},
    score: 100,
    completed_at: new Date().toISOString(),
  });
  assert.ok(
    Boolean(directInsertAttempt.error),
    "SECURITY VIOLATION: authenticated client inserted into quiz_attempts!",
  );

  // 2d. User A records own learning_progress; service role records quiz_attempt + completed progress
  const { error: progErr } = await clientA.from("learning_progress").insert({
    user_id: userAData.user.id,
    lesson_id: lesson1.id,
    status: "in_progress",
    completed_at: null,
  });
  assert.ifError(progErr);

  const nowIso = new Date().toISOString();
  const { data: insertedAttempt, error: attemptErr } = await admin
    .from("quiz_attempts")
    .insert({
      user_id: userAData.user.id,
      quiz_id: lesson1.quiz_id,
      quiz_version: 1,
      answers: { idempotency_key: `live-verify-${suffix}`, submitted: [] },
      score: 100,
      completed_at: nowIso,
    })
    .select("id,quiz_version,score,quiz_snapshot")
    .single();
  assert.ifError(attemptErr);
  assert.ok(
    insertedAttempt.quiz_snapshot,
    "Trigger must populate quiz_snapshot",
  );

  const { error: completeErr } = await admin
    .from("learning_progress")
    .update({ status: "completed", completed_at: nowIso })
    .eq("user_id", userAData.user.id)
    .eq("lesson_id", lesson1.id);
  assert.ifError(completeErr);

  // 2e. User A reads own progress & attempt; User B MUST see 0 rows (cross-user isolation!)
  const { data: progA, error: progAErr } = await clientA
    .from("learning_progress")
    .select("lesson_id,status");
  assert.ifError(progAErr);
  assert.equal(progA.length, 1);
  assert.equal(progA[0].status, "completed");

  const { data: attA, error: attAErr } = await clientA
    .from("quiz_attempts")
    .select("id,score");
  assert.ifError(attAErr);
  assert.equal(attA.length, 1);

  const { data: progB, error: progBErr } = await clientB
    .from("learning_progress")
    .select("lesson_id,status");
  assert.ifError(progBErr);
  assert.equal(
    progB.length,
    0,
    "Cross-user isolation failed on learning_progress",
  );

  const { data: attB, error: attBErr } = await clientB
    .from("quiz_attempts")
    .select("id,score");
  assert.ifError(attBErr);
  assert.equal(attB.length, 0, "Cross-user isolation failed on quiz_attempts");

  process.stdout.write(
    JSON.stringify(
      {
        status: "PASS",
        project: projectRef,
        sql_rollback_verification: sqlNotice,
        postgrest_anon: { courses: 4, lessons: 36, quizzes_hidden: true },
        postgrest_authenticated: {
          quizzes_questions_blocked: true,
          quiz_attempts_insert_blocked: true,
          quiz_metadata_rows: 36,
          user_a_progress_persisted: true,
          user_a_attempt_snapshot_populated: true,
          user_b_isolated: true,
        },
      },
      null,
      2,
    ) + "\n",
  );
} finally {
  // 3. Clean up ONLY temporary synthetic test fixtures via Postgres (respecting FK order & never touching real users)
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
  let removedUsers = 0;
  try {
    const syntheticUsers = await cleanupClient.query(
      "SELECT id FROM auth.users WHERE email LIKE 'warisan-p77-%@example.invalid'",
    );
    const ids = syntheticUsers.rows.map((row) => row.id);
    if (ids.length > 0) {
      await cleanupClient.query(
        "DELETE FROM public.quiz_attempts WHERE user_id = ANY($1::uuid[])",
        [ids],
      );
      await cleanupClient.query(
        "DELETE FROM public.learning_progress WHERE user_id = ANY($1::uuid[])",
        [ids],
      );
      await cleanupClient.query(
        "DELETE FROM public.profiles WHERE id = ANY($1::uuid[])",
        [ids],
      );
      const deleted = await cleanupClient.query(
        "DELETE FROM auth.users WHERE id = ANY($1::uuid[])",
        [ids],
      );
      removedUsers = deleted.rowCount ?? 0;
    }

    const check = await cleanupClient.query(`
      SELECT
        (SELECT count(*)::int FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE') AS public_tables,
        (SELECT count(*)::int FROM pg_policies WHERE schemaname = 'public') AS public_rls_policies,
        (SELECT count(*)::int FROM storage.buckets) AS storage_buckets,
        (SELECT count(*)::int FROM auth.users WHERE email LIKE 'warisan-p77-%@example.invalid') AS remaining_synthetic_users,
        (SELECT count(*)::int FROM public.learning_progress lp JOIN auth.users u ON u.id = lp.user_id WHERE u.email LIKE 'warisan-p77-%@example.invalid') AS remaining_progress,
        (SELECT count(*)::int FROM public.quiz_attempts qa JOIN auth.users u ON u.id = qa.user_id WHERE u.email LIKE 'warisan-p77-%@example.invalid') AS remaining_attempts,
        (SELECT count(*)::int FROM public.courses WHERE status = 'published') AS intact_courses,
        (SELECT count(*)::int FROM public.lessons WHERE status = 'published') AS intact_lessons,
        (SELECT count(*)::int FROM public.quizzes WHERE status = 'published') AS intact_quizzes,
        (SELECT count(*)::int FROM public.cultures WHERE status = 'published') AS intact_cultures
    `);
    const row = check.rows[0];
    assert.equal(
      row.public_tables,
      35,
      "Expected 35 public application tables",
    );
    assert.equal(
      row.public_rls_policies,
      67,
      "Expected 67 public RLS policies",
    );
    assert.equal(row.storage_buckets, 12, "Expected 12 storage buckets");
    assert.equal(
      row.remaining_synthetic_users,
      0,
      "Synthetic users not cleaned up",
    );
    assert.equal(
      row.remaining_progress,
      0,
      "Synthetic learning_progress not cleaned up",
    );
    assert.equal(
      row.remaining_attempts,
      0,
      "Synthetic quiz_attempts not cleaned up",
    );
    assert.equal(row.intact_courses, 4, "Curated courses must remain intact");
    assert.equal(row.intact_lessons, 36, "Curated lessons must remain intact");
    assert.equal(row.intact_quizzes, 36, "Curated quizzes must remain intact");
    assert.equal(
      row.intact_cultures,
      20,
      "Curated cultures must remain intact",
    );
    process.stdout.write(
      JSON.stringify({
        cleanup: "PASS",
        removed_synthetic_users: removedUsers,
        ...row,
      }) + "\n",
    );
  } finally {
    await cleanupClient.end();
  }
}
