import { describe, expect, it } from "vitest";
import {
  OFFICIAL_ADMIN_EMAIL,
  adminKnowledgeSourceCreateSchema,
  adminPartnerDecisionSchema,
  adminUserStatusSchema,
  canAdminTransitionPublication,
  computeAdminFinancialSummary,
  validateAdminAccountStatusChange,
  validateExternalKnowledgeUrl,
} from "@/features/admin-dashboard/schemas";

describe("Phase 7.14 — Admin Dashboard unit tests", () => {
  describe("Admin & Last Active Admin protection", () => {
    it("blocks self-lockout, official Admin deactivation, and disabling last active Admin", () => {
      // Self lockout
      expect(
        validateAdminAccountStatusChange({
          actorId: "admin-1",
          targetId: "admin-1",
          targetEmail: "other@example.com",
          targetRole: "admin",
          nextStatus: "suspended",
          activeAdminCount: 2,
        }).ok,
      ).toBe(false);

      // Official Admin protection
      expect(
        validateAdminAccountStatusChange({
          actorId: "admin-2",
          targetId: "admin-official",
          targetEmail: OFFICIAL_ADMIN_EMAIL,
          targetRole: "admin",
          nextStatus: "deactivated",
          activeAdminCount: 2,
        }).ok,
      ).toBe(false);

      // Last active Admin protection
      expect(
        validateAdminAccountStatusChange({
          actorId: "admin-2",
          targetId: "admin-1",
          targetEmail: "admin1@example.com",
          targetRole: "admin",
          nextStatus: "suspended",
          activeAdminCount: 1,
        }).ok,
      ).toBe(false);

      // Valid suspension of regular user
      expect(
        validateAdminAccountStatusChange({
          actorId: "admin-1",
          targetId: "user-99",
          targetEmail: "user@example.com",
          targetRole: "user",
          nextStatus: "suspended",
          activeAdminCount: 1,
        }),
      ).toEqual({ ok: true });
    });
  });

  describe("Admin publication state machine", () => {
    it("allows valid transitions and rejects invalid transitions", () => {
      expect(
        canAdminTransitionPublication("pending_review", "publish"),
      ).toEqual({
        ok: true,
        nextStatus: "published",
      });
      expect(canAdminTransitionPublication("pending_review", "reject")).toEqual(
        {
          ok: true,
          nextStatus: "rejected",
        },
      );
      expect(canAdminTransitionPublication("published", "archive")).toEqual({
        ok: true,
        nextStatus: "archived",
      });
      expect(
        canAdminTransitionPublication("rejected", "restore_draft"),
      ).toEqual({
        ok: true,
        nextStatus: "draft",
      });
      expect(canAdminTransitionPublication("archived", "publish").ok).toBe(
        false,
      );
    });
  });

  describe("External AI Knowledge Source SSRF protection", () => {
    it("accepts public HTTPS URLs and blocks HTTP, localhost, private IPs, and cloud metadata", () => {
      expect(
        validateExternalKnowledgeUrl(
          "https://warisanbudaya.kemdikbud.go.id/detail",
        ).ok,
      ).toBe(true);
      expect(validateExternalKnowledgeUrl("").ok).toBe(true);

      expect(
        validateExternalKnowledgeUrl("http://warisanbudaya.kemdikbud.go.id").ok,
      ).toBe(false);
      expect(
        validateExternalKnowledgeUrl("https://localhost:3000/secret").ok,
      ).toBe(false);
      expect(validateExternalKnowledgeUrl("https://127.0.0.1/admin").ok).toBe(
        false,
      );
      expect(
        validateExternalKnowledgeUrl(
          "https://169.254.169.254/latest/meta-data/",
        ).ok,
      ).toBe(false);
      expect(validateExternalKnowledgeUrl("https://10.0.0.5/internal").ok).toBe(
        false,
      );
      expect(
        validateExternalKnowledgeUrl("https://192.168.1.1/router").ok,
      ).toBe(false);
    });
  });

  describe("Admin schemas & Sandbox financial summary", () => {
    it("validates reauthentication & reason requirements on sensitive schemas", () => {
      expect(
        adminUserStatusSchema.safeParse({
          account_status: "suspended",
          reason: "Pelanggaran ketentuan komunitas.",
          reauth_password: "ValidPassword1",
        }).success,
      ).toBe(true);
      expect(
        adminUserStatusSchema.safeParse({
          account_status: "suspended",
          reason: "ok",
          reauth_password: "123",
        }).success,
      ).toBe(false);

      expect(
        adminPartnerDecisionSchema.safeParse({
          decision: "approve",
          reason: "Dokumen legalitas dan profil komunitas telah diverifikasi.",
          reauth_password: "ValidPassword1",
        }).success,
      ).toBe(true);

      expect(
        adminKnowledgeSourceCreateSchema.safeParse({
          title: "Ensiklopedia Batik Nusantara",
          publisher: "Kemendikbudristek",
          source_type: "official_publication",
          source_url: "https://warisanbudaya.kemdikbud.go.id",
          license_info: "Domain Publik",
          ai_allowed: true,
        }).success,
      ).toBe(true);
    });

    it("computes Sandbox financial summary with 0% dev commission", () => {
      const sum = computeAdminFinancialSummary([
        { status: "confirmed", amount: 100000, is_free: false },
        { status: "pending", amount: 50000, is_free: false },
      ]);
      expect(sum.gross_recorded_idr).toBe(100000);
      expect(sum.platform_fee_idr).toBe(0);
      expect(sum.is_sandbox).toBe(true);
    });
  });
});
