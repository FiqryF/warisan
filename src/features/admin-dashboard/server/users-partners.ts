import "server-only";
import { privateUrlLifetime } from "@/features/auth/server/session";
import {
  ACCOUNT_STATUS_LABELS,
  OFFICIAL_ADMIN_EMAIL,
  validateAdminAccountStatusChange,
  type AccountStatus,
} from "../schemas";
import {
  recordAdminAuditLog,
  verifyAdminReauthPassword,
  type VerifiedAdminContext,
} from "./guard";
import { createSystemNotification } from "@/features/notifications/server/service";
import { PARTNER_STATUS_LABELS } from "@/features/partners/schemas";

export async function listAdminUsers(
  ctx: VerifiedAdminContext,
  options: {
    search?: string;
    role?: string;
    status?: string;
    page: number;
    pageSize: number;
  },
) {
  const { admin } = ctx;
  const [profilesRes, partnersRes, authUsersRes] = await Promise.all([
    admin
      .from("profiles")
      .select("id, full_name, role, account_status, created_at, updated_at")
      .order("created_at", { ascending: false }),
    admin.from("partners").select("id, owner_id, name, status"),
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }).catch(() => ({
      data: { users: [] },
    })),
  ]);

  const emailById = new Map(
    (authUsersRes.data?.users ?? []).map((u) => [
      u.id,
      { email: u.email ?? null, confirmed: Boolean(u.email_confirmed_at) },
    ]),
  );
  const partnerByOwner = new Map(
    (partnersRes.data ?? []).map((p) => [p.owner_id, p]),
  );

  const q = (options.search ?? "").trim().toLowerCase();
  const filtered = (profilesRes.data ?? [])
    .map((p) => {
      const auth = emailById.get(p.id);
      const partner = partnerByOwner.get(p.id);
      return {
        id: p.id,
        full_name: p.full_name,
        email: auth?.email ?? "—",
        email_confirmed: auth?.confirmed ?? false,
        role: p.role,
        account_status: p.account_status,
        account_status_label:
          ACCOUNT_STATUS_LABELS[p.account_status] ?? p.account_status,
        is_official_admin: auth?.email?.toLowerCase() === OFFICIAL_ADMIN_EMAIL,
        partner_status: partner?.status ?? null,
        partner_name: partner?.name ?? null,
        created_at: p.created_at,
      };
    })
    .filter((u) => {
      if (options.role && options.role !== "all" && u.role !== options.role) {
        return false;
      }
      if (
        options.status &&
        options.status !== "all" &&
        u.account_status !== options.status
      ) {
        return false;
      }
      if (q) {
        return (
          u.full_name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)
        );
      }
      return true;
    });

  const total = filtered.length;
  const start = (options.page - 1) * options.pageSize;
  return {
    items: filtered.slice(start, start + options.pageSize),
    total,
    page: options.page,
    page_size: options.pageSize,
  };
}

export async function updateAdminUserStatus(
  ctx: VerifiedAdminContext,
  targetUserId: string,
  input: {
    account_status: AccountStatus;
    reason: string;
    reauth_password: string;
  },
): Promise<
  | { ok: true; id: string; account_status: AccountStatus }
  | { ok: false; status: number; code: string; message: string }
