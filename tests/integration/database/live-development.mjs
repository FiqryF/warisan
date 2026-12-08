import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { randomBytes, randomUUID, X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";

const project = "dodcgsuvunvkeihxmtmi";
const url = `https://${project}.supabase.co`;
const flag = "--approved-temporary-development-fixtures";
assert.deepEqual(
  process.argv.slice(2),
  [flag],
  "Explicit approval is required for cloud fixtures",
);
const env = parseEnv(readFileSync(".env.local", "utf8"));
assert.equal(env.SUPABASE_PROJECT_REF, project, "Unapproved project reference");
assert.equal(env.NEXT_PUBLIC_SUPABASE_URL, url, "Unapproved project URL");
assert.ok(
  /^sb_secret_[\w-]+$/.test(env.SUPABASE_SECRET_KEY ?? ""),
  "Missing modern server credential",
);
assert.ok(
  /^sb_publishable_[\w-]+$/.test(
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  ),
  "Missing publishable credential",
);
assert.ok(env.SUPABASE_DB_PASSWORD, "Database tooling credential is required");

const authOptions = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};
const admin = createClient(url, env.SUPABASE_SECRET_KEY, authOptions);
const anonymous = createClient(
  url,
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  authOptions,
);
// Public CA distributed by the Supabase Dashboard. Keep hostname verification enabled.
const caResponse = await globalThis.fetch(
  "https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt",
  { redirect: "error", signal: globalThis.AbortSignal.timeout(10000) },
);
assert.ok(caResponse.ok, "The official Supabase CA must be available");
const ca = await caResponse.text();
const anchor = new X509Certificate(ca);
assert.ok(
  anchor.ca && anchor.verify(anchor.publicKey),
  "Expected a self-signed root CA",
);
assert.equal(
  anchor.fingerprint256.replaceAll(":", "").toLowerCase(),
  "807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa",
  "Unexpected Supabase root CA fingerprint",
);
const dbConfig = {
  host: "aws-0-ap-southeast-1.pooler.supabase.com",
  port: 5432,
  user: `postgres.${project}`,
  database: "postgres",
  password: env.SUPABASE_DB_PASSWORD,
  ssl: { ca, rejectUnauthorized: true },
  connectionTimeoutMillis: 10000,
  query_timeout: 20000,
};
const primary = new pg.Client(dbConfig);
const contender = new pg.Client(dbConfig);

const runId = randomUUID();
const fixture = Object.fromEntries(
  [
    "category",
    "culture",
    "partnerA",
    "partnerB",
    "program",
    "session",
    "notification",
  ].map((name) => [name, randomUUID()]),
);
const users = [];
const attemptedEmails = [];
const objects = [];
const errors = [];
let connected = false;
let competitorConnected = false;
let phase = "verify database target";

function accepted(result, label) {
  assert.ok(
    !result.error,
    label + (result.error?.code ? ` (${result.error.code})` : ""),
  );
  return result.data;
}

function rejected(result, label) {
  assert.ok(result.error, label);
}

async function fixtureUser(label) {
  const email = `p72-${runId}-${label}@example.com`;
  attemptedEmails.push(email);
  const password = randomBytes(24).toString("hex") + "!Wa7";
  const result = accepted(
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: `Synthetic Phase 7.2 ${label}` },
    }),
    "Create synthetic Auth user",
  );
  const id = result.user.id;
  users.push({ email, id });
  const client = createClient(
    url,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    authOptions,
  );
  const session = accepted(
    await client.auth.signInWithPassword({ email, password }),
    "Sign in synthetic user",
  );
  assert.equal(session.user.id, id, "Verified Auth identity");
  return { id, client };
}

function upload(bucket, name, data, contentType, actor = admin) {
  return actor.storage
    .from(bucket)
    .upload(name, data, { contentType, upsert: false });
}

async function store(bucket, name, data, contentType, actor = admin) {
  objects.push({ bucket, name });
  accepted(
    await upload(bucket, name, data, contentType, actor),
    "Upload " + bucket,
  );
}

async function expectUploadDenied(
  bucket,
  name,
  data,
  contentType,
  status,
  actor = admin,
) {
  objects.push({ bucket, name });
  const result = await upload(bucket, name, data, contentType, actor);
  assert.equal(
    String(result.error?.statusCode ?? result.error?.status),
    status,
    "Storage bucket limit",
  );
}

