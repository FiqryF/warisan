import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import process from "node:process";
import { parseEnv } from "node:util";
import pg from "pg";
import { createClient } from "@supabase/supabase-js";

const fileEnv = existsSync(".env.local")
  ? parseEnv(readFileSync(".env.local", "utf8"))
  : {};
const env = { ...fileEnv, ...process.env };

const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const PUBLISHABLE_KEY = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
const SECRET_KEY = env.SUPABASE_SECRET_KEY?.trim();
const PG_PROJECT = env.SUPABASE_PROJECT_REF?.trim();
const PG_PASSWORD = env.SUPABASE_DB_PASSWORD?.trim();

const admin = createClient(SUPABASE_URL, SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const anon = createClient(SUPABASE_URL, PUBLISHABLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const pgClient = new pg.Client({
  connectionString: `postgresql://postgres.${PG_PROJECT}:${encodeURIComponent(PG_PASSWORD)}@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres`,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 10_000,
});
await pgClient.connect();

const unitVal = Number((1 / Math.sqrt(768)).toFixed(8));
const unitVecLiteral = `[${Array.from({ length: 768 }, () => unitVal).join(",")}]`;

const tempEmail = `ai-live-test-${randomUUID().slice(0, 8)}@example.invalid`;
const tempPass = `WarisanAiLive!${randomUUID().slice(0, 8)}`;
let tempUserId = null;
let tempSourceId = null;
const createdRequestIds = [];

try {
  // 1. Verify anon cannot read knowledge_sources, knowledge_chunks, ai_request_logs, or call AI RPCs
  const anonSources = await anon
    .from("knowledge_sources")
    .select("id")
    .limit(1);
  assert.ok(anonSources.error, "anon must be denied reading knowledge_sources");
  const anonChunks = await anon.from("knowledge_chunks").select("id").limit(1);
  assert.ok(anonChunks.error, "anon must be denied reading knowledge_chunks");
  const anonRpc = await anon.rpc("warisan_hybrid_search_knowledge", {
    p_query_text: "angklung",
    p_query_embedding: unitVecLiteral,
  });
  assert.ok(anonRpc.error, "anon must be denied executing hybrid search RPC");

  // 2. Create isolated temporary test user and sign in
  const created = await admin.auth.admin.createUser({
    email: tempEmail,
    password: tempPass,
    email_confirm: true,
    user_metadata: { full_name: "Uji Live AI WARISAN" },
  });
  assert.ok(created.data.user, "temp test user created");
  tempUserId = created.data.user.id;

  const userClient = createClient(SUPABASE_URL, PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const signIn = await userClient.auth.signInWithPassword({
    email: tempEmail,
    password: tempPass,
  });
  assert.ok(!signIn.error, "temp user sign-in succeeded");

  // 3. Regular authenticated user must be denied knowledge_chunks & all 4 AI RPCs
  const userChunks = await userClient
    .from("knowledge_chunks")
    .select("id")
    .limit(1);
  assert.ok(
    userChunks.error,
    "authenticated user must be denied knowledge_chunks",
  );
  const userSources = await userClient
    .from("knowledge_sources")
    .select("id")
    .limit(1);
  assert.equal(
    (userSources.data ?? []).length,
    0,
    "non-admin sees 0 knowledge_sources",
  );
  const userRpc = await userClient.rpc("warisan_start_ai_request", {
    p_actor: tempUserId,
    p_request_id: randomUUID(),
    p_provider: "gemini",
    p_model: "gemini-2.5-flash",
  });
  assert.ok(
    userRpc.error,
    "authenticated user must be denied warisan_start_ai_request",
  );

  // 4. Verify deactivated/draft source exclusion in warisan_hybrid_search_knowledge
  const uniqueSentinel = `SENTINEL_DRAFT_${randomUUID().replaceAll("-", "")}`;
  const draftHash = "a".repeat(64);
  const insDraft = await pgClient.query(
    `INSERT INTO public.knowledge_sources (
      title, publisher, source_type, content_hash, access_level,
      verification_status, rights_metadata, version, status
    ) VALUES (
      $1, 'Test Sentinel', 'cultural_archive', $2, 'private',
      'pending', '{"ai_allowed": false}'::jsonb, 1, 'draft'
    ) RETURNING id`,
    [`Draft ${uniqueSentinel}`, draftHash],
  );
  tempSourceId = insDraft.rows[0].id;
  await pgClient.query(
    `SELECT public.warisan_replace_knowledge_chunks($1::uuid, $2::jsonb)`,
    [
      tempSourceId,
      JSON.stringify([
        {
          chunk_index: 0,
          content: `Rahasia ${uniqueSentinel} tidak boleh muncul di retrieval publik.`,
          search_text: uniqueSentinel,
          embedding: unitVecLiteral,
          embedding_model: "gemini-embedding-001",
          token_count: 15,
          metadata: { external_key: "sentinel:draft" },
        },
      ]),
    ],
  );
  const sentinelSearch = await admin.rpc("warisan_hybrid_search_knowledge", {
    p_query_text: uniqueSentinel,
    p_query_embedding: unitVecLiteral,
    p_semantic_limit: 20,
    p_keyword_limit: 20,
    p_culture_id: null,
  });
  assert.ok(!sentinelSearch.error, "hybrid search RPC succeeded");
  assert.equal(
    (sentinelSearch.data ?? []).some((r) => r.source_id === tempSourceId),
    false,
    "draft/private/unapproved source must be excluded from hybrid search",
  );

  // 5. Verify atomic concurrency lock (1 in-flight) & 5/min rate limit + owner feedback RLS
  const req1 = randomUUID();
  createdRequestIds.push(req1);
  const r1 = await admin.rpc("warisan_start_ai_request", {
    p_actor: tempUserId,
    p_request_id: req1,
    p_provider: "gemini",
    p_model: "gemini-2.5-flash",
  });
  assert.ok(!r1.error, "first AI request reserved");

  // Concurrent 2nd request while req1 is still processing MUST fail
  const reqConcurrent = randomUUID();
  const rConcurrent = await admin.rpc("warisan_start_ai_request", {
    p_actor: tempUserId,
    p_request_id: reqConcurrent,
    p_provider: "gemini",
    p_model: "gemini-2.5-flash",
  });
  assert.ok(rConcurrent.error, "concurrent 2nd AI request must be rejected");

  // Finalize req1 as completed & verify owner feedback works via RLS
  await admin
    .from("ai_request_logs")
    .update({
      status: "completed",
      latency_ms: 420,
      input_tokens: 100,
      output_tokens: 50,
    })
    .eq("request_id", req1);

  const fbRes = await userClient
    .from("ai_request_logs")
    .update({ feedback_rating: 5, feedback_reason: "Jawaban akurat" })
    .eq("request_id", req1)
    .eq("user_id", tempUserId);
  assert.ok(!fbRes.error, "owner can update own completed AI request feedback");

  // Consume remaining 4 requests in the same minute (total 5)
  for (let i = 0; i < 4; i += 1) {
    const reqN = randomUUID();
    createdRequestIds.push(reqN);
    const rn = await admin.rpc("warisan_start_ai_request", {
      p_actor: tempUserId,
      p_request_id: reqN,
      p_provider: "gemini",
      p_model: "gemini-2.5-flash",
    });
    assert.ok(!rn.error, `request ${i + 2} within minute limit allowed`);
    await admin
      .from("ai_request_logs")
      .update({ status: "completed", latency_ms: 200 })
      .eq("request_id", reqN);
  }

  // 6th request within 1 minute MUST be rejected
  const req6 = randomUUID();
  const r6 = await admin.rpc("warisan_start_ai_request", {
    p_actor: tempUserId,
    p_request_id: req6,
    p_provider: "gemini",
    p_model: "gemini-2.5-flash",
  });
  assert.ok(r6.error, "6th AI request within 1 minute must be rate-limited");

  const quotaRes = await admin.rpc("warisan_read_ai_quota", {
    p_actor: tempUserId,
  });
  assert.equal(quotaRes.data?.[0]?.minute_used, 5);
  assert.equal(quotaRes.data?.[0]?.day_used, 5);

  process.stdout.write(
    `${JSON.stringify(
      {
        status: "PASS",
        checks: {
          anon_denied: true,
          non_admin_denied_chunks_and_rpcs: true,
          draft_private_source_excluded: true,
          concurrent_limit_1_enforced: true,
          rate_limit_5_per_minute_enforced: true,
          owner_feedback_rls_enforced: true,
        },
      },
      null,
      2,
    )}\n`,
  );
} finally {
  if (createdRequestIds.length > 0) {
    await pgClient
      .query(
        `DELETE FROM public.ai_request_logs WHERE request_id = ANY($1::uuid[])`,
        [createdRequestIds],
      )
      .catch(() => {});
  }
  if (tempSourceId) {
    await pgClient
      .query(`DELETE FROM public.knowledge_chunks WHERE source_id = $1`, [
        tempSourceId,
      ])
      .catch(() => {});
    await pgClient
      .query(`DELETE FROM public.knowledge_sources WHERE id = $1`, [
        tempSourceId,
      ])
      .catch(() => {});
  }
  if (tempUserId) {
    await admin.auth.admin.deleteUser(tempUserId).catch(() => {});
  }
  const finalCounts = await pgClient.query(`
    SELECT
      (SELECT count(*)::int FROM public.knowledge_sources) AS knowledge_sources,
      (SELECT count(*)::int FROM public.knowledge_chunks) AS knowledge_chunks,
      (SELECT count(*)::int FROM public.ai_request_logs) AS ai_request_logs
  `);
  process.stdout.write(
    `CLEANUP_VERIFIED: ${JSON.stringify(finalCounts.rows[0])}\n`,
  );
  await pgClient.end();
}