> {
  const { admin, profile, email } = ctx;

  const reauth = await verifyAdminReauthPassword(email, input.reauth_password);
  if (!reauth.ok) {
    return {
      ok: false,
      status: 403,
      code: "REAUTH_FAILED",
      message: reauth.message,
    };
  }

  const [targetRes, activeAdminsRes, targetAuthRes] = await Promise.all([
    admin
      .from("profiles")
      .select("id, role, account_status")
      .eq("id", targetUserId)
      .maybeSingle(),
    admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin")
      .eq("account_status", "active"),
    admin.auth.admin
      .getUserById(targetUserId)
      .catch(() => ({ data: { user: null } })),
  ]);

  const target = targetRes.data;
  if (!target) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Akun pengguna tidak ditemukan.",
    };
  }

  const guardCheck = validateAdminAccountStatusChange({
    actorId: profile.id,
    targetId: target.id,
    targetEmail: targetAuthRes.data?.user?.email ?? null,
    targetRole: target.role,
    nextStatus: input.account_status,
    activeAdminCount: activeAdminsRes.count ?? 0,
  });

  if (!guardCheck.ok) {
    return {
      ok: false,
      status: 403,
      code: guardCheck.code,
      message: guardCheck.message,
    };
  }

  const { error } = await admin
    .from("profiles")
    .update({ account_status: input.account_status })
    .eq("id", target.id);

  if (error) {
    return {
      ok: false,
      status: 400,
      code: "STATUS_UPDATE_FAILED",
      message: "Status akun gagal diperbarui.",
    };
  }

  await recordAdminAuditLog(admin, {
    actorId: profile.id,
    action: "admin_user_status_updated",
    entityType: "profile",
    entityId: target.id,
    reason: input.reason,
    metadata: {
      previous_status: target.account_status,
      next_status: input.account_status,
    },
  });

  await createSystemNotification({
    userId: target.id,
    type: "system_info",
    title: "Pembaruan Status Akun WARISAN",
    message: `Status akun Anda diperbarui menjadi ${ACCOUNT_STATUS_LABELS[input.account_status] ?? input.account_status}. Catatan: ${input.reason}`,
    href: "/profil",
  });

  return { ok: true, id: target.id, account_status: input.account_status };
}

export async function listAdminPartnersAndVerifications(
  ctx: VerifiedAdminContext,
  statusFilter = "all",
) {
  const { admin } = ctx;
  const [partnersRes, verifsRes] = await Promise.all([
    admin
      .from("partners")
      .select(
        "id, owner_id, name, type, description, contact_info, status, created_at",
      )
      .order("created_at", { ascending: false }),
    admin
      .from("partner_verifications")
      .select("id, partner_id, document_path, status, reviewed_at, created_at")
      .order("created_at", { ascending: false }),
  ]);

  const partners = partnersRes.data ?? [];
  const ownerIds = Array.from(new Set(partners.map((p) => p.owner_id)));
  const { data: owners } =
    ownerIds.length > 0
      ? await admin
          .from("profiles")
          .select("id, full_name, role")
          .in("id", ownerIds)
      : { data: [] };
  const ownerById = new Map((owners ?? []).map((o) => [o.id, o]));

  const verifByPartner = new Map<
    string,
    NonNullable<typeof verifsRes.data>[number][]
  >();
  for (const v of verifsRes.data ?? []) {
    const arr = verifByPartner.get(v.partner_id) ?? [];
    arr.push(v);
    verifByPartner.set(v.partner_id, arr);
  }

  return partners
    .filter((p) => statusFilter === "all" || p.status === statusFilter)
    .map((p) => {
      const owner = ownerById.get(p.owner_id);
      const vList = verifByPartner.get(p.id) ?? [];
      const latest = vList[0] ?? null;
      const contact =
        p.contact_info &&
        typeof p.contact_info === "object" &&
        !Array.isArray(p.contact_info)
          ? (p.contact_info as Record<string, unknown>)
          : {};
      return {
        partner_id: p.id,
        owner_id: p.owner_id,
        owner_name: owner?.full_name ?? "Pemohon WARISAN",
        owner_role: owner?.role ?? "user",
        name: p.name,
        type: p.type,
        description: p.description ?? "",
        region: typeof contact.region === "string" ? contact.region : "—",
        expertise:
          typeof contact.expertise === "string" ? contact.expertise : "—",
        is_demo: Boolean(contact.is_demo),
        partner_status: p.status,
        partner_status_label: PARTNER_STATUS_LABELS[p.status] ?? p.status,
        created_at: p.created_at,
        latest_verification: latest
          ? {
              id: latest.id,
              status: latest.status,
              has_document: Boolean(latest.document_path),
              reviewed_at: latest.reviewed_at,
              created_at: latest.created_at,
            }
          : null,
      };
    });
}