async function safeCleanup(label, fn) {
  try {
    await fn();
  } catch {
    errors.push(label);
  }
}

try {
  await primary.connect();
  connected = true;
  const identity = (
    await primary.query(
      "SELECT current_user AS role, current_database() AS db, to_regclass('public.bookings') IS NOT NULL AS ready",
    )
  ).rows[0];
  assert.deepEqual(identity, { role: "postgres", db: "postgres", ready: true });
  await contender.connect();
  competitorConnected = true;
  await primary.query("SET statement_timeout = '15s'");
  await contender.query("SET statement_timeout = '15s'");

  phase = "synthetic Auth fixtures";
  const a = await fixtureUser("user-a");
  const b = await fixtureUser("user-b");
  const partnerA = await fixtureUser("partner-a");
  const partnerB = await fixtureUser("partner-b");

  phase = "synthetic database fixtures";
  await primary.query(
    "UPDATE public.profiles SET role='partner' WHERE id = ANY($1::uuid[])",
    [[partnerA.id, partnerB.id]],
  );
  await primary.query(
    "INSERT INTO public.partners (id,owner_id,name,type,status) VALUES ($1,$2,'Synthetic partner A','community','verified'),($3,$4,'Synthetic partner B','community','verified')",
    [fixture.partnerA, partnerA.id, fixture.partnerB, partnerB.id],
  );
  await primary.query(
    "INSERT INTO public.culture_categories(id,name,slug) VALUES($1,'Synthetic category',$2)",
    [fixture.category, "p72-" + runId + "-category"],
  );
  await primary.query(
    "INSERT INTO public.cultures(id,category_id,name,slug,description) VALUES($1,$2,'Synthetic culture',$3,'Temporary fictional test fixture')",
    [fixture.culture, fixture.category, "p72-" + runId + "-culture"],
  );
  await primary.query(
    "UPDATE public.cultures SET status='pending_review' WHERE id=$1",
    [fixture.culture],
  );
  await primary.query(
    "UPDATE public.cultures SET status='published' WHERE id=$1",
    [fixture.culture],
  );
  await primary.query(
    "INSERT INTO public.programs(id,culture_id,partner_id,type,title,description,capacity) VALUES($1,$2,$3,'experience','Synthetic concurrency fixture','Temporary fictional data',1)",
    [fixture.program, fixture.culture, fixture.partnerA],
  );
  await primary.query(
    "UPDATE public.programs SET status='pending_review' WHERE id=$1",
    [fixture.program],
  );
  await primary.query(
    "UPDATE public.programs SET status='published' WHERE id=$1",
    [fixture.program],
  );
  await primary.query(
    "INSERT INTO public.program_sessions (id,program_id,starts_at,ends_at,capacity,price) VALUES($1,$2,now()+interval '1 day',now()+interval '25 hours',1,0)",
    [fixture.session, fixture.program],
  );
  await primary.query(
    "INSERT INTO public.notifications(id,user_id,type,title,message) VALUES($1,$2,'fixture','Synthetic private notification','Temporary fictional data')",
    [fixture.notification, b.id],
  );

  phase = "real Auth and PostgREST isolation";
  const ownNotification = accepted(
    await b.client
      .from("notifications")
      .select("id")
      .eq("id", fixture.notification),
    "Owner notification",
  );
  const crossNotification = accepted(
    await a.client
      .from("notifications")
      .select("id")
      .eq("id", fixture.notification),
    "Cross-user notification",
  );
  assert.equal(ownNotification.length, 1);
  assert.equal(crossNotification.length, 0);
  rejected(
    await a.client.from("profiles").update({ role: "admin" }).eq("id", a.id),
    "User cannot assign admin",
  );
  const publicRow = accepted(
    await anonymous.from("cultures").select("id").eq("id", fixture.culture),
    "Anonymous published culture",
  );
  assert.equal(publicRow.length, 1);
  rejected(
    await anonymous.from("profiles").select("id").eq("id", a.id),
    "Anonymous private profile denied",
  );

  phase = "booking concurrency across two PostgreSQL connections";
  const competitorPid = (
    await contender.query("SELECT pg_backend_pid() AS pid")
  ).rows[0].pid;
  await primary.query("BEGIN");
  let competing;
  try {
    const sql =
      "SELECT warisan_private.reserve_booking($1,$2,1,$3,NULL) AS booking";
    const winner = (
      await primary.query(sql, [a.id, fixture.session, "p72-" + runId + "-a"])
    ).rows[0];
    assert.ok(winner.booking, "First seat reserved");
    competing = contender
      .query(sql, [b.id, fixture.session, "p72-" + runId + "-b"])
      .then(
        (result) => ({ result }),
        (error) => ({ error }),
      );
    let waitsForLock = false;
    for (let i = 0; i < 30; i++) {
      const row = (
        await primary.query(
          "SELECT wait_event_type FROM pg_stat_activity WHERE pid=$1",
          [competitorPid],
        )
      ).rows[0];
      if (row?.wait_event_type === "Lock") {
        waitsForLock = true;
        break;
      }
      await delay(50);
    }
    assert.ok(
      waitsForLock,
      "Second connection waits on the first reservation lock",
    );
    await primary.query("COMMIT");
    const second = await competing;
    assert.equal(
      second.error?.code,
      "23514",
      "Second reservation rejects the exceeded capacity",
    );
    assert.equal(
      Number(
        (
          await primary.query(
            "SELECT count(*) AS count FROM public.bookings WHERE session_id=$1",
            [fixture.session],
          )
        ).rows[0].count,
      ),
      1,
    );
    fixture.booking = winner.booking;
  } finally {
    await primary.query("ROLLBACK");
    if (competing) await competing;
  }

  phase = "Storage API permissions and bucket limits";
  const image = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aH1sAAAAASUVORK5CYII=",
    "base64",
  );
  const avatar = `${a.id}/${runId}.png`;
  await store("avatars-public", avatar, image, "image/png");
  const publicResponse = await globalThis.fetch(
    admin.storage.from("avatars-public").getPublicUrl(avatar).data.publicUrl,
  );
  assert.equal(publicResponse.status, 200);
  await publicResponse.arrayBuffer();

  const privatePortfolio = `${b.id}/${runId}.png`;
  await store("portfolio-media", privatePortfolio, image, "image/png");
  accepted(
    await b.client.storage.from("portfolio-media").download(privatePortfolio),
    "Portfolio owner download",
  );
  rejected(
    await a.client.storage.from("portfolio-media").download(privatePortfolio),
    "Cross-user portfolio is denied",
  );
  rejected(
    await anonymous.storage.from("portfolio-media").download(privatePortfolio),
    "Anonymous private object is denied",
  );

  const partnerDocument = `${fixture.partnerA}/${runId}.png`;
  await store("partner-documents", partnerDocument, image, "image/png");
  accepted(
    await partnerA.client.storage
      .from("partner-documents")
      .download(partnerDocument),
    "Verified partner reads own document",
  );
  rejected(
    await partnerB.client.storage
      .from("partner-documents")
      .download(partnerDocument),
    "Cross-partner document is denied",
  );

  const proof = `${fixture.booking}/${runId}.png`;
  await store("payment-proofs", proof, image, "image/png");
  accepted(
    await a.client.storage.from("payment-proofs").download(proof),
    "Booking owner reads proof",
  );
  accepted(
    await partnerA.client.storage.from("payment-proofs").download(proof),
    "Owning partner reads proof",
  );
  rejected(
    await b.client.storage.from("payment-proofs").download(proof),
    "Other user cannot read payment proof",
  );
  rejected(
    await partnerB.client.storage.from("payment-proofs").download(proof),
    "Other partner cannot read payment proof",
  );

  const staging = `${a.id}/${runId}.png`;
  await store("upload-staging", staging, image, "image/png", a.client);
  await expectUploadDenied(
    "upload-staging",
    `${a.id}/${runId}-mime.html`,
    Buffer.from("<html></html>"),
    "text/html",
    "415",
    a.client,
  );
  await expectUploadDenied(
    "avatars-public",
    `${a.id}/${runId}-size.png`,
    Buffer.alloc(2_000_001),
    "image/png",
    "413",
  );
  process.stdout.write(
    "PASS: real Auth identities, public/private isolation, two-connection booking capacity, Storage read access, MIME, and size limits.\n",
  );
} catch (error) {
  process.exitCode = 1;
  const message =
    error instanceof assert.AssertionError
      ? error.message
      : (error?.code ?? error?.name ?? "unknown");
  process.stderr.write(`Live test failed in ${phase}: ${message}\n`);
} finally {
  for (const { bucket, name } of objects.reverse()) {
    await safeCleanup(bucket + "/" + name, async () =>
      accepted(
        await admin.storage.from(bucket).remove([name]),
        "Remove exact synthetic object",
      ),
    );
  }
  if (connected) {
    // Only exact fixture IDs or the single session's fixture booking are removed.
    const deletes = [
      ["DELETE FROM public.bookings WHERE session_id=$1", fixture.session],
      ["DELETE FROM public.program_sessions WHERE id=$1", fixture.session],
      ["DELETE FROM public.programs WHERE id=$1", fixture.program],
      ["DELETE FROM public.notifications WHERE id=$1", fixture.notification],
      ["DELETE FROM public.cultures WHERE id=$1", fixture.culture],
      ["DELETE FROM public.culture_categories WHERE id=$1", fixture.category],
      [
        "DELETE FROM public.partners WHERE id=ANY($1::uuid[])",
        [fixture.partnerA, fixture.partnerB],
      ],
    ];
    for (const [sql, id] of deletes)
      await safeCleanup(`database fixture ${id}`, () =>
        primary.query(sql, [id]),
      );
    const fixtureIds = [
      ...Object.values(fixture),
      ...users.map(({ id }) => id),
    ];
    await safeCleanup("fixture metadata verification", async () => {
      const result = await primary.query(
        "SELECT count(*) AS count FROM storage.objects WHERE split_part(name,'/',1)=ANY($1::text[]) AND name LIKE $2",
        [fixtureIds, "%" + runId + "%"],
      );
      assert.equal(Number(result.rows[0].count), 0);
    });
  }
  if (connected && attemptedEmails.length) {
    await safeCleanup("exact Auth email manifest", async () => {
      const pending = await primary.query(
        "SELECT id,email FROM auth.users WHERE email=ANY($1::text[])",
        [attemptedEmails],
      );
      for (const row of pending.rows)
        if (!users.some(({ id }) => id === row.id)) users.push(row);
    });
  }
  for (const { id } of users.reverse())
    await safeCleanup("Auth test user " + id, async () => {
      accepted(
        await admin.auth.admin.deleteUser(id),
        "Remove exact synthetic account",
      );
    });
  if (connected) {
    await safeCleanup(
      "Auth, application and Storage fixture verification",
      async () => {
        const result = await primary.query(
          `SELECT
        (SELECT count(*) FROM auth.users WHERE id=ANY($1::uuid[]) OR email=ANY($8::text[])) AS auth,
        (SELECT count(*) FROM public.profiles WHERE id=ANY($1::uuid[])) AS profiles,
        (SELECT count(*) FROM public.bookings WHERE session_id=$2) AS bookings,
        (SELECT count(*) FROM public.program_sessions WHERE id=$2) AS sessions,
        (SELECT count(*) FROM public.programs WHERE id=$3) AS programs,
        (SELECT count(*) FROM public.cultures WHERE id=$4) AS cultures,
        (SELECT count(*) FROM public.culture_categories WHERE id=$5) AS categories,
        (SELECT count(*) FROM public.partners WHERE id=ANY($6::uuid[])) AS partners,
        (SELECT count(*) FROM public.notifications WHERE id=$7) AS notifications`,
          [
            users.map(({ id }) => id),
            fixture.session,
            fixture.program,
            fixture.culture,
            fixture.category,
            [fixture.partnerA, fixture.partnerB],
            fixture.notification,
            attemptedEmails,
          ],
        );
        assert.ok(
          Object.values(result.rows[0]).every((value) => Number(value) === 0),
          "All recorded fixture IDs are gone",
        );
      },
    );
    await primary.end();
  }
  if (competitorConnected) await contender.end();
  if (errors.length) {
    process.exitCode = 1;
    process.stderr.write(
      "Cleanup needs review for run " + runId + ": " + errors.join(", ") + "\n",
    );
  } else if (connected) {
    process.stdout.write(
      "PASS: fixture files, Auth users, and application rows removed for run " +
        runId +
        ".\n",
    );
  }
}
