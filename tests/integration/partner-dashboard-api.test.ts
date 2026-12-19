import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const guardMocks = vi.hoisted(() => ({
  requireVerifiedPartnerApi: vi.fn(),
}));

const originMocks = vi.hoisted(() => ({
  appOrigin: vi.fn(),
}));

const overviewMocks = vi.hoisted(() => ({
  readPartnerOverviewData: vi.fn(),
  readPartnerTransactionsData: vi.fn(),
  readPartnerStatisticsData: vi.fn(),
}));

const contentMocks = vi.hoisted(() => ({
  readPartnerProfileAndVerification: vi.fn(),
  updatePartnerProfile: vi.fn(),
  listPartnerCultures: vi.fn(),
  createPartnerCultureDraft: vi.fn(),
  updatePartnerCultureDraft: vi.fn(),
  listPartnerLearningCourses: vi.fn(),
  createPartnerLearningDraft: vi.fn(),
  updatePartnerLearningCourse: vi.fn(),
}));

const programMocks = vi.hoisted(() => ({
  listPartnerProgramsByType: vi.fn(),
  createPartnerProgram: vi.fn(),
  updatePartnerProgram: vi.fn(),
  createPartnerMilestone: vi.fn(),
  createPartnerWorkshopSession: vi.fn(),
  updatePartnerWorkshopSession: vi.fn(),
}));

vi.mock("@/features/partner-dashboard/server/guard", () => guardMocks);
vi.mock("@/features/auth/server/origin", () => originMocks);
vi.mock("@/features/partner-dashboard/server/overview", () => overviewMocks);
vi.mock("@/features/partner-dashboard/server/content", () => contentMocks);
vi.mock("@/features/partner-dashboard/server/programs", () => programMocks);

import { GET as getOverview } from "@/app/api/v1/partner/overview/route";
import {
  GET as getProfile,
  PATCH as patchProfile,
} from "@/app/api/v1/partner/profile/route";
import {
  GET as listCultures,
  POST as postCulture,
} from "@/app/api/v1/partner/cultures/route";
import { PATCH as patchCulture } from "@/app/api/v1/partner/cultures/[id]/route";
import {
  GET as listLearning,
  POST as postLearning,
} from "@/app/api/v1/partner/learning/route";
import { PATCH as patchLearning } from "@/app/api/v1/partner/learning/[id]/route";
import {
  GET as listPrograms,
  POST as postProgram,
} from "@/app/api/v1/partner/programs/route";
import { PATCH as patchProgram } from "@/app/api/v1/partner/programs/[id]/route";
import { POST as postMilestone } from "@/app/api/v1/partner/programs/[id]/milestones/route";
import {
  PATCH as patchSession,
  POST as postSession,
} from "@/app/api/v1/partner/programs/[id]/sessions/route";
import { GET as getTransactions } from "@/app/api/v1/partner/transactions/route";
import { GET as getStatistics } from "@/app/api/v1/partner/statistics/route";

const PARTNER_UID = "11111111-1111-4111-8111-111111111111";
const ENTITY_ID = "22222222-2222-4222-8222-222222222222";

function mockVerifiedPartner() {
  originMocks.appOrigin.mockReturnValue("http://localhost:3000");
  guardMocks.requireVerifiedPartnerApi.mockResolvedValue({
    ok: true,
    ctx: {
      client: {},
      admin: {},
      profile: { id: PARTNER_UID, role: "partner", full_name: "Mentor Uji" },
      partner: {
        id: ENTITY_ID,
        owner_id: PARTNER_UID,
        name: "Sanggar Uji",
        type: "sanggar",
        description: "Deskripsi sanggar",
        contact_info: {},
        status: "verified",
      },
    },
  });
}