export async function createSignedPartnerDocumentUrl(
  ctx: VerifiedAdminContext,
  verificationId: string,
): Promise<
  | { ok: true; signed_url: string; expires_in_seconds: number }
  | { ok: false; status: number; code: string; message: string }
> {
  const { admin, profile } = ctx;
  const { data: verif } = await admin
    .from("partner_verifications")
    .select("id, partner_id, document_path")
    .eq("id", verificationId)
    .maybeSingle();

  if (!verif?.document_path) {
    return {
      ok: false,
      status: 404,
      code: "DOCUMENT_NOT_FOUND",
      message: "Dokumen verifikasi tidak tersedia.",
    };
  }

  const ttl = await privateUrlLifetime(60);
  if (!ttl)
    return {
      ok: false,
      status: 503,
      code: "SIGNED_URL_FAILED",
      message: "Sesi hampir berakhir.",
    };
  const { data, error } = await admin.storage
    .from("partner-documents")
    .createSignedUrl(verif.document_path, ttl);

  if (error || !data?.signedUrl) {
    return {
      ok: false,
      status: 503,
      code: "SIGNED_URL_FAILED",
      message: "Tautan sementara dokumen gagal dibuat.",
    };
  }

  await recordAdminAuditLog(admin, {
    actorId: profile.id,
    action: "admin_partner_document_viewed",
    entityType: "partner_verification",
    entityId: verif.id,
    metadata: { partner_id: verif.partner_id },
  });

  return { ok: true, signed_url: data.signedUrl, expires_in_seconds: ttl };
}

export async function decideAdminPartnerVerification(
  ctx: VerifiedAdminContext,
  verificationId: string,
  input: {
    decision: "approve" | "reject" | "suspend";
    reason: string;
    reauth_password: string;
  },
): Promise<
  | {
      ok: true;
      partner_id: string;
      partner_status: string;
      verification_status: string;
    }
  | { ok: false; status: number; code: string; message: string }
