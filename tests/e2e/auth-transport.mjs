import { Buffer } from "node:buffer";
import process from "node:process";
import { URL } from "node:url";
import { cultureFixture } from "./culture-transport.mjs";
import { learningFixture } from "./learning-transport.mjs";

// Transport fixtures run only in the Playwright server with a synthetic project URL.
const fixtureHost = "https://oauthfixture.supabase.co";
const originalFetch = globalThis.fetch;
const uid = "2bd7b990-89d3-42db-8aad-fe2a3b8129c1";
const learnerUid = "3ce8ca01-9ae4-43ec-9bbe-0f3b4c9230d2";
const learner2Uid = "4df9db12-0bf5-44fd-accf-104c5da341e3";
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
  return uid;
}
function fixtureUserForVariant(variant) {
  const id = userIdForVariant(variant);
  return {
    id,
    aud: "authenticated",
    email:
      variant === "learner"
        ? "fixture-learner@example.invalid"
        : variant === "learner2"
          ? "fixture-learner2@example.invalid"
          : "auth-ui-fixture@example.invalid",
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
  return {
    oauth_policy_version: 1,
    id: userIdForVariant(variant),
    role: variant === "partner" || variant === "admin" ? variant : "user",
    full_name:
      variant === "learner"
        ? "Ayu Pembelajar"
        : variant === "learner2"
          ? "Bima Pembelajar"
          : "Rani Uji",
    avatar_path: null,
    bio: null,
    portfolio_visibility: "private",
    privacy_settings: {},
    account_status: status,
    partner_verified: variant === "partner",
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
    if (!url.hostname.endsWith(".supabase.co"))
      return originalFetch(input, init);
    const { pathname } = url;
    if (pathname === "/rest/v1/rpc/reserve_auth_attempt") return json(true);
    if (
      pathname.startsWith("/rest/v1/culture") ||
      pathname === "/rest/v1/regeneration_public_summaries"
    ) {
      const data = cultureFixture(url);
      if (data) return data;
    }
    const learningData = learningFixture(url, input, init);
    if (learningData) return learningData;
    if (pathname === "/auth/v1/token") return tokenResponse(url, init);
    return sessionResponse(pathname, input, init);
  };
}
