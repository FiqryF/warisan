import "server-only";
import { inspectSession } from "./session";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import {
  accountProfile,
  canAccess,
  destinations,
  oauthContext,
  type ApplicationRole,
} from "../policy";

export type RequestAuth = Awaited<
  ReturnType<typeof createRequestSupabaseClient>
>;

export async function readAccount(
  client: RequestAuth,
  requireGooglePolicy = false,
) {
  const { data, error } = await client.auth.getUser();
  if (
    error &&
    (error.status === 0 || error.status === 429 || (error.status ?? 0) >= 500)
  )
    return { state: "unavailable" } as const;
  if (!data.user || error) return { state: "guest" } as const;
  if (!data.user.email_confirmed_at || !data.user.email)
    return { state: "denied" } as const;
  try {
    if (!(await inspectSession(client)))
      return { state: "guest", expired: true } as const;
  } catch {
    return { state: "unavailable" } as const;
  }
  const result = await client.rpc("current_auth_context");
  // A suspended account also returns a null context. Only the session RPC
  // can distinguish a concurrent expiry from a role or status denial.
  if (!result.error && result.data === null) {
    try {
      return (await inspectSession(client))
        ? ({ state: "denied" } as const)
        : ({ state: "guest", expired: true } as const);
    } catch {
      return { state: "unavailable" } as const;
    }
  }
  if (result.error) return { state: "unavailable" } as const;
  const oauth = oauthContext.safeParse(result.data);
  if (requireGooglePolicy && !oauth.success)
    return { state: "denied" } as const;
  if (oauth.success && oauth.data.state)
    return { state: oauth.data.state } as const;
  const profile = accountProfile.safeParse(result.data);
  if (
    !profile.success ||
    data.user.id !== profile.data.id ||
    profile.data.account_status !== "active" ||
    (profile.data.role === "partner" && !profile.data.partner_verified)
  )
    return { state: "denied" } as const;
  return {
    state: "allowed",
    profile: profile.data,
    email: data.user.email,
    destination: destinations[profile.data.role],
  } as const;
}

export const readPageAccount = cache(async () => {
  const tokens = (await cookies()).getAll();
  if (
    !tokens.some(({ name }) => /^sb-[a-z0-9]+-auth-token(?:\.\d+)?$/.test(name))
  )
    return { state: "guest" } as const;
  try {
    return await readAccount(await createRequestSupabaseClient());
  } catch {
    return { state: "unavailable" } as const;
  }
});

export async function requirePageAccount(role?: ApplicationRole) {
  const account = await readPageAccount();
  if (account.state === "guest")
    redirect("expired" in account ? "/masuk?status=expired" : "/masuk");
  if (account.state === "consent_required") redirect("/lengkapi-pendaftaran");
  if (account.state !== "allowed" || !canAccess(account.profile.role, role))
    redirect("/akses-ditolak");
  return account;
}
