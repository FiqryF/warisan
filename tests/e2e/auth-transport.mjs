import { Buffer } from "node:buffer";
import process from "node:process";
import { URL } from "node:url";
import { cultureFixture } from "./culture-transport.mjs";
import { learningFixture } from "./learning-transport.mjs";
import { regenerationFixture } from "./regeneration-transport.mjs";
import { midtransFixture, workshopFixture } from "./workshop-transport.mjs";
import { portfolioFixture } from "./portfolio-transport.mjs";
import { aiFixture, geminiFixture, openWebFixture } from "./ai-transport.mjs";
import { supportingFixture } from "./supporting-transport.mjs";
import { regenerationPrograms } from "../../supabase/seed/regeneration-preview.mjs";

// Transport fixtures run only in the Playwright server with a synthetic project URL.
const fixtureHost = "https://oauthfixture.supabase.co";
const originalFetch = globalThis.fetch;
const uid = "2bd7b990-89d3-42db-8aad-fe2a3b8129c1";
const learnerUid = "3ce8ca01-9ae4-43ec-9bbe-0f3b4c9230d2";
const learner2Uid = "4df9db12-0bf5-44fd-accf-104c5da341e3";
const applicantUid = "5e0a1b2c-1cf6-45ae-bdd0-215d6eb452f4";
const applicant2Uid = "6f1b2c3d-2d07-46bf-aee1-326e7fc56305";
const mentorAngklungUid = regenerationPrograms[0].mentor.user_id;
const mentorBatikUid = regenerationPrograms[1].mentor.user_id;
const sid = "1387b577-9db4-4534-98bc-d62017a09d12";
const encode = (value) =>
  Buffer.from(
    typeof value === "string" ? value : JSON.stringify(value),
  ).toString("base64url");
const previousSignature = encode("synthetic-auth-ui-fixture");
const completed = new Set();
const variants = new Set([
  "user",
  "learner",
  "learner2",
  "applicant",
  "applicant2",
  "mentor-angklung",
  "mentor-batik",
  "partner",
  "admin",
  "suspended",
  "deactivated",
  "google-user",
  "google-consent",
  "google-admin",
]);
function userIdForVariant(variant) {
  if (variant === "learner") return learnerUid;
  if (variant === "learner2") return learner2Uid;
  if (variant === "applicant") return applicantUid;
  if (variant === "applicant2") return applicant2Uid;
  if (variant === "mentor-angklung") return mentorAngklungUid;
  if (variant === "mentor-batik") return mentorBatikUid;
  return uid;
}
function fixtureUserForVariant(variant) {
  const id = userIdForVariant(variant);
  const emailByVariant = {
    learner: "fixture-learner@example.invalid",
    learner2: "fixture-learner2@example.invalid",
    applicant: "fixture-applicant@example.invalid",
    applicant2: "fixture-applicant2@example.invalid",
    "mentor-angklung": "fixture-mentor-angklung@example.invalid",
    "mentor-batik": "fixture-mentor-batik@example.invalid",
  };
  return {
    id,
    aud: "authenticated",
    email: emailByVariant[variant] ?? "auth-ui-fixture@example.invalid",
    email_confirmed_at: "2026-01-01T00:00:00Z",
    app_metadata: {},
    user_metadata: {},
    created_at: "2026-01-01T00:00:00Z",
  };
}
function fixtureSession(variant) {
  const expires = Math.floor(Date.now() / 1000) + 1800;
  const method = variant.startsWith("google-") ? "oauth" : "password";
  const user = fixtureUserForVariant(variant);
  return {
    user,
    access_token: [
      encode({ alg: "HS256", typ: "JWT" }),
      encode({
        exp: expires,
        sub: user.id,
        session_id: sid,
        amr: [{ method, timestamp: expires - 1800 }],
      }),
      encode("phase75:" + variant),
    ].join("."),
    refresh_token: "fixture-refresh-" + variant,
    token_type: "bearer",
    expires_at: expires,
    expires_in: 1800,
  };
}

function profile(variant) {
  if (variant === "google-admin")
    return { state: "password_required", oauth_policy_version: 1 };
  if (
    variant === "legacy" ||
    (variant === "google-consent" && !completed.has(variant))
  )
    return { state: "consent_required", oauth_policy_version: 1 };
  const status =
    variant === "suspended" || variant === "deactivated" ? variant : "active";
  const isPartnerVariant =
    variant === "partner" ||
    variant === "mentor-angklung" ||
    variant === "mentor-batik";
  const nameByVariant = {
    learner: "Ayu Pembelajar",
    learner2: "Bima Pembelajar",
    applicant: "Siti Calon Pewaris",
    applicant2: "Dedi Peserta Lain",
    "mentor-angklung": "Mentor Angklung — Demo",
    "mentor-batik": "Mentor Batik — Demo",
  };
  let role = "user";
  if (isPartnerVariant) {
    role = "partner";
  } else if (variant === "admin") {
    role = "admin";
  }
  return {
    oauth_policy_version: 1,
    id: userIdForVariant(variant),
    role,
    full_name: nameByVariant[variant] ?? "Rani Uji",
    avatar_path: null,
    bio: null,
    portfolio_visibility: "private",
    privacy_settings: {},
    account_status: status,
    partner_verified: isPartnerVariant,
  };
}

