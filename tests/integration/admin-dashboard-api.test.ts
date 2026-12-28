import { beforeEach, describe, expect, it, vi } from "vitest";
import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

const guardMocks = vi.hoisted(() => ({
  requireAdminApi: vi.fn(),
}));
const originMocks = vi.hoisted(() => ({
  appOrigin: vi.fn(),
}));
const overviewMocks = vi.hoisted(() => ({
  readAdminOverviewData: vi.fn(),
  readAdminPlatformStatistics: vi.fn(),
  listAdminAuditLogs: vi.fn(),
}));
const usersPartnersMocks = vi.hoisted(() => ({
  listAdminUsers: vi.fn(),
  updateAdminUserStatus: vi.fn(),
  listAdminPartnersAndVerifications: vi.fn(),
  createSignedPartnerDocumentUrl: vi.fn(),
  decideAdminPartnerVerification: vi.fn(),
}));
const moderationMocks = vi.hoisted(() => ({
  listAdminCultures: vi.fn(),
  moderateAdminCulture: vi.fn(),
  listAdminLearningCourses: vi.fn(),
  moderateAdminLearningCourse: vi.fn(),
  listAdminPrograms: vi.fn(),
  moderateAdminProgram: vi.fn(),
}));
const opsMocks = vi.hoisted(() => ({
  moderateAdminReview: vi.fn(),
  revokeAdminCompetencyValidation: vi.fn(),
  listAdminTransactions: vi.fn(),
  listAdminKnowledgeSources: vi.fn(),
  createAdminKnowledgeSource: vi.fn(),
  updateAdminKnowledgeSource: vi.fn(),
  ingestAdminKnowledgeSource: vi.fn(),
  readAdminAiMonitoringData: vi.fn(),
}));

vi.mock("@/features/admin-dashboard/server/guard", () => guardMocks);
vi.mock("@/features/auth/server/origin", () => originMocks);
vi.mock("@/features/admin-dashboard/server/overview", () => overviewMocks);
vi.mock(
  "@/features/admin-dashboard/server/users-partners",
  () => usersPartnersMocks,
);
vi.mock("@/features/admin-dashboard/server/moderation", () => moderationMocks);
vi.mock("@/features/admin-dashboard/server/operations", () => opsMocks);

import { GET as getOverview } from "@/app/api/v1/admin/overview/route";
import { GET as listUsers } from "@/app/api/v1/admin/users/route";
import { PATCH as patchUserStatus } from "@/app/api/v1/admin/users/[id]/status/route";
import { GET as listPartners } from "@/app/api/v1/admin/partners/route";
import {
  GET as getVerifDoc,
  POST as decideVerif,
} from "@/app/api/v1/admin/verifications/[id]/decision/route";
import {
  GET as listCultures,
  PATCH as moderateCulture,
} from "@/app/api/v1/admin/cultures/route";
import {
  GET as listCourses,
  PATCH as moderateCourse,
} from "@/app/api/v1/admin/courses/route";
import {
  GET as listPrograms,
  PATCH as moderateProgram,
} from "@/app/api/v1/admin/programs/route";
import { PATCH as moderateReview } from "@/app/api/v1/admin/reviews/[id]/status/route";
import { PATCH as revokeComp } from "@/app/api/v1/admin/competencies/[id]/route";
import { GET as listTx } from "@/app/api/v1/admin/transactions/route";
import {
  GET as listKs,
  POST as createKs,
} from "@/app/api/v1/admin/knowledge-sources/route";
import { PATCH as updateKs } from "@/app/api/v1/admin/knowledge-sources/[id]/route";
import { POST as ingestKs } from "@/app/api/v1/admin/knowledge-sources/[id]/ingest/route";
import { GET as getAiMon } from "@/app/api/v1/admin/ai-monitoring/route";
import { GET as getStats } from "@/app/api/v1/admin/statistics/route";
import { GET as getAudits } from "@/app/api/v1/admin/audit-logs/route";

const ID = "11111111-1111-4111-8111-111111111111";

function mockAdmin() {
  originMocks.appOrigin.mockReturnValue("http://localhost:3000");
  guardMocks.requireAdminApi.mockResolvedValue({
    ok: true,
    ctx: {
      client: {},
      admin: {},
      profile: { id: ID, role: "admin", full_name: "Admin Uji" },
      email: "admin-fixture@example.invalid",
    },
  });
}

