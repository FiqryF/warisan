import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { spawn } from "node:child_process";
import { randomBytes, randomUUID, X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";
import { URL } from "node:url";
import { parseEnv } from "node:util";
import { chromium, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";

const project = "dodcgsuvunvkeihxmtmi";
const url = `https://${project}.supabase.co`;
const origin = "http://127.0.0.1:3101";
assert.deepEqual(process.argv.slice(2), [
  "--approved-temporary-development-fixtures",
]);
const env = parseEnv(readFileSync(".env.local", "utf8"));
assert.equal(env.SUPABASE_PROJECT_REF, project);
assert.equal(env.NEXT_PUBLIC_SUPABASE_URL, url);
assert.ok(
  env.SUPABASE_DB_PASSWORD && env.SUPABASE_SECRET_KEY && env.AUTH_FLOW_SECRET,
);
const authOptions = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};
const admin = createClient(url, env.SUPABASE_SECRET_KEY, authOptions);
const anon = createClient(
  url,
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  authOptions,
);
const pem = await globalThis.fetch(
  "https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt",
  { redirect: "error", signal: globalThis.AbortSignal.timeout(10000) },
);
assert.ok(pem.ok);
const ca = await pem.text();
const certificate = new X509Certificate(ca);
assert.equal(
  certificate.fingerprint256.replaceAll(":", "").toLowerCase(),
  "807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa",
);
const db = new pg.Client({
  host: "aws-0-ap-southeast-1.pooler.supabase.com",
  port: 5432,
  database: "postgres",
  user: `postgres.${project}`,
  password: env.SUPABASE_DB_PASSWORD,
  ssl: { ca, rejectUnauthorized: true },
  connectionTimeoutMillis: 10000,
  query_timeout: 20000,
});

const runId = randomUUID();
const identities = [];
const partnerRows = [];
const report = [];
let step = "connect";
let browser;
let server;
let connected = false;
let hostSuffix = 0;
const password = () => randomBytes(24).toString("base64url") + "!W9t";

function accepted(result, label) {
  if (result.error)
    throw new Error(label, { cause: result.error.code ?? result.error.status });
  return result.data;
}

async function identity(label, confirmation = false) {
  const person = {
    email: `p73-${runId}-${label}@example.com`,
    password: password(),
  };
  identities.push(person);
  if (confirmation) {
    const data = accepted(
      await admin.auth.admin.generateLink({
        type: "signup",
        email: person.email,
        password: person.password,
        options: {
          data: {
            full_name: "Akun uji konfirmasi",
            signup_policy: "development-v1",
            signup_consent: true,
            age_18_confirmed: true,
          },
        },
      }),
      "Generate a confirmation link without email delivery",
    );
    person.id = data.user.id;
    person.hash = data.properties.hashed_token;
  } else {
    const data = accepted(
      await admin.auth.admin.createUser({
        email: person.email,
        password: person.password,
        email_confirm: true,
        user_metadata: { full_name: `Akun uji ${label}` },
      }),
      "Create a synthetic identity",
    );
    person.id = data.user.id;
  }
  return person;
}

async function context() {
  // The local-only server emulates the trusted Vercel edge to give independent
  // fixture browsers reserved documentation addresses. No hosted app is used.
  return browser.newContext({
    viewport: { width: 320, height: 720 },
    extraHTTPHeaders: {
      "x-vercel-forwarded-for": `2001:db8:${runId.slice(0, 4)}:${runId.slice(4, 8)}::${++hostSuffix}`,
    },
  });
}

async function clickLogin(page, person) {
  await page.goto(origin + "/masuk");
  await page.getByLabel("Email", { exact: true }).fill(person.email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(person.password);
  const result = page.waitForResponse(
    (res) =>
      res.url() === origin + "/api/v1/auth/login" &&
      res.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  return result;
}

async function expectDestination(page, person, role, destination) {
  const result = await clickLogin(page, person);
  assert.equal(result.status(), 200);
  await expect(page).toHaveURL(origin + destination);
  const response = await page.request.get(origin + "/api/v1/profiles/me");
  assert.equal(response.status(), 200);
  assert.equal((await response.json()).data.role, role);
  if (role !== "user")
    await expect(
      page.getByRole("heading", {
        level: 1,
        name:
          role === "partner"
            ? "Ringkasan Dasbor Mitra"
            : "Ringkasan Dasbor Administrator",
        exact: true,
      }),
    ).toBeVisible();
}

async function checkLink(page, type, hash, target) {
  const url = new URL("/auth/callback", origin);
  url.searchParams.set("type", type);
  url.searchParams.set("token_hash", hash);
  await page.goto(url.href);
  await expect(page).toHaveURL(origin + "/verifikasi-email?status=link");
  await page
    .getByRole("button", { name: "Lanjutkan dari tautan email" })
    .click();
  await expect(page).toHaveURL(origin + target);
}

// Keep browser navigation, rate-limit attempts, and fixture mutations ordered.
function forEachSequential(items, visit) {
  return items.reduce(
    (previous, item, index) => previous.then(() => visit(item, index)),
    Promise.resolve(),
  );
}

async function waitForServer(process, attempts = 40) {
  let ready = false;
  try {
    ready = (
      await globalThis.fetch(origin, {
        signal: globalThis.AbortSignal.timeout(1000),
      })
    ).ok;
  } catch {
    // The loopback server may still be starting.
  }
  if (ready || process.exitCode !== null) return ready;
  await delay(300);
  return attempts > 1 && waitForServer(process, attempts - 1);
}

async function simulateExpiredSession(ctx, page) {
  const stem = `sb-${project}-auth-token`;
  const cookies = (await ctx.cookies())
    .filter(({ name }) => name === stem || name.startsWith(stem + "."))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  assert.ok(
    cookies.length && cookies.every((c) => c.httpOnly && c.sameSite === "Lax"),
  );
  const value = cookies.map(({ value }) => value).join("");
  assert.ok(value.startsWith("base64-"));
  const session = JSON.parse(
    Buffer.from(value.slice(7), "base64url").toString(),
  );
  session.expires_at = 1;
  const simulated =
    "base64-" + Buffer.from(JSON.stringify(session)).toString("base64url");
  const chunks = simulated.match(/.{1,3000}/g);
  await forEachSequential(cookies, ({ name }) => ctx.clearCookies({ name }));
  await ctx.addCookies(
    chunks.map((v, i) => ({
      ...cookies[0],
      name: chunks.length === 1 ? stem : `${stem}.${i}`,
      value: v,
    })),
  );
  await page.reload();
  await expect(page).toHaveURL(origin + "/beranda");
  const renewed = (await ctx.cookies())
    .filter(({ name }) => name === stem || name.startsWith(stem + "."))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
    .map(({ value }) => value)
    .join("");
  assert.ok(
    renewed !== simulated,
    "Proxy updated the server cookie after refresh",
  );
  const updated = JSON.parse(
    Buffer.from(renewed.slice(7), "base64url").toString(),
  );
  assert.ok(
    updated.expires_at > Math.floor(Date.now() / 1000),
    "Expiry was renewed",
  );
}

try {
  await db.connect();
  connected = true;
  server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      "3101",
    ],
    {
      env: { ...process.env, NEXT_PUBLIC_APP_URL: origin, VERCEL: "1" },
      stdio: "ignore",
      windowsHide: true,
    },
  );
  assert.ok(
    await waitForServer(server),
    "Local production Next.js service did not start",
  );
  browser = await chromium.launch();

  step = "fixtures and trusted roles";
  const ordinary = await identity("user");
  const trustedAdmin = await identity("admin");
  const verifiedPartner = await identity("partner");
  const pendingPartner = await identity("pending");
  const suspended = await identity("suspended");
  const deactivated = await identity("deactivated");
  const unverified = await identity("unconfirmed", true);
  await db.query("UPDATE public.profiles SET role='admin' WHERE id=$1", [
    trustedAdmin.id,
  ]);
  await db.query(
    "UPDATE public.profiles SET role='partner' WHERE id=ANY($1::uuid[])",
    [[verifiedPartner.id, pendingPartner.id]],
  );
  await db.query(
    "UPDATE public.profiles SET account_status='suspended' WHERE id=$1",
    [suspended.id],
  );
  await db.query(
    "UPDATE public.profiles SET account_status='deactivated' WHERE id=$1",
    [deactivated.id],
  );
  await forEachSequential(
    [
      { person: verifiedPartner, status: "verified" },
      { person: pendingPartner, status: "pending" },
    ],
    async ({ person, status }) => {
      const id = randomUUID();
      partnerRows.push(id);
      await db.query(
        "INSERT INTO public.partners (id,owner_id,name,type,status) VALUES ($1,$2,'Mitra uji','community',$3)",
        [id, person.id, status],
      );
      if (status === "verified")
        await db.query(
          "INSERT INTO public.partner_verifications(partner_id,reviewer_id,status,reviewed_at) VALUES ($1,$2,'approved',now())",
          [id, trustedAdmin.id],
        );
    },
  );
  assert.deepEqual(
    (
      await db.query(
        "SELECT consent_type,policy_version FROM public.consent_records WHERE user_id=$1 ORDER BY consent_type",
        [unverified.id],
      )
    ).rows,
    [
      { consent_type: "privacy_notice", policy_version: "development-v1" },
      { consent_type: "terms_of_service", policy_version: "development-v1" },
    ],
  );
  assert.equal(
    (
      await db.query("SELECT role FROM public.profiles WHERE id=$1", [
        unverified.id,
      ])
    ).rows[0]?.role,
    "user",
  );
  report.push("profile default and both versioned consents");

  step = "email transport and confirmation";
  const confirmationContext = await context();
  const confirmationPage = await confirmationContext.newPage();
  assert.equal((await clickLogin(confirmationPage, unverified)).status(), 401);
  await checkLink(
    confirmationPage,
    "email",
    unverified.hash,
    "/verifikasi-email?status=confirmed",
  );
  await checkLink(
    confirmationPage,
    "email",
    unverified.hash,
    "/verifikasi-email?status=invalid",
  );
  await checkLink(
    confirmationPage,
    "email",
    "x".repeat(48),
    "/verifikasi-email?status=invalid",
  );
  const expired = await identity("expired", true);
  await db.query(
    "UPDATE auth.users SET confirmation_sent_at=now()-interval '2 hours' WHERE id=$1",
    [expired.id],
  );
  await checkLink(
    confirmationPage,
    "email",
    expired.hash,
    "/verifikasi-email?status=invalid",
  );
  await expectDestination(confirmationPage, unverified, "user", "/beranda");
  const isolatedProfile = await confirmationContext.request.get(
    origin + "/api/v1/profiles/me",
  );
  assert.equal((await isolatedProfile.json()).data.id, unverified.id);
  const userB = createClient(
    url,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    authOptions,
  );
  accepted(
    await userB.auth.signInWithPassword({
      email: unverified.email,
      password: unverified.password,
    }),
    "Authenticate independent second user",
  );
  const otherProfile = accepted(
    await userB.from("profiles").select("id").eq("id", ordinary.id),
    "Check cross-user RLS",
  );
  assert.deepEqual(otherProfile, []);
  accepted(
    await userB.auth.updateUser({
      data: { role: "admin", account_status: "active" },
    }),
    "Change client-editable metadata",
  );
  await confirmationPage.goto(origin + "/admin");
  await expect(confirmationPage).toHaveURL(origin + "/akses-ditolak");
  await userB.auth.signOut({ scope: "local" });
  await confirmationContext.close();
  report.push(
    "unverified denied; confirmed; invalid, reused and expired links denied",
  );

  await forEachSequential(
    [
      {
        person: ordinary,
        role: "user",
        destination: "/beranda",
        denied: ["/mitra", "/admin"],
      },
      {
        person: verifiedPartner,
        role: "partner",
        destination: "/mitra",
        denied: ["/admin"],
      },
      {
        person: trustedAdmin,
        role: "admin",
        destination: "/admin",
        denied: ["/mitra"],
      },
    ],
    async ({ person, role, destination, denied }) => {
      step = `browser role ${role}`;
      const ctx = await context();
      const page = await ctx.newPage();
      await expectDestination(page, person, role, destination);
      if (role === "user") {
        const anotherTab = await ctx.newPage();
        await anotherTab.goto(origin + "/profil");
        await expect(anotherTab).toHaveURL(origin + "/profil");
        await anotherTab.close();
        await simulateExpiredSession(ctx, page);
        const headers = { origin };
        const profile = origin + "/api/v1/profiles/me";
        assert.equal(
          (
            await ctx.request.patch(profile, {
              data: { role: "admin" },
              headers,
            })
          ).status(),
          422,
        );
        assert.equal(
          (
            await ctx.request.patch(profile, {
              data: { bio: "Profil uji" },
              headers,
            })
          ).status(),
          200,
        );
        assert.equal(
          (await (await ctx.request.get(profile)).json()).data.bio,
          "Profil uji",
        );
        assert.equal(
          (await anon.rpc("current_auth_context")).error?.code,
          "42501",
        );
      }
      if (role === "partner") {
        const partnerClient = createClient(
          url,
          env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
          authOptions,
        );
        accepted(
          await partnerClient.auth.signInWithPassword({
            email: person.email,
            password: person.password,
          }),
          "Authenticate Partner for RLS check",
        );
        const updated = accepted(
          await partnerClient
            .from("partners")
            .update({ name: "Perubahan lintas mitra dilarang" })
            .eq("id", partnerRows[1])
            .select("id"),
          "Check RLS on a different Partner record",
        );
        assert.deepEqual(updated, []);
        await partnerClient.auth.signOut({ scope: "local" });
      }
      await forEachSequential(denied, async (path) => {
        await page.goto(origin + path);
        await expect(page).toHaveURL(origin + "/akses-ditolak");
      });
      await page.goto(origin + destination);
      await page.waitForLoadState("networkidle");
      await page.locator("summary[aria-label^='Menu akun']").click();
      const logoutResponse = page.waitForResponse(
        (res) =>
          res.url() === origin + "/api/v1/auth/logout" &&
          res.request().method() === "POST",
      );
      await page.getByRole("button", { name: "Keluar", exact: true }).click();
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "Ya, Keluar" })
        .click();
      assert.equal((await logoutResponse).status(), 204);
      await expect(page).toHaveURL(origin + "/");
      await page.goto(origin + destination);
      await expect(page).toHaveURL(origin + "/masuk");
      await ctx.close();
      report.push(
        `${role} -> ${destination}; forbidden routes denied; logout and guest revisit`,
      );
    },
  );

  step = "restricted accounts and revocation";
  const restrictions = await context();
  const restrictedPage = await restrictions.newPage();
  await forEachSequential(
    [pendingPartner, suspended, deactivated],
    async (person) => {
      assert.equal((await clickLogin(restrictedPage, person)).status(), 403);
      assert.equal(
        (
          await restrictedPage.request.get(origin + "/api/v1/profiles/me")
        ).status(),
        401,
      );
    },
  );
  await expectDestination(restrictedPage, ordinary, "user", "/beranda");
  await db.query(
    "UPDATE public.profiles SET account_status='suspended' WHERE id=$1",
    [ordinary.id],
  );
  assert.equal(
    (await restrictedPage.request.get(origin + "/api/v1/profiles/me")).status(),
    403,
  );
  await db.query(
    "UPDATE public.profiles SET account_status='active' WHERE id=$1",
    [ordinary.id],
  );
  await restrictions.close();
  report.push(
    "pending partner, suspended, deactivated and changed status enforced",
  );

  step = "recovery and session revocation";
  const recovery = await context();
  const recoveryPage = await recovery.newPage();
  const expiredRecovery = accepted(
    await admin.auth.admin.generateLink({
      type: "recovery",
      email: unverified.email,
    }),
    "Generate a recovery link for expiry verification",
  );
  await db.query(
    "UPDATE auth.users SET recovery_sent_at=now()-interval '2 hours' WHERE id=$1",
    [unverified.id],
  );
  await checkLink(
    recoveryPage,
    "recovery",
    expiredRecovery.properties.hashed_token,
    "/verifikasi-email?status=invalid",
  );
  const link = accepted(
    await admin.auth.admin.generateLink({
      type: "recovery",
      email: ordinary.email,
    }),
    "Generate a recovery link without SMTP",
  );
  await checkLink(
    recoveryPage,
    "recovery",
    "x".repeat(48),
    "/verifikasi-email?status=invalid",
  );
  const nextPassword = password();
  await checkLink(
    recoveryPage,
    "recovery",
    link.properties.hashed_token,
    "/reset-password",
  );
  await recoveryPage
    .getByLabel("Kata sandi baru", { exact: true })
    .fill(nextPassword);
  await recoveryPage
    .getByLabel("Konfirmasi kata sandi", { exact: true })
    .fill(nextPassword);
  const reset = recoveryPage.waitForResponse(
    (res) => res.url() === origin + "/api/v1/auth/reset-password",
  );
  await recoveryPage
    .getByRole("button", { name: "Simpan kata sandi baru" })
    .click();
  assert.equal((await reset).status(), 200);
  await expect(recoveryPage).toHaveURL(origin + "/masuk?status=reset");
  assert.equal((await clickLogin(recoveryPage, ordinary)).status(), 401);
  await expectDestination(
    recoveryPage,
    { ...ordinary, password: nextPassword },
    "user",
    "/beranda",
  );
  await checkLink(
    recoveryPage,
    "recovery",
    link.properties.hashed_token,
    "/verifikasi-email?status=invalid",
  );
  await recovery.close();
  report.push(
    "recovery requires link; password replaced; invalid, expired and reused links denied",
  );

  step = "persistent login limit";
  const limit = await context();
  await forEachSequential([401, 401, 401, 401, 401, 429], async (status) => {
    const result = await limit.request.post(origin + "/api/v1/auth/login", {
      headers: { origin },
      data: {
        email: `p73-limiter-${runId}@example.com`,
        password: "IncorrectFixtureSecret91!",
      },
    });
    assert.equal(result.status(), status);
    if (status === 429) assert.equal(result.headers()["retry-after"], "60");
  });
  await limit.close();
  report.push("5 bad login attempts; 6th returns 429");
} catch (error) {
  process.stderr.write(
    `Failed at ${step} (${error?.name ?? "Error"}; ${error?.code ?? "no provider code"}).\n`,
  );
  if (typeof error.cause === "string" || typeof error.cause === "number")
    process.stderr.write(`${error.message}: ${error.cause}\n`);
  else
    process.stderr.write(
      (error.stack
        ?.split("\n")
        .find((line) => line.includes("live-development.mjs")) ?? "") + "\n",
    );
  if (
    error instanceof assert.AssertionError &&
    typeof error.actual === "number"
  ) {
    process.stderr.write(
      `Actual status ${error.actual}; expected ${error.expected}.\n`,
    );
  }
  process.exitCode = 1;
} finally {
  try {
    await browser?.close();
    if (server?.exitCode === null) server.kill();
    if (connected) {
      const emails = identities.map(({ email }) => email);
      const { rows } = await db.query(
        "SELECT id FROM auth.users WHERE email=ANY($1::text[])",
        [emails],
      );
      const ids = Array.from(
        new Set([
          ...rows.map(({ id }) => id),
          ...identities.flatMap(({ id }) => (id ? [id] : [])),
        ]),
      );
      await db.query(
        "DELETE FROM public.partner_verifications WHERE partner_id=ANY($1::uuid[])",
        [partnerRows],
      );
      await db.query("DELETE FROM public.partners WHERE id=ANY($1::uuid[])", [
        partnerRows,
      ]);
      await db.query(
        "DELETE FROM public.consent_records WHERE user_id=ANY($1::uuid[])",
        [ids],
      );
      await forEachSequential(ids, async (id) => {
        accepted(
          await admin.auth.admin.deleteUser(id),
          "Delete synthetic Auth identity",
        );
      });
      const remaining = await db.query(
        `SELECT
        (SELECT count(*) FROM auth.users WHERE email=ANY($1::text[]))+
        (SELECT count(*) FROM public.profiles WHERE id=ANY($2::uuid[]))+
        (SELECT count(*) FROM auth.sessions WHERE user_id=ANY($2::uuid[]))+
        (SELECT count(*) FROM public.consent_records WHERE user_id=ANY($2::uuid[]))+
        (SELECT count(*) FROM public.partner_verifications WHERE partner_id=ANY($3::uuid[]))+
        (SELECT count(*) FROM public.partners WHERE id=ANY($3::uuid[])) AS count`,
        [emails, ids, partnerRows],
      );
      assert.equal(remaining.rows[0]?.count, "0");
      report.push(
        `cleanup verified by ID and email (${ids.length} accounts); pseudonymous security audit events retained`,
      );
    }
  } catch (error) {
    process.stderr.write(
      `Cleanup failed (${error?.code ?? error?.name}); fixture run ID ${runId}.\n`,
    );
    process.exitCode = 1;
  } finally {
    if (connected) await db.end();
  }
  for (const item of report) process.stdout.write(`PASS ${item}\n`);
}