> {
  const { admin, profile, email } = ctx;
  const reauth = await verifyAdminReauthPassword(email, input.reauth_password);
  if (!reauth.ok) {
    return {
      ok: false,
      status: 403,
      code: "REAUTH_FAILED",
      message: reauth.message,
    };
  }

  const { data: verif } = await admin
    .from("partner_verifications")
    .select("id, partner_id, status")
    .eq("id", verificationId)
    .maybeSingle();

  if (!verif) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Catatan verifikasi mitra tidak ditemukan.",
    };
  }

  const { data: partner } = await admin
    .from("partners")
    .select("id, owner_id, name, status")
    .eq("id", verif.partner_id)
    .maybeSingle();

  if (!partner) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Data mitra tidak ditemukan.",
    };
  }

  if (input.decision === "suspend") {
    if (partner.status !== "verified") {
      return {
        ok: false,
        status: 409,
        code: "INVALID_STATE",
        message: "Hanya mitra berstatus terverifikasi yang dapat ditangguhkan.",
      };
    }
    const { error } = await admin
      .from("partners")
      .update({ status: "suspended" })
      .eq("id", partner.id);
    if (error) {
      return {
        ok: false,
        status: 400,
        code: "UPDATE_FAILED",
        message: "Gagal menangguhkan mitra.",
      };
    }
    await recordAdminAuditLog(admin, {
      actorId: profile.id,
      action: "admin_partner_suspended",
      entityType: "partner",
      entityId: partner.id,
      reason: input.reason,
    });
    await createSystemNotification({
      userId: partner.owner_id,
      type: "partner_status",
      title: "Status Mitra Budaya Ditangguhkan",
      message: `Akses mitra "${partner.name}" sementara ditangguhkan. Alasan: ${input.reason}`,
      href: "/profil#pengajuan-mitra",
    });
    return {
      ok: true,
      partner_id: partner.id,
      partner_status: "suspended",
      verification_status: verif.status,
    };
  }

  // Concurrent / duplicate decision guard: only `pending` verifications can be approved/rejected
  if (verif.status !== "pending") {
    return {
      ok: false,
      status: 409,
      code: "ALREADY_DECIDED",
      message: `Verifikasi ini sudah diputuskan sebelumnya dengan status "${verif.status}".`,
    };
  }

  const nowIso = new Date().toISOString();
  const nextVerifStatus =
    input.decision === "approve" ? "approved" : "rejected";
  const nextPartnerStatus =
    input.decision === "approve" ? "verified" : "rejected";

  // Conditional atomic update on `status = 'pending'` prevents race conditions
  const { data: updatedVerif, error: vErr } = await admin
    .from("partner_verifications")
    .update({
      status: nextVerifStatus,
      reviewed_at: nowIso,
      reviewer_id: profile.id,
    })
    .eq("id", verif.id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (vErr) {
    process.stderr.write(
      JSON.stringify({
        event: "partner_verification_decision_failed",
        code: vErr.code,
      }) + "\n",
    );
    return {
      ok: false,
      status: 503,
      code: "UPDATE_FAILED",
      message:
        "Keputusan belum dapat disimpan. Muat ulang daftar verifikasi dan coba lagi.",
    };
  }
  if (!updatedVerif) {
    return {
      ok: false,
      status: 409,
      code: "CONCURRENT_CONFLICT",
      message: "Keputusan verifikasi gagal karena status sudah berubah.",
    };
  }

  const { error: pErr } = await admin
    .from("partners")
    .update({ status: nextPartnerStatus })
    .eq("id", partner.id);

  if (pErr) {
    // Compensating rollback to keep verification & partner consistent
    await admin
      .from("partner_verifications")
      .update({ status: "pending", reviewed_at: null, reviewer_id: null })
      .eq("id", verif.id);
    return {
      ok: false,
      status: 500,
      code: "CONSISTENCY_ROLLBACK",
      message:
        "Gagal memperbarui status mitra; perubahan dibatalkan secara aman.",
    };
  }

  if (input.decision === "approve") {
    const { error: roleErr } = await admin
      .from("profiles")
      .update({ role: "partner" })
      .eq("id", partner.owner_id)
      .neq("role", "admin");

    if (roleErr) {
      await admin
        .from("partners")
        .update({ status: "pending" })
        .eq("id", partner.id);
      await admin
        .from("partner_verifications")
        .update({ status: "pending", reviewed_at: null, reviewer_id: null })
        .eq("id", verif.id);
      return {
        ok: false,
        status: 500,
        code: "ROLE_PROMOTION_FAILED",
        message:
          "Gagal mempromosikan peran mitra; seluruh perubahan dibatalkan.",
      };
    }
  }

  await recordAdminAuditLog(admin, {
    actorId: profile.id,
    action:
      input.decision === "approve"
        ? "admin_partner_approved"
        : "admin_partner_rejected",
    entityType: "partner_verification",
    entityId: verif.id,
    reason: input.reason,
    metadata: {
      partner_id: partner.id,
      owner_id: partner.owner_id,
      partner_status: nextPartnerStatus,
    },
  });

  await createSystemNotification({
    userId: partner.owner_id,
    type: "partner_status",
    title:
      input.decision === "approve"
        ? "Pengajuan Mitra Budaya Disetujui"
        : "Pengajuan Mitra Budaya Ditolak",
    message:
      input.decision === "approve"
        ? `Selamat! "${partner.name}" kini berstatus Mitra Terverifikasi. Anda dapat masuk ulang untuk mengakses Dasbor Mitra.`
        : `Pengajuan "${partner.name}" belum dapat disetujui. Catatan Admin: ${input.reason}`,
    href: input.decision === "approve" ? "/mitra" : "/profil#pengajuan-mitra",
  });

  return {
    ok: true,
    partner_id: partner.id,
    partner_status: nextPartnerStatus,
    verification_status: nextVerifStatus,
  };
}