describe("Phase 7.14 — Admin Dashboard REST API integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAdmin();
  });

  it("blocks non-admin access and serves overview, statistics, and audit logs to Admin", async () => {
    guardMocks.requireAdminApi.mockResolvedValueOnce({
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      message: "Khusus Admin",
    });
    expect((await getOverview()).status).toBe(403);

    overviewMocks.readAdminOverviewData.mockResolvedValue({ metrics: {} });
    expect((await getOverview()).status).toBe(200);

    overviewMocks.readAdminPlatformStatistics.mockResolvedValue({
      period: "all",
    });
    expect(
      (
        await getStats(
          new NextRequest("http://localhost:3000/api/v1/admin/statistics"),
        )
      ).status,
    ).toBe(200);
    overviewMocks.listAdminAuditLogs.mockResolvedValue({ items: [], total: 0 });
    expect(
      (
        await getAudits(
          new NextRequest("http://localhost:3000/api/v1/admin/audit-logs"),
        )
      ).status,
    ).toBe(200);
  });

  it("manages user status with reauth & partner verification signed URL + atomic decision", async () => {
    usersPartnersMocks.listAdminUsers.mockResolvedValue({
      items: [],
      total: 0,
    });
    expect(
      (
        await listUsers(
          new NextRequest("http://localhost:3000/api/v1/admin/users"),
        )
      ).status,
    ).toBe(200);
    usersPartnersMocks.updateAdminUserStatus.mockResolvedValue({
      ok: true,
      id: ID,
      account_status: "suspended",
    });
    expect(
      (
        await patchUserStatus(
          new NextRequest(
            `http://localhost:3000/api/v1/admin/users/${ID}/status`,
            {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                origin: "http://localhost:3000",
              },
              body: JSON.stringify({
                account_status: "suspended",
                reason: "Pelanggaran aturan",
                reauth_password: "AdminPassword!",
              }),
            },
          ),
          { params: Promise.resolve({ id: ID }) },
        )
      ).status,
    ).toBe(200);

    usersPartnersMocks.listAdminPartnersAndVerifications.mockResolvedValue([]);
    expect(
      (
        await listPartners(
          new NextRequest("http://localhost:3000/api/v1/admin/partners"),
        )
      ).status,
    ).toBe(200);

    usersPartnersMocks.createSignedPartnerDocumentUrl.mockResolvedValue({
      ok: true,
      signed_url: "https://example.supabase.co/signed",
      expires_in_seconds: 60,
    });
    expect(
      (
        await getVerifDoc(
          new NextRequest(
            `http://localhost:3000/api/v1/admin/verifications/${ID}/decision`,
          ),
          { params: Promise.resolve({ id: ID }) },
        )
      ).status,
    ).toBe(200);

    usersPartnersMocks.decideAdminPartnerVerification.mockResolvedValue({
      ok: true,
      partner_id: ID,
      partner_status: "verified",
      verification_status: "approved",
    });
    expect(
      (
        await decideVerif(
          new NextRequest(
            `http://localhost:3000/api/v1/admin/verifications/${ID}/decision`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                origin: "http://localhost:3000",
              },
              body: JSON.stringify({
                decision: "approve",
                reason: "Dokumen lengkap dan sah.",
                reauth_password: "AdminPassword!",
              }),
            },
          ),
          { params: Promise.resolve({ id: ID }) },
        )
      ).status,
    ).toBe(200);
  });

  it("moderates cultures, courses, programs, reviews, competencies, transactions, and AI KB", async () => {
    moderationMocks.listAdminCultures.mockResolvedValue([]);
    expect((await listCultures()).status).toBe(200);
    moderationMocks.moderateAdminCulture.mockResolvedValue({
      ok: true,
      id: ID,
      status: "published",
    });
    expect(
      (
        await moderateCulture(
          new NextRequest("http://localhost:3000/api/v1/admin/cultures", {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              origin: "http://localhost:3000",
            },
            body: JSON.stringify({
              id: ID,
              decision: "publish",
              reason: "Valid",
            }),
          }),
        )
      ).status,
    ).toBe(200);

    moderationMocks.listAdminLearningCourses.mockResolvedValue([]);
    expect((await listCourses()).status).toBe(200);
    moderationMocks.moderateAdminLearningCourse.mockResolvedValue({
      ok: true,
      id: ID,
      status: "published",
    });
    expect(
      (
        await moderateCourse(
          new NextRequest("http://localhost:3000/api/v1/admin/courses", {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              origin: "http://localhost:3000",
            },
            body: JSON.stringify({
              id: ID,
              decision: "publish",
              reason: "Valid",
            }),
          }),
        )
      ).status,
    ).toBe(200);

    moderationMocks.listAdminPrograms.mockResolvedValue([]);
    expect((await listPrograms()).status).toBe(200);
    moderationMocks.moderateAdminProgram.mockResolvedValue({
      ok: true,
      id: ID,
      status: "published",
    });
    expect(
      (
        await moderateProgram(
          new NextRequest("http://localhost:3000/api/v1/admin/programs", {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              origin: "http://localhost:3000",
            },
            body: JSON.stringify({
              id: ID,
              decision: "publish",
              reason: "Valid",
            }),
          }),
        )
      ).status,
    ).toBe(200);
    expect(revalidateTag).toHaveBeenNthCalledWith(1, "public-culture-map", {
      expire: 0,
    });
    expect(revalidateTag).toHaveBeenNthCalledWith(2, "public-learning", {
      expire: 0,
    });
    expect(revalidateTag).toHaveBeenNthCalledWith(3, "public-regeneration", {
      expire: 0,
    });

    opsMocks.moderateAdminReview.mockResolvedValue({
      ok: true,
      id: ID,
      status: "published",
    });
    expect(
      (
        await moderateReview(
          new NextRequest(
            `http://localhost:3000/api/v1/admin/reviews/${ID}/status`,
            {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                origin: "http://localhost:3000",
              },
              body: JSON.stringify({
                status: "published",
                reason: "Layak terbit",
              }),
            },
          ),
          { params: Promise.resolve({ id: ID }) },
        )
      ).status,
    ).toBe(200);

    opsMocks.revokeAdminCompetencyValidation.mockResolvedValue({
      ok: true,
      id: ID,
      status: "revoked",
    });
    expect(
      (
        await revokeComp(
          new NextRequest(
            `http://localhost:3000/api/v1/admin/competencies/${ID}`,
            {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                origin: "http://localhost:3000",
              },
              body: JSON.stringify({
                action: "revoke",
                reason: "Ketidaksesuaian bukti evaluasi.",
                reauth_password: "AdminPassword!",
              }),
            },
          ),
          { params: Promise.resolve({ id: ID }) },
        )
      ).status,
    ).toBe(200);

    opsMocks.listAdminTransactions.mockResolvedValue({
      items: [],
      summary: {},
    });
    expect(
      (
        await listTx(
          new NextRequest("http://localhost:3000/api/v1/admin/transactions"),
        )
      ).status,
    ).toBe(200);

    opsMocks.listAdminKnowledgeSources.mockResolvedValue([]);
    expect((await listKs()).status).toBe(200);
    opsMocks.createAdminKnowledgeSource.mockResolvedValue({
      ok: true,
      id: ID,
      status: "draft",
    });
    expect(
      (
        await createKs(
          new NextRequest(
            "http://localhost:3000/api/v1/admin/knowledge-sources",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                origin: "http://localhost:3000",
              },
              body: JSON.stringify({
                title: "Sumber Uji",
                publisher: "Kemdikbud",
                source_type: "official_publication",
                source_url: "https://warisanbudaya.kemdikbud.go.id",
                license_info: "Domain Publik",
                ai_allowed: true,
              }),
            },
          ),
        )
      ).status,
    ).toBe(201);

    opsMocks.updateAdminKnowledgeSource.mockResolvedValue({
      ok: true,
      id: ID,
      status: "published",
      ai_allowed: false,
    });
    expect(
      (
        await updateKs(
          new NextRequest(
            `http://localhost:3000/api/v1/admin/knowledge-sources/${ID}`,
            {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                origin: "http://localhost:3000",
              },
              body: JSON.stringify({ action: "deactivate" }),
            },
          ),
          { params: Promise.resolve({ id: ID }) },
        )
      ).status,
    ).toBe(200);

    opsMocks.ingestAdminKnowledgeSource.mockResolvedValue({
      ok: true,
      id: ID,
      chunks_ingested: 1,
    });
    expect(
      (
        await ingestKs(
          new NextRequest(
            `http://localhost:3000/api/v1/admin/knowledge-sources/${ID}/ingest`,
            { method: "POST", headers: { origin: "http://localhost:3000" } },
          ),
          { params: Promise.resolve({ id: ID }) },
        )
      ).status,
    ).toBe(200);

    opsMocks.readAdminAiMonitoringData.mockResolvedValue({ metrics: {} });
    expect((await getAiMon()).status).toBe(200);
  });
});