describe("Phase 7.13 — Partner Dashboard REST API integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockVerifiedPartner();
  });

  it("rejects unauthorized or unverified access to /api/v1/partner/overview", async () => {
    guardMocks.requireVerifiedPartnerApi.mockResolvedValueOnce({
      ok: false,
      status: 403,
      code: "PARTNER_UNVERIFIED",
      message: "Belum terverifikasi",
    });
    const denied = await getOverview();
    expect(denied.status).toBe(403);

    overviewMocks.readPartnerOverviewData.mockResolvedValue({
      partner: { id: ENTITY_ID, name: "Sanggar Uji" },
      metrics: { cultures_count: 1 },
    });
    const ok = await getOverview();
    expect(ok.status).toBe(200);
  });

  it("handles Partner Profile GET/PATCH and enforces origin check", async () => {
    contentMocks.readPartnerProfileAndVerification.mockResolvedValue({
      partner: { id: ENTITY_ID, name: "Sanggar Uji", status: "verified" },
      verifications: [],
    });
    expect((await getProfile()).status).toBe(200);

    const crossOrigin = await patchProfile(
      new NextRequest("http://localhost:3000/api/v1/partner/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          origin: "https://evil.example",
        },
        body: JSON.stringify({}),
      }),
    );
    expect(crossOrigin.status).toBe(403);

    contentMocks.updatePartnerProfile.mockResolvedValue({
      ok: true,
      partner_id: ENTITY_ID,
    });
    const ok = await patchProfile(
      new NextRequest("http://localhost:3000/api/v1/partner/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          name: "Sanggar Batik Baru",
          type: "sanggar",
          description:
            "Sanggar pelestarian batik tulis tradisional dengan bimbingan mentor.",
          region: "DI Yogyakarta",
          expertise: "Batik Tulis",
        }),
      }),
    );
    expect(ok.status).toBe(200);
  });

  it("handles Cultural Content & Learning draft creation, submission, and ownership guard", async () => {
    contentMocks.listPartnerCultures.mockResolvedValue({
      items: [],
      categories: [],
    });
    expect((await listCultures()).status).toBe(200);

    contentMocks.createPartnerCultureDraft.mockResolvedValue({
      ok: true,
      id: ENTITY_ID,
      slug: "tari-gayo",
      status: "draft",
    });
    const createdCulture = await postCulture(
      new NextRequest("http://localhost:3000/api/v1/partner/cultures", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          name: "Tari Gayo",
          category_id: ENTITY_ID,
          description:
            "Tarian tradisional yang menampilkan harmoni gerak dan syair budaya Nusantara.",
          location_name: "Gayo Lues",
          province: "Aceh",
          latitude: 3.9,
          longitude: 97.3,
          source_title: "Rujukan Resmi",
          source_publisher: "Kemdikbud",
          source_url: "https://warisanbudaya.kemdikbud.go.id",
        }),
      }),
    );
    expect(createdCulture.status).toBe(201);

    contentMocks.updatePartnerCultureDraft.mockResolvedValue({
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      message: "Bukan pemilik",
    });
    const crossCulture = await patchCulture(
      new NextRequest(
        `http://localhost:3000/api/v1/partner/cultures/${ENTITY_ID}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            origin: "http://localhost:3000",
          },
          body: JSON.stringify({ action: "submit_review" }),
        },
      ),
      { params: Promise.resolve({ id: ENTITY_ID }) },
    );
    expect(crossCulture.status).toBe(403);

    contentMocks.listPartnerLearningCourses.mockResolvedValue({
      items: [],
      cultures: [],
    });
    expect((await listLearning()).status).toBe(200);

    contentMocks.createPartnerLearningDraft.mockResolvedValue({
      ok: true,
      course_id: ENTITY_ID,
      lesson_id: ENTITY_ID,
      quiz_id: ENTITY_ID,
      status: "draft",
    });
    const createdLearn = await postLearning(
      new NextRequest("http://localhost:3000/api/v1/partner/learning", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          culture_id: ENTITY_ID,
          title: "Bahasa Sunda Dasar",
          description: "Pengenalan sapaan sopan bahasa Sunda sehari-hari.",
          difficulty: "beginner",
          lesson_title: "Sapaan Harian",
          lesson_content:
            "Wilujeng enjing digunakan untuk menyapa di pagi hari dengan sopan.",
          passing_score: 70,
          questions: [
            {
              prompt: "Arti Wilujeng Enjing?",
              options: ["Selamat pagi", "Selamat malam"],
              correct_index: 0,
              explanation: "Digunakan untuk menyapa di pagi hari.",
            },
          ],
        }),
      }),
    );
    expect(createdLearn.status).toBe(201);

    contentMocks.updatePartnerLearningCourse.mockResolvedValue({
      ok: true,
      id: ENTITY_ID,
      status: "pending_review",
    });
    const subLearn = await patchLearning(
      new NextRequest(
        `http://localhost:3000/api/v1/partner/learning/${ENTITY_ID}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            origin: "http://localhost:3000",
          },
          body: JSON.stringify({ action: "submit_review" }),
        },
      ),
      { params: Promise.resolve({ id: ENTITY_ID }) },
    );
    expect(subLearn.status).toBe(200);
  });

  it("handles Regeneration programs, milestones, Workshop sessions, Transactions, and Statistics", async () => {
    programMocks.listPartnerProgramsByType.mockResolvedValue({
      items: [],
      cultures: [],
    });
    expect(
      (
        await listPrograms(
          new NextRequest(
            "http://localhost:3000/api/v1/partner/programs?type=experience",
          ),
        )
      ).status,
    ).toBe(200);

    programMocks.createPartnerProgram.mockResolvedValue({
      ok: true,
      id: ENTITY_ID,
      status: "draft",
    });
    expect(
      (
        await postProgram(
          new NextRequest("http://localhost:3000/api/v1/partner/programs", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              origin: "http://localhost:3000",
            },
            body: JSON.stringify({
              type: "experience",
              culture_id: ENTITY_ID,
              title: "Workshop Batik Tulis",
              summary: "Belajar membatik tulis dengan malam dan pewarna alami.",
              region: "Yogyakarta",
              capacity: 20,
              price: 50000,
            }),
          }),
        )
      ).status,
    ).toBe(201);

    programMocks.updatePartnerProgram.mockResolvedValue({
      ok: true,
      id: ENTITY_ID,
      status: "pending_review",
    });
    expect(
      (
        await patchProgram(
          new NextRequest(
            `http://localhost:3000/api/v1/partner/programs/${ENTITY_ID}`,
            {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                origin: "http://localhost:3000",
              },
              body: JSON.stringify({ action: "submit_review" }),
            },
          ),
          { params: Promise.resolve({ id: ENTITY_ID }) },
        )
      ).status,
    ).toBe(200);

    programMocks.createPartnerMilestone.mockResolvedValue({
      ok: true,
      id: ENTITY_ID,
    });
    expect(
      (
        await postMilestone(
          new NextRequest(
            `http://localhost:3000/api/v1/partner/programs/${ENTITY_ID}/milestones`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                origin: "http://localhost:3000",
              },
              body: JSON.stringify({
                title: "Tahap Pola Dasar",
                description: "Membuat sketsa motif batik pada kain mori.",
                sort_order: 1,
              }),
            },
          ),
          { params: Promise.resolve({ id: ENTITY_ID }) },
        )
      ).status,
    ).toBe(201);

    programMocks.createPartnerWorkshopSession.mockResolvedValue({
      ok: true,
      id: ENTITY_ID,
    });
    expect(
      (
        await postSession(
          new NextRequest(
            `http://localhost:3000/api/v1/partner/programs/${ENTITY_ID}/sessions`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                origin: "http://localhost:3000",
              },
              body: JSON.stringify({
                starts_at: "2027-02-01T02:00:00Z",
                ends_at: "2027-02-01T05:00:00Z",
                capacity: 20,
                price: 50000,
                location_name: "Pendopo Batik",
                province: "DI Yogyakarta",
              }),
            },
          ),
          { params: Promise.resolve({ id: ENTITY_ID }) },
        )
      ).status,
    ).toBe(201);

    programMocks.updatePartnerWorkshopSession.mockResolvedValue({
      ok: false,
      status: 409,
      code: "CAPACITY_BELOW_OCCUPIED",
      message: "Kapasitas di bawah kursi terisi",
    });
    expect(
      (
        await patchSession(
          new NextRequest(
            `http://localhost:3000/api/v1/partner/programs/${ENTITY_ID}/sessions`,
            {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                origin: "http://localhost:3000",
              },
              body: JSON.stringify({ session_id: ENTITY_ID, capacity: 2 }),
            },
          ),
          { params: Promise.resolve({ id: ENTITY_ID }) },
        )
      ).status,
    ).toBe(409);

    overviewMocks.readPartnerTransactionsData.mockResolvedValue({
      items: [],
      summary: { gross_recorded_idr: 0, is_sandbox: true },
    });
    expect(
      (
        await getTransactions(
          new NextRequest("http://localhost:3000/api/v1/partner/transactions"),
        )
      ).status,
    ).toBe(200);

    overviewMocks.readPartnerStatisticsData.mockResolvedValue({
      period: "30d",
      operational: {},
      regeneration_impact: {},
      status_distribution: [],
    });
    expect(
      (
        await getStatistics(
          new NextRequest(
            "http://localhost:3000/api/v1/partner/statistics?period=30d",
          ),
        )
      ).status,
    ).toBe(200);
  });
});
