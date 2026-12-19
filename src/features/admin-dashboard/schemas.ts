import { z } from "zod";
import {
  computePartnerFinancialSummary,
  type PartnerFinancialSummary,
} from "@/features/partner-dashboard/schemas";

export const uuidSchema = z.uuid();

export const OFFICIAL_ADMIN_EMAIL = "warisanusantaralch@gmail.com";

export const ACCOUNT_STATUSES = ["active", "suspended", "deactivated"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const ACCOUNT_STATUS_LABELS: Record<string, string> = {
  active: "Aktif",
  suspended: "Ditangguhkan",
  deactivated: "Dinonaktifkan",
};

export const adminUserStatusSchema = z.strictObject({
  account_status: z.enum(ACCOUNT_STATUSES),
  reason: z
    .string()
    .trim()
    .min(5, "Alasan tindakan minimal 5 karakter.")
    .max(500),
  reauth_password: z.string().min(6, "Konfirmasi kata sandi Admin diperlukan."),
});

export const adminPartnerDecisionSchema = z.strictObject({
  decision: z.enum(["approve", "reject", "suspend"]),
  reason: z
    .string()
    .trim()
    .min(5, "Alasan keputusan minimal 5 karakter.")
    .max(500),
  reauth_password: z.string().min(6, "Konfirmasi kata sandi Admin diperlukan."),
});

export const adminModerationDecisionSchema = z.strictObject({
  decision: z.enum(["publish", "reject", "archive", "restore_draft"]),
  reason: z
    .string()
    .trim()
    .min(3, "Catatan moderasi minimal 3 karakter.")
    .max(500),
});

export const adminReviewStatusSchema = z.strictObject({
  status: z.enum(["published", "rejected", "archived"]),
  reason: z
    .string()
    .trim()
    .min(3, "Alasan moderasi minimal 3 karakter.")
    .max(500),
});

export const adminCompetencyRevokeSchema = z.strictObject({
  action: z.literal("revoke"),
  reason: z
    .string()
    .trim()
    .min(10, "Alasan pencabutan minimal 10 karakter.")
    .max(500),
  reauth_password: z.string().min(6, "Konfirmasi kata sandi Admin diperlukan."),
});

export const adminKnowledgeSourceCreateSchema = z.strictObject({
  title: z.string().trim().min(3).max(255),
  publisher: z.string().trim().min(2).max(255),
  source_type: z.enum([
    "culture_archive",
    "official_publication",
    "academic_reference",
    "institutional_doc",
  ]),
  source_url: z.string().trim().url().optional().or(z.literal("")),
  license_info: z.string().trim().min(3).max(255),
  content_text: z.string().trim().min(50).max(20000).optional(),
  ai_allowed: z.boolean().default(true),
});

export const adminKnowledgeSourceUpdateSchema = z.strictObject({
  action: z.enum(["approve_publish", "deactivate", "archive", "update_meta"]),
  title: z.string().trim().min(3).max(255).optional(),
  publisher: z.string().trim().min(2).max(255).optional(),
  ai_allowed: z.boolean().optional(),
  reason: z.string().trim().min(3).max(500).optional(),
});

/**
 * Protects official Admin identity & prevents disabling self or last active Admin.
 */
export function validateAdminAccountStatusChange(params: {
  actorId: string;
  targetId: string;
  targetEmail: string | null;
  targetRole: string;
  nextStatus: AccountStatus;
  activeAdminCount: number;
}): { ok: true } | { ok: false; code: string; message: string } {
  if (params.actorId === params.targetId && params.nextStatus !== "active") {
    return {
      ok: false,
      code: "SELF_LOCKOUT_FORBIDDEN",
      message:
        "Administrator tidak dapat menangguhkan atau menonaktifkan akunnya sendiri.",
    };
  }

  if (
    params.targetEmail?.toLowerCase() === OFFICIAL_ADMIN_EMAIL &&
    params.nextStatus !== "active"
  ) {
    return {
      ok: false,
      code: "OFFICIAL_ADMIN_PROTECTED",
      message:
        "Akun Administrator resmi WARISAN tidak dapat dinonaktifkan atau ditangguhkan.",
    };
  }

  if (
    params.targetRole === "admin" &&
    params.nextStatus !== "active" &&
    params.activeAdminCount <= 1
  ) {
    return {
      ok: false,
      code: "LAST_ADMIN_PROTECTED",
      message:
        "Tidak dapat menonaktifkan satu-satunya Administrator aktif pada platform.",
    };
  }

  return { ok: true };
}

/**
 * Validates Admin publication state machine transitions matching PostgreSQL `guard_publication`.
 */
export function canAdminTransitionPublication(
  current: string,
  decision: "publish" | "reject" | "archive" | "restore_draft",
): { ok: true; nextStatus: string } | { ok: false; message: string } {
  if (decision === "publish") {
    if (current === "pending_review" || current === "draft") {
      return { ok: true, nextStatus: "published" };
    }
    return {
      ok: false,
      message: `Konten berstatus "${current}" tidak dapat langsung dipublikasikan.`,
    };
  }
  if (decision === "reject") {
    if (current === "pending_review" || current === "draft") {
      return { ok: true, nextStatus: "rejected" };
    }
    return {
      ok: false,
      message: `Konten berstatus "${current}" tidak dapat ditolak.`,
    };
  }
  if (decision === "archive") {
    if (current === "published") {
      return { ok: true, nextStatus: "archived" };
    }
    return {
      ok: false,
      message: "Hanya konten yang telah dipublikasikan yang dapat diarsipkan.",
    };
  }
  if (decision === "restore_draft") {
    if (current === "rejected") {
      return { ok: true, nextStatus: "draft" };
    }
    return {
      ok: false,
      message:
        "Hanya konten berstatus ditolak yang dapat dikembalikan ke draf.",
    };
  }
  return { ok: false, message: "Keputusan moderasi tidak dikenal." };
}

/**
 * SSRF protection for external knowledge source URLs submitted by Admin.
 * Blocks non-HTTPS, localhost, loopback, private IPv4/IPv6 ranges, and cloud metadata endpoints.
 */
export function validateExternalKnowledgeUrl(
  rawUrl: string,
): { ok: true; normalized: string } | { ok: false; message: string } {
  if (!rawUrl.trim()) {
    return { ok: true, normalized: "" };
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, message: "Format URL sumber tidak valid." };
  }
  if (parsed.protocol !== "https:") {
    return {
      ok: false,
      message: "URL sumber eksternal wajib menggunakan protokol HTTPS.",
    };
  }
  const host = parsed.hostname.toLowerCase();
  const blockedHosts = new Set([
    "localhost",
    "127.0.0.1",
    "0.0.0.0",
    "::1",
    "[::1]",
    "169.254.169.254",
    "metadata.google.internal",
    "metadata.goog",
  ]);
  if (
    blockedHosts.has(host) ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^127\./.test(host) ||
    /^169\.254\./.test(host)
  ) {
    return {
      ok: false,
      message:
        "URL tujuan jaringan lokal/privat atau metadata cloud ditolak (perlindungan SSRF).",
    };
  }
  return { ok: true, normalized: parsed.toString() };
}

export function computeAdminFinancialSummary(
  rows: readonly { status: string; amount: number; is_free: boolean }[],
): PartnerFinancialSummary {
  return computePartnerFinancialSummary(rows);
}
