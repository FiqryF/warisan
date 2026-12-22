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
assert.equal(process.argv[2], "--approved-development-fixtures");
assert.equal(
  env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, ""),
  "https://" + project + ".supabase.co",
);
const email = "session-" + randomBytes(10).toString("hex") + "@example.com";
const password = randomBytes(24).toString("base64url") + "!a1A";
function report(...items) {
  process.stdout.write(JSON.stringify(items) + "\n");
}
let id, path;
async function login() {
  const client = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const result = await client.auth.signInWithPassword({ email, password });
  assert.ok(!result.error, "Synthetic login failed");
  const sid = (await client.auth.getClaims()).data?.claims.session_id;
  assert.ok(sid);
  return { client, sid };
}
async function status(client, action = "check") {
  const result = await client.rpc("session_status", { action });
  assert.ok(!result.error, "Session RPC failed: " + result.error?.code);
  return result.data;
}
try {
  const inventory = (
    await db.query(
      "select (select count(*) from pg_policies where schemaname='public') policies,(select count(*) from pg_policies where schemaname='storage') storage,(select count(*) from supabase_migrations.schema_migrations) migrations",
    )
  ).rows[0];
  report(inventory);
  assert.equal(inventory.migrations, "15");
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: "Uji Sesi" },
  });
  id = created.data.user?.id;
  assert.ok(id, "Create fixture failed");
  await db.query(
    "insert into public.profiles(id,full_name,role,account_status) values ($1,'Uji Sesi','user','active') on conflict(id) do nothing",
    [id],
  );
  const { client, sid } = await login();
  const other = await login();
  assert.ok(sid !== other.sid);
  const age = async (minutes) => {
    const result = await db.query(
      "update warisan_private.session_activity a set last_activity_at=clock_timestamp()-make_interval(mins=>$3::int) from auth.sessions s where s.id=a.session_id and s.user_id=$1 and s.id=$2",
      [id, sid, minutes],
    );
    assert.equal(result.rowCount, 1);
  };
  const read = async () => {
    const r = await client.from("profiles").select("id").eq("id", id);
    assert.ok(!r.error);
    return r.data.length;
  };
  assert.equal(await read(), 1);
  path = id + "/session.png";
  const bucket = client.storage.from("upload-staging");
  const upload = await bucket.upload(
    path,
    Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2m8AAAAASUVORK5CYII=",
      "base64",
    ),
    { contentType: "image/png" },
  );
  assert.ok(!upload.error, "Staging upload");
  assert.ok((await bucket.download(path)).data);
  for (const minutes of [30, 114, 115, 119]) {
    await age(minutes);
    const remaining = (await status(client)).remaining_ms;
    assert.ok(
      remaining <= (120 - minutes) * 60000 &&
        remaining > (120 - minutes) * 60000 - 15000,
    );
    assert.ok(!(await client.auth.refreshSession()).error);
    assert.ok((await status(client)).remaining_ms <= remaining);
    assert.ok((await status(client, "touch")).remaining_ms > 7190000);
    report("Valid, refresh independent, touch PASS", minutes);
  }
  for (const minutes of [120, 121, 4320]) {
    await age(minutes);
    await Promise.all([
      client.auth.refreshSession(),
      status(client, "touch").then((v) => assert.equal(v, null)),
    ]);
    assert.equal(await status(client), null);
    assert.equal(await read(), 0);
    assert.equal((await client.rpc("current_auth_context")).data, null);
    assert.ok(!(await bucket.download(path)).data);
    assert.ok(await status(other.client));
    report("Expired, RLS, Storage, isolation PASS", minutes);
  }
  const previous = (await client.auth.getSession()).data.session.refresh_token;
  assert.ok(!(await client.auth.signOut({ scope: "local" })).error);
  assert.ok(
    (await client.auth.refreshSession({ refresh_token: previous })).error,
  );
  assert.ok(await status(other.client));
  await status(other.client, "logout");
  assert.equal(await status(other.client, "touch"), null);
  report("Local revocation and refresh refusal PASS");
} finally {
  try {
    if (id) {
      if (path) await admin.storage.from("upload-staging").remove([path]);
      await db.query("delete from public.profiles where id=$1", [id]);
      await admin.auth.admin.deleteUser(id);
      const remaining = (
        await db.query(
          "select (select count(*) from auth.users where id=$1)+(select count(*) from public.profiles where id=$1)+(select count(*) from auth.sessions where user_id=$1)+(select count(*) from storage.objects where name=$2) remaining",
          [id, path ?? ""],
        )
      ).rows[0];
      report(remaining);
      assert.equal(remaining.remaining, "0");
    }
  } finally {
    await db.end();
  }
}
