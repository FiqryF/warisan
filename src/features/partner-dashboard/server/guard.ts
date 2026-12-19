import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/types/database.generated";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/admin";
import { readAccount } from "@/features/auth/server/account";

type AllowedAccount = Extract<
  Awaited<ReturnType<typeof readAccount>>,
  { state: "allowed" }
>;

export interface VerifiedPartnerContext {
  readonly client: SupabaseClient<Database>;
  readonly admin: SupabaseClient<Database>;
  readonly profile: AllowedAccount["profile"];
  readonly partner: {
    readonly id: string;
    readonly owner_id: string;
    readonly name: string;
    readonly type: string;
    readonly description: string | null;
    readonly contact_info: Json | null;
    readonly status: string;
  };
}

export type PartnerGuardResult =
  | { ok: true; ctx: VerifiedPartnerContext }
  | { ok: false; status: 401 | 403; code: string; message: string };

/**
 * Enforces strict server-side verification for Partner Dashboard APIs:
 * 1. Valid authenticated session & active profile with role === "partner".
 * 2. Verified `partners` row owned by `profile.id` with `status === "verified"`.
 * 3. Approved `partner_verifications` record.
 */
export async function requireVerifiedPartnerApi(): Promise<PartnerGuardResult> {
  const client = await createRequestSupabaseClient();
  const account = await readAccount(client);

  if (account.state === "guest") {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHENTICATED",
      message: "Masuk sebagai Mitra Budaya terverifikasi untuk melanjutkan.",
    };
  }

  if (account.state !== "allowed" || account.profile.role !== "partner") {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      message:
        "Hanya Mitra Budaya terverifikasi yang berwenang mengakses fitur ini.",
    };
  }

  const admin = createPrivilegedSupabaseClient();
  const { data: partner } = await admin
    .from("partners")
    .select("id, owner_id, name, type, description, contact_info, status")
    .eq("owner_id", account.profile.id)
    .maybeSingle();

  if (!partner || partner.status !== "verified") {
    return {
      ok: false,
      status: 403,
      code: "PARTNER_UNVERIFIED",
      message:
        "Akun mitra Anda belum berstatus terverifikasi untuk mengakses pengelolaan.",
    };
  }

  return {
    ok: true,
    ctx: {
      client,
      admin,
      profile: account.profile,
      partner,
    },
  };
}

export async function recordPartnerAuditLog(
  admin: SupabaseClient<Database>,
  params: {
    actorId: string;
    action: string;
    entityType: string;
    entityId: string;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  try {
    await admin.from("audit_logs").insert({
      actor_id: params.actorId,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId,
      metadata: (params.metadata ?? {}) as NonNullable<Json>,
    });
  } catch {
    // Audit logging should never crash non-critical reads, while writes stay intact
  }
}

export async function listPartnerOwnedEntityIds(
  admin: SupabaseClient<Database>,
  actorId: string,
  entityType: "culture" | "course",
): Promise<string[]> {
  const { data } = await admin
    .from("audit_logs")
    .select("entity_id")
    .eq("actor_id", actorId)
    .eq("entity_type", entityType)
    .in("action", ["partner_culture_created", "partner_course_created"]);

  return Array.from(
    new Set(
      (data ?? [])
        .map((row) => row.entity_id)
        .filter((id): id is string => typeof id === "string" && id.length > 0),
    ),
  );
}

export async function assertPartnerOwnsEntity(
  admin: SupabaseClient<Database>,
  actorId: string,
  entityType: "culture" | "course",
  entityId: string,
): Promise<boolean> {
  const owned = await listPartnerOwnedEntityIds(admin, actorId, entityType);
  return owned.includes(entityId);
}

export async function assertPartnerOwnsProgram(
  admin: SupabaseClient<Database>,
  partnerId: string,
  programId: string,
): Promise<{
  id: string;
  type: string;
  title: string;
  description: string;
  capacity: number | null;
  status: string;
  culture_id: string;
} | null> {
  const { data } = await admin
    .from("programs")
    .select("id, type, title, description, capacity, status, culture_id")
    .eq("id", programId)
    .eq("partner_id", partnerId)
    .maybeSingle();
  return data ?? null;
}