const oauthCodes = new Map([
  ["aaaaaaaa-0001-4000-8000-aaaaaaaaaaaa", "google-user"],
  ["aaaaaaaa-0002-4000-8000-aaaaaaaaaaaa", "google-consent"],
  ["aaaaaaaa-0003-4000-8000-aaaaaaaaaaaa", "google-admin"],
]);

function json(body, status = 200) {
  return globalThis.Response.json(body, { status });
}

function readJsonBody(init) {
  const body = init?.body;
  if (body == null) return {};
  if (typeof body !== "string" && !(body instanceof Uint8Array)) {
    throw new TypeError(
      "Expected a JSON string or UTF-8 bytes in fixture request",
    );
  }
  return JSON.parse(
    typeof body === "string" ? body : Buffer.from(body).toString("utf8"),
  );
}

function tokenResponse(url, init) {
  const grant = url.searchParams.get("grant_type");
  const body = readJsonBody(init);
  if (grant === "password") {
    const variant = body.email?.split("@")[0]?.replace(/^fixture-/, "");
    if (variants.has(variant) && body.password === "LocalFixturePassword!") {
      return json(fixtureSession(variant));
    }
  }
  if (grant === "pkce" && body.code_verifier) {
    const variant = oauthCodes.get(body.auth_code);
    if (variant) {
      completed.delete(variant);
      return json(fixtureSession(variant));
    }
  }
  return json(
    { message: "Fixture credentials rejected", code: "invalid_grant" },
    400,
  );
}

function registrationResponse(init) {
  const consent = readJsonBody(init);
  if (
    !consent.age_18_confirmed ||
    !consent.accept_terms ||
    !consent.accept_privacy
  ) {
    return json({ message: "Consent required" }, 400);
  }
  completed.add("google-consent");
  return json({ status: "complete" });
}

function sessionResponse(pathname, input, init) {
  const headers = new globalThis.Headers(
    init?.headers ??
      (input instanceof globalThis.Request ? input.headers : undefined),
  );
  const signature = (headers.get("authorization") ?? "").split(".").at(-1);
  const marker = Buffer.from(signature ?? "", "base64url").toString();
  const variant =
    signature === previousSignature
      ? "legacy"
      : marker.startsWith("phase75:") && marker.slice(8);
  if (variant !== "legacy" && !variants.has(variant))
    return json({ message: "Fixture session missing" }, 401);

  switch (pathname) {
    case "/auth/v1/user":
      return json(fixtureUserForVariant(variant));
    case "/auth/v1/logout":
      return new globalThis.Response(null, { status: 204 });
    case "/rest/v1/rpc/current_auth_context":
      return json(profile(variant));
    case "/rest/v1/rpc/complete_google_registration":
      if (variant === "google-consent") return registrationResponse(init);
      break;
  }
  return json({ message: "Fixture endpoint not implemented" }, 404);
}

if (process.env.NEXT_PUBLIC_SUPABASE_URL === fixtureHost) {
  globalThis.fetch = async (input, init) => {
    const url = new URL(
      input instanceof globalThis.Request ? input.url : input,
    );
    const midtransData = midtransFixture(url, init);
    if (midtransData) return midtransData;
    const geminiData = geminiFixture(url, init);
    if (geminiData) return geminiData;
    const openWebData = openWebFixture(url);
    if (openWebData) return openWebData;
    if (!url.hostname.endsWith(".supabase.co"))
      return originalFetch(input, init);
    const { pathname } = url;
    if (pathname === "/rest/v1/rpc/reserve_auth_attempt") return json(true);
    const aiData = aiFixture(url, input, init);
    if (aiData) return aiData;
    const workshopData = workshopFixture(url, input, init);
    if (workshopData) return workshopData;
    const portfolioData = portfolioFixture(url, input, init);
    if (portfolioData) return portfolioData;
    const supportingData = supportingFixture(url, input, init);
    if (supportingData) return supportingData;
    if (
      pathname.startsWith("/rest/v1/culture") ||
      pathname === "/rest/v1/regeneration_public_summaries"
    ) {
      const data = cultureFixture(url);
      if (data) return data;
    }
    const learningData = learningFixture(url, input, init);
    if (learningData) return learningData;
    const regenerationData = regenerationFixture(url, input, init);
    if (regenerationData) return regenerationData;
    if (pathname === "/auth/v1/admin/users") {
      return json({
        users: [
          fixtureUserForVariant("admin"),
          fixtureUserForVariant("applicant"),
          fixtureUserForVariant("mentor-angklung"),
        ],
      });
    }
    if (
      pathname === "/rest/v1/audit_logs" ||
      pathname === "/rest/v1/partner_verifications" ||
      pathname === "/rest/v1/skill_evaluations" ||
      pathname === "/rest/v1/skill_validations" ||
      pathname === "/rest/v1/ai_request_logs"
    ) {
      return new globalThis.Response(JSON.stringify([]), {
        status: 200,
        headers: {
          "content-type": "application/json",
          "content-range": "*/0",
        },
      });
    }
    if (pathname === "/auth/v1/token") return tokenResponse(url, init);
    return sessionResponse(pathname, input, init);
  };
}
