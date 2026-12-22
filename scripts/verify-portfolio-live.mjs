import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { randomBytes, X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import process from "node:process";
import { parseEnv } from "node:util";
import pg from "pg";
import { createClient } from "@supabase/supabase-js";

const project = "dodcgsuvunvkeihxmtmi";
const env = parseEnv(readFileSync(".env.local", "utf8"));
assert.equal(env.SUPABASE_PROJECT_REF, project);
assert.ok(env.SUPABASE_DB_PASSWORD);
assert.ok(env.NEXT_PUBLIC_SUPABASE_URL);
assert.ok(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
assert.ok(env.SUPABASE_SECRET_KEY);

const caRes = await globalThis.fetch(
  "https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt",
  { redirect: "error", signal: globalThis.AbortSignal.timeout(10000) },
);
assert.ok(caRes.ok);
const ca = await caRes.text();
const anchor = new X509Certificate(ca);
assert.equal(
  anchor.fingerprint256.replaceAll(":", "").toLowerCase(),
  "807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa",
);

const db = new pg.Client({
  host: "aws-0-ap-southeast-1.pooler.supabase.com",
  port: 5432,
  user: `postgres.${project}`,
  database: "postgres",
  password: env.SUPABASE_DB_PASSWORD,
  ssl: { ca, rejectUnauthorized: true },
  connectionTimeoutMillis: 10000,
  query_timeout: 25000,
});
await db.connect();

const admin = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SECRET_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } },
);

// Minimal valid 1x1 PNG bytes for Storage upload verification
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2m8AAAAASUVORK5CYII=",
  "base64",
);

const createdUserIds = [];
const uploadedPaths = [];

async function makeTempUser(tag) {
  const email = `p710-${tag}-${Date.now()}@example.com`;
  const password = `P710Test!${randomBytes(6).toString("hex")}`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: `Peserta Uji ${tag}` },
  });
  assert.ok(!error && data?.user?.id, `Create user failed: ${error?.message}`);
  createdUserIds.push(data.user.id);
  await db.query(
    `INSERT INTO public.profiles (id, full_name, role, account_status)
     VALUES ($1, $2, 'user', 'active')
     ON CONFLICT (id) DO UPDATE SET role = 'user', account_status = 'active'`,
    [data.user.id, `Peserta Uji ${tag}`],
  );
  const client = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
  const signIn = await client.auth.signInWithPassword({ email, password });
  assert.ok(!signIn.error, `Sign-in failed: ${signIn.error?.message}`);
  return { id: data.user.id, email, client };
}

