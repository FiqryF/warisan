import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/types/database.generated";
import { parseSupabasePublicEnv } from "@/config/public-env";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { readAccount } from "@/features/auth/server/account";

type AllowedAccount = Extract<
  Awaited<ReturnType<typeof readAccount>>,
  { state: "allowed" }
>;

export interface VerifiedAdminContext {
  readonly client: SupabaseClient<Database>;
  readonly admin: SupabaseClient<Database>;
  readonly profile: AllowedAccount["profile"];
  readonly email: string;
}

export type AdminGuardResult =
  | { ok: true; ctx: VerifiedAdminContext }
  | { ok: false; status: 401 | 403; code: string; message: string };

/**
 * Enforces strict Admin authorization on every `/api/v1/admin/*` route:
 * - Valid authenticated session
 * - Active account status (`readAccount` enforces password-only auth for Admin!)
 * - `profile.role === "admin"`
 */
export async function requireAdminApi(): Promise<AdminGuardResult> {
  const client = await createRequestSupabaseClient();
  const account = await readAccount(client);

  if (account.state === "guest") {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHENTICATED",
      message: "Masuk sebagai Administrator WARISAN untuk melanjutkan.",
    };
  }

  if (account.state !== "allowed" || account.profile.role !== "admin") {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      message:
        "Hanya Administrator aktif terotorisasi yang dapat mengakses fitur ini.",
    };
  }

  const admin = createPrivilegedSupabaseClient();
  return {
    ok: true,
    ctx: {
      client,
      admin,
      profile: account.profile,
      email: account.email,
    },
  };
}

/**
 * Password-based reauthentication for sensitive Admin actions (per SDD; NO 2FA/MFA).
 * Never logs or persists the password.
 */
export async function verifyAdminReauthPassword(
  email: string | undefined,
  password: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!email) {
    return {
      ok: false,
      message: "Identitas email Administrator tidak ditemukan.",
    };
  }
  try {
    const { url, key } = parseSupabasePublicEnv({
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    });
    const stateless = createClient<Database>(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    const { data, error } = await stateless.auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data.user) {
      return {
        ok: false,
        message: "Verifikasi ulang kata sandi Administrator gagal.",
      };
    }
    // The isolated password check must not leave a second active session.
    await stateless.auth.signOut({ scope: "local" });
    return { ok: true };
  } catch {
    return {
      ok: false,
      message: "Layanan verifikasi ulang sementara tidak tersedia.",
    };
  }
}

/**
 * Append-only administrative audit logger. Never stores passwords, tokens, or secrets.
 */
export async function recordAdminAuditLog(
  admin: SupabaseClient<Database>,
  params: {
    actorId: string;
    action: string;
    entityType: string;
    entityId: string;
    reason?: string;
    outcome?: "success" | "rejected" | "failed";
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  await admin.from("audit_logs").insert({
    actor_id: params.actorId,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId,
    metadata: {
      ...(params.metadata ?? {}),
      ...(params.reason ? { reason: params.reason } : {}),
      outcome: params.outcome ?? "success",
    } as NonNullable<Json>,
  });
}
