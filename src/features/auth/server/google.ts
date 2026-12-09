import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { readSupabaseUrl } from "@/config/public-env";
import {
  createRequestSupabaseClient,
  googleAuthStorageKey,
} from "@/lib/supabase/server";
import { googleFlowMode, type GoogleFlowMode } from "../policy";
import { readAccount } from "./account";
import { flowCookie } from "./flow";
import { authCallbackUrl } from "./origin";

const attemptCookie = "warisan-google-attempt";
const codeSchema = z.uuid();

export function googleEntry(
  mode: GoogleFlowMode,
  status: "cancelled" | "invalid" | "unavailable" | "password",
) {
  const page = mode === "register" ? "/daftar" : "/masuk";
  return page + "?google=" + status;
}

export async function startGoogleFlow(mode: GoogleFlowMode) {
  const client = await createRequestSupabaseClient({
    google: true,
    writeCookies: true,
  });
  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: authCallbackUrl(),
      scopes: "openid email profile",
      queryParams: { prompt: "select_account" },
      skipBrowserRedirect: true,
    },
  });
  if (error || !data.url) return googleEntry(mode, "unavailable");
  const location = new URL(data.url);
  const url = readSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (location.origin !== url || location.pathname !== "/auth/v1/authorize")
    return googleEntry(mode, "unavailable");
  (await cookies()).set(attemptCookie, mode, flowCookie(600));
  return location.href;
}

export async function completeGoogleFlow(params: URLSearchParams) {
  const jar = await cookies();
  const mode = googleFlowMode.safeParse(jar.get(attemptCookie)?.value);
  if (!mode.success) return googleEntry("login", "invalid");
  jar.set(attemptCookie, "", flowCookie(0));

  const clearVerifier = () =>
    jar.set(googleAuthStorageKey + "-code-verifier", "", flowCookie(0));
  if (params.has("error")) {
    clearVerifier();
    const keys = [...params.keys()];
    const genuineError =
      keys.length === new Set(keys).size &&
      keys.every((key) =>
        ["error", "error_code", "error_description"].includes(key),
      );
    return googleEntry(
      mode.data,
      genuineError && params.get("error") === "access_denied"
        ? "cancelled"
        : "invalid",
    );
  }

  const code = codeSchema.safeParse(params.get("code"));
  if ([...params].length !== 1 || !code.success) {
    clearVerifier();
    return googleEntry(mode.data, "invalid");
  }
  try {
    const isolated = await createRequestSupabaseClient({
      google: true,
      writeCookies: true,
    });
    const exchange = await isolated.auth.exchangeCodeForSession(code.data);
    clearVerifier();
    if (exchange.error || !exchange.data.session)
      return googleEntry(mode.data, "invalid");
    const claims = await isolated.auth.getClaims(
      exchange.data.session.access_token,
    );
    if (
      claims.error ||
      !claims.data?.claims.amr?.some(
        (entry) => typeof entry === "object" && entry.method === "oauth",
      )
    ) {
      await isolated.auth.signOut({ scope: "local" });
      return googleEntry(mode.data, "invalid");
    }
    const account = await readAccount(isolated, true);
    if (account.state !== "allowed" && account.state !== "consent_required") {
      await isolated.auth.signOut({ scope: "local" });
      return googleEntry(
        mode.data,
        account.state === "password_required" ? "password" : "invalid",
      );
    }

    const normal = await createRequestSupabaseClient({ writeCookies: true });
    const { access_token, refresh_token } = exchange.data.session;
    const published = await normal.auth.setSession({
      access_token,
      refresh_token,
    });
    if (published.error) {
      await isolated.auth.signOut({ scope: "local" });
      return googleEntry(mode.data, "unavailable");
    }
    if (account.state === "allowed") return account.destination;
    return "/lengkapi-pendaftaran";
  } catch {
    clearVerifier();
    return googleEntry(mode.data, "unavailable");
  }
}
