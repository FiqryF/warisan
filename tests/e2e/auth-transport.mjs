import { Buffer } from "node:buffer";
import process from "node:process";
import { URL } from "node:url";

// Test-only responses for the two guarded screens in the local browser suite.
const fixtureHost = "https://oauthfixture.supabase.co";
const originalFetch = globalThis.fetch;
const expectedBearer = Buffer.from("synthetic-auth-ui-fixture").toString(
  "base64url",
);

if (process.env.NEXT_PUBLIC_SUPABASE_URL === fixtureHost) {
  globalThis.fetch = async (input, init) => {
    const url = new URL(
      input instanceof globalThis.Request ? input.url : input,
    );
    if (!url.hostname.endsWith(".supabase.co"))
      return originalFetch(input, init);

    const headers = new globalThis.Headers(
      init?.headers ??
        (input instanceof globalThis.Request ? input.headers : undefined),
    );
    const auth = headers.get("authorization") ?? "";
    if (!auth.endsWith("." + expectedBearer))
      return globalThis.Response.json(
        { message: "Fixture session missing" },
        { status: 401 },
      );

    if (url.pathname === "/auth/v1/user") {
      return globalThis.Response.json({
        id: "2bd7b990-89d3-42db-8aad-fe2a3b8129c1",
        aud: "authenticated",
        email: "auth-ui-fixture@example.invalid",
        email_confirmed_at: "2026-01-01T00:00:00Z",
        app_metadata: {},
        user_metadata: {},
        created_at: "2026-01-01T00:00:00Z",
      });
    }
    if (url.pathname === "/rest/v1/rpc/current_auth_context") {
      return globalThis.Response.json({
        state: "consent_required",
        oauth_policy_version: 1,
      });
    }
    return globalThis.Response.json(
      { message: "Fixture endpoint not implemented" },
      { status: 404 },
    );
  };
}