try {
  // 1. Baseline inventory check
  const inv = await db.query(`
    SELECT
      (SELECT count(*)::int FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE') AS public_tables,
      (SELECT count(*)::int FROM pg_policies WHERE schemaname = 'public') AS rls_policies,
      (SELECT count(*)::int FROM public.skills) AS skills_count,
      (SELECT count(*)::int FROM public.cultures WHERE status = 'published') AS published_cultures,
      (SELECT count(*)::int FROM public.courses WHERE status = 'published') AS published_courses,
      (SELECT count(*)::int FROM public.programs WHERE type = 'regeneration' AND status = 'published') AS regeneration_programs,
      (SELECT count(*)::int FROM public.programs WHERE type = 'experience' AND status = 'published') AS workshops,
      (SELECT count(*)::int FROM public.program_sessions ps JOIN public.programs p ON p.id = ps.program_id WHERE p.type = 'experience' AND p.status = 'published') AS workshop_sessions
  `);
  assert.equal(inv.rows[0].public_tables, 37);
  assert.equal(inv.rows[0].rls_policies, 104);
  assert.equal(inv.rows[0].skills_count, 8);
  assert.equal(inv.rows[0].published_cultures, 20);
  assert.equal(inv.rows[0].published_courses, 4);
  assert.equal(inv.rows[0].regeneration_programs, 8);
  assert.equal(inv.rows[0].workshops, 8);
  assert.equal(inv.rows[0].workshop_sessions, 16);

  const cultureRes = await db.query(
    "SELECT id FROM public.cultures WHERE status = 'published' ORDER BY name LIMIT 1",
  );
  const cultureId = cultureRes.rows[0].id;

  const userA = await makeTempUser("a");
  const userB = await makeTempUser("b");

  // 2. Verify private-by-default portfolio visibility
  const profA = await userA.client
    .from("profiles")
    .select("portfolio_visibility")
    .eq("id", userA.id)
    .single();
  assert.equal(profA.data?.portfolio_visibility, "private");

  // 3. Storage security: authorized signed upload, private bucket non-public, unsupported MIME rejected, cross-user read denied
  const ownPath = `${userA.id}/pf_live_${Date.now()}.png`;
  const { data: signedUp, error: signErr } = await admin.storage
    .from("portfolio-media")
    .createSignedUploadUrl(ownPath);
  assert.ok(!signErr && signedUp?.signedUrl);

  const putRes = await globalThis.fetch(signedUp.signedUrl, {
    method: "PUT",
    headers: { "Content-Type": "image/png" },
    body: TINY_PNG,
  });
  assert.equal(putRes.ok, true, `Signed upload failed: ${putRes.status}`);
  uploadedPaths.push(ownPath);

  // Public unauthenticated object URL must NOT expose private portfolio-media bucket
  const publicBucketAttempt = await globalThis.fetch(
    `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/portfolio-media/${ownPath}`,
  );
  assert.equal(publicBucketAttempt.ok, false);

  // Authorized owner signed read URL works
  const { data: signedRead } = await admin.storage
    .from("portfolio-media")
    .createSignedUrl(ownPath, 60);
  assert.ok(signedRead?.signedUrl);
  const readRes = await globalThis.fetch(signedRead.signedUrl);
  assert.equal(readRes.ok, true);

  // Cross-user authenticated download via User B RLS MUST fail!
  const crossDownload = await userB.client.storage
    .from("portfolio-media")
    .download(ownPath);
  assert.ok(
    crossDownload.error,
    "User B must not download User A private media",
  );

  // Unsupported MIME upload (text/html) MUST be rejected by Storage bucket policy
  const badPath = `${userA.id}/pf_bad_${Date.now()}.html`;
  const badUpload = await admin.storage
    .from("portfolio-media")
    .upload(badPath, Buffer.from("<html></html>"), {
      contentType: "text/html",
    });
  assert.ok(
    badUpload.error,
    "text/html must be rejected by portfolio-media bucket",
  );

  // 4. Cultural work CRUD via User A RLS + cross-user isolation + anti self-validation
  const { data: createdWork, error: createErr } = await userA.client
    .from("portfolio_items")
    .insert({
      user_id: userA.id,
      culture_id: cultureId,
      title: "Latihan Pola Batik Uji Live",
      description: "Dokumentasi karya mandiri untuk uji RLS live Phase 7.10.",
      media_path: ownPath,
      visibility: "private",
    })
    .select("id, title, visibility")
    .single();
  assert.ok(!createErr && createdWork?.id);

  // User B MUST NOT see User A's private cultural work
  const crossRead = await userB.client
    .from("portfolio_items")
    .select("id")
    .eq("id", createdWork.id);
  assert.equal(crossRead.data?.length ?? 0, 0);

  // User B MUST NOT edit or delete User A's cultural work
  await userB.client
    .from("portfolio_items")
    .update({ title: "Dibajak" })
    .eq("id", createdWork.id);
  await userB.client.from("portfolio_items").delete().eq("id", createdWork.id);
  const verifyUntouched = await userA.client
    .from("portfolio_items")
    .select("title")
    .eq("id", createdWork.id)
    .single();
  assert.equal(verifyUntouched.data?.title, "Latihan Pola Batik Uji Live");

  // User A edits own work to public
  const { error: editErr } = await userA.client
    .from("portfolio_items")
    .update({ visibility: "public", title: "Latihan Pola Batik Terbarui" })
    .eq("id", createdWork.id);
  assert.ok(!editErr);

  // User A CANNOT fabricate a mentor skill validation via authenticated RLS!
  const anySkillRes = await db.query("SELECT id FROM public.skills LIMIT 1");
  const selfVal = await userA.client.from("skill_validations").insert({
    evaluation_id: "00000000-0000-4000-8000-000000009999",
    skill_id: anySkillRes.rows[0].id,
    level: "lanjut",
  });
  assert.ok(
    selfVal.error,
    "Users must NEVER be able to self-insert skill_validations",
  );

  // 5. Explicit publication & revocation on profiles
  const { error: pubErr } = await userA.client
    .from("profiles")
    .update({
      portfolio_visibility: "public",
      privacy_settings: { show_portfolio: true },
    })
    .eq("id", userA.id);
  assert.ok(!pubErr);

  const { error: revErr } = await userA.client
    .from("profiles")
    .update({
      portfolio_visibility: "private",
      privacy_settings: { show_portfolio: false },
    })
    .eq("id", userA.id);
  assert.ok(!revErr);

  // 6. Owner deletes work cleanly
  const { error: delErr } = await userA.client
    .from("portfolio_items")
    .delete()
    .eq("id", createdWork.id);
  assert.ok(!delErr);

  process.stdout.write(
    JSON.stringify(
      {
        status: "PASS",
        project,
        inventory: inv.rows[0],
        verified_live_checks: [
          "private_by_default_visibility",
          "storage_signed_upload_and_read_portfolio_media",
          "storage_private_bucket_denies_public_url",
          "storage_cross_user_download_blocked_by_rls",
          "storage_unsupported_mime_rejected",
          "portfolio_item_owner_crud_rls",
          "portfolio_item_cross_user_read_edit_delete_blocked",
          "unauthorized_self_skill_validation_blocked_by_rls",
          "explicit_public_opt_in_and_revocation",
        ],
      },
      null,
      2,
    ) + "\n",
  );
} finally {
  if (uploadedPaths.length > 0) {
    await admin.storage
      .from("portfolio-media")
      .remove(uploadedPaths)
      .catch(() => {});
  }
  if (createdUserIds.length > 0) {
    await db
      .query(
        "DELETE FROM public.portfolio_items WHERE user_id = ANY($1::uuid[])",
        [createdUserIds],
      )
      .catch(() => {});
    await db
      .query("DELETE FROM public.profiles WHERE id = ANY($1::uuid[])", [
        createdUserIds,
      ])
      .catch(() => {});
    await Promise.all(
      createdUserIds.map((uid) =>
        admin.auth.admin.deleteUser(uid).catch(() => {}),
      ),
    );
  }
  await db.end();
}
