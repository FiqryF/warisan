import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  evidenceUploadUrlInputSchema,
  partnerDecisionInputSchema,
  reviewMilestoneInputSchema,
  submitApplicationInputSchema,
  submitEvaluationInputSchema,
  submitMilestoneEvidenceInputSchema,
} from "@/features/regeneration/schemas";

vi.mock("server-only", () => ({}));

const mocks = vi.hoisted(() => ({
  requireRegenerationAccount: vi.fn(),
  readRegenerationJsonBody: vi.fn(),
  listPublishedRegenerationPrograms: vi.fn(),
  submitProgramApplicationForUser: vi.fn(),
  withdrawApplicationForUser: vi.fn(),
  submitMilestoneEvidenceForUser: vi.fn(),
  listPartnerApplications: vi.fn(),
  decideApplicationForPartner: vi.fn(),
  reviewMilestoneForMentor: vi.fn(),
  recordEvaluationForMentor: vi.fn(),
}));

vi.mock("@/features/regeneration/server/api", async () => {
  const actual = await vi.importActual<
    typeof import("@/features/regeneration/server/api")
  >("@/features/regeneration/server/api");
  return {
    ...actual,
    requireRegenerationAccount: (...args: unknown[]) =>
      mocks.requireRegenerationAccount(...args),
    readRegenerationJsonBody: (...args: unknown[]) =>
      mocks.readRegenerationJsonBody(...args),
  };
});

vi.mock("@/features/regeneration/server/catalogue", () => ({
  listPublishedRegenerationPrograms: (...args: unknown[]) =>
    mocks.listPublishedRegenerationPrograms(...args),
  submitProgramApplicationForUser: (...args: unknown[]) =>
    mocks.submitProgramApplicationForUser(...args),
  withdrawApplicationForUser: (...args: unknown[]) =>
    mocks.withdrawApplicationForUser(...args),
  submitMilestoneEvidenceForUser: (...args: unknown[]) =>
    mocks.submitMilestoneEvidenceForUser(...args),
  listPartnerApplications: (...args: unknown[]) =>
    mocks.listPartnerApplications(...args),
  decideApplicationForPartner: (...args: unknown[]) =>
    mocks.decideApplicationForPartner(...args),
  reviewMilestoneForMentor: (...args: unknown[]) =>
    mocks.reviewMilestoneForMentor(...args),
  recordEvaluationForMentor: (...args: unknown[]) =>
    mocks.recordEvaluationForMentor(...args),
}));

import { GET as getPrograms } from "@/app/api/v1/regeneration/programs/route";
import { POST as postApplication } from "@/app/api/v1/regeneration/programs/[id]/applications/route";
import { PATCH as patchApplication } from "@/app/api/v1/regeneration/applications/[id]/route";
import { PATCH as patchMilestone } from "@/app/api/v1/regeneration/applications/[id]/milestones/[milestoneId]/route";
import { GET as getPartnerApps } from "@/app/api/v1/partner/applications/route";
import { POST as postPartnerDecision } from "@/app/api/v1/partner/applications/[id]/decision/route";
import { POST as postMilestoneReview } from "@/app/api/v1/partner/milestone-progress/[id]/review/route";
import { POST as postEvaluation } from "@/app/api/v1/partner/applications/[id]/evaluations/route";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";
const VALID_UUID_2 = "22222222-2222-4222-8222-222222222222";

const fakeAccount = (role: "user" | "partner") => ({
  user: { id: VALID_UUID },
  profile: {
    id: VALID_UUID,
    role,
    full_name: role === "partner" ? "Mentor Angklung — Demo" : "Ayu Peserta",
    partner_verified: role === "partner",
  },
  client: {},
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe("strict regeneration schemas block spoofing and unsafe uploads", () => {
  it("rejects extra status, user_id, or reviewed_at fields on inputs", () => {
    expect(
      submitApplicationInputSchema.safeParse({
        motivation:
          "Saya ingin belajar pelestarian angklung secara terstruktur.",
        availability_confirmed: true,
        demo_acknowledged: true,
        status: "accepted",
      }).success,
    ).toBe(false);

    expect(
      submitMilestoneEvidenceInputSchema.safeParse({
        summary: "Ringkasan praktik tahap pertama yang lengkap.",
        reflection: "Refleksi latihan harian yang terukur dan terarah.",
        status: "approved",
      }).success,
    ).toBe(false);

    expect(
      partnerDecisionInputSchema.safeParse({
        decision: "accepted",
        reviewed_by: VALID_UUID,
      }).success,
    ).toBe(false);

    expect(
      reviewMilestoneInputSchema.safeParse({
        decision: "approved",
        feedback: "Sudah sesuai kriteria tahap ini.",
        user_id: VALID_UUID,
      }).success,
    ).toBe(false);

    expect(
      submitEvaluationInputSchema.safeParse({
        score: 90,
        feedback: "Peserta menunjukkan penguasaan dasar yang baik.",
        result: "competent",
        evaluator_id: VALID_UUID,
      }).success,
    ).toBe(false);
  });

  it("rejects unsupported MIME types, oversized uploads, and non-HTTPS references", () => {
    expect(
      evidenceUploadUrlInputSchema.safeParse({
        filename: "payload.exe",
        content_type: "application/x-msdownload",
        size_bytes: 1024,
      }).success,
    ).toBe(false);

    expect(
      evidenceUploadUrlInputSchema.safeParse({
        filename: "terlalu-besar.pdf",
        content_type: "application/pdf",
        size_bytes: 15_000_000,
      }).success,
    ).toBe(false);

    expect(
      submitMilestoneEvidenceInputSchema.safeParse({
        summary: "Ringkasan praktik tahap pertama.",
        reflection: "Refleksi latihan harian yang sangat jelas dan panjang.",
        reference_url: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });
});

describe("regeneration REST API contracts and authorization boundaries", () => {
  it("lists published programs without exposing private mentor contacts", async () => {
    mocks.listPublishedRegenerationPrograms.mockResolvedValue({
      items: [
        {
          id: VALID_UUID,
          slug: "pewaris-nada-angklung",
          title: "Pewaris Nada Angklung",
          summary: "Program pengenalan angklung.",
          category: "Musik Tradisional",
          region: "Jawa Barat",
          format: "hybrid",
          duration_weeks: 6,
          capacity: 12,
          occupied_seats: 1,
          remaining_seats: 11,
          enrollment_state: "open",
          milestone_count: 6,
          demo_label: "Program Demonstrasi",
          culture: {
            id: VALID_UUID_2,
            slug: "angklung",
            name: "Angklung",
            priority_level: "unassessed",
          },
          mentor: {
            partner_id: VALID_UUID_2,
            display_name: "Mentor Angklung — Demo",
            expertise: "Musik Tradisional Sunda",
            region: "Jawa Barat",
            is_demo: true,
            verified: true,
          },
          next_session: null,
        },
      ],
      total: 1,
      page: 1,
      page_size: 8,
      total_pages: 1,
      facets: { categories: ["Musik Tradisional"], regions: ["Jawa Barat"] },
    });

    const response = await getPrograms(
      new Request(
        "https://warisan.test/api/v1/regeneration/programs?region=Jawa%20Barat",
      ),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.items).toHaveLength(1);
    expect(body.data.items[0].mentor.display_name).toBe(
      "Mentor Angklung — Demo",
    );
    expect(JSON.stringify(body)).not.toContain("email");
    expect(JSON.stringify(body)).not.toContain("phone");
  });

  it("blocks unauthenticated applicants with 401 and rejects duplicate active applications with 409", async () => {
    mocks.readRegenerationJsonBody.mockResolvedValueOnce({
      body: {
        motivation: "Saya berkomitmen mengikuti seluruh tahapan program ini.",
        experience: "",
        learning_goal: "",
        availability_confirmed: true,
        demo_acknowledged: true,
      },
    });
    mocks.requireRegenerationAccount.mockResolvedValueOnce({
      error: Response.json(
        { error: { code: "UNAUTHENTICATED", message: "Masuk dulu." } },
        { status: 401 },
      ),
    });
    const unauth = await postApplication(
      new Request(
        `https://warisan.test/api/v1/regeneration/programs/${VALID_UUID}/applications`,
        { method: "POST" },
      ),
      { params: Promise.resolve({ id: VALID_UUID }) },
    );
    expect(unauth.status).toBe(401);

    mocks.readRegenerationJsonBody.mockResolvedValueOnce({
      body: {
        motivation: "Saya berkomitmen mengikuti seluruh tahapan program ini.",
        experience: "",
        learning_goal: "",
        availability_confirmed: true,
        demo_acknowledged: true,
      },
    });
    mocks.requireRegenerationAccount.mockResolvedValueOnce({
      account: fakeAccount("user"),
      client: {},
    });
    mocks.submitProgramApplicationForUser.mockResolvedValueOnce({
      kind: "duplicate_application",
      message: "Anda sudah memiliki pendaftaran aktif pada program ini.",
    });

    const dup = await postApplication(
      new Request(
        `https://warisan.test/api/v1/regeneration/programs/${VALID_UUID}/applications`,
        { method: "POST" },
      ),
      { params: Promise.resolve({ id: VALID_UUID }) },
    );
    expect(dup.status).toBe(409);
    const dupBody = await dup.json();
    expect(dupBody.error.code).toBe("DUPLICATE_APPLICATION");
  });

  it("rejects invalid UUID parameters with 404 before querying database", async () => {
    const res = await patchApplication(
      new Request(
        "https://warisan.test/api/v1/regeneration/applications/not-a-uuid",
        { method: "PATCH" },
      ),
      { params: Promise.resolve({ id: "not-a-uuid" }) },
    );
    expect(res.status).toBe(404);
    expect(mocks.withdrawApplicationForUser).not.toHaveBeenCalled();
  });

  it("enforces sequential milestone lock (403) and partner-only review endpoints (403)", async () => {
    mocks.readRegenerationJsonBody.mockResolvedValueOnce({
      body: {
        summary: "Mencoba langsung mengumpulkan tahap 2.",
        reflection:
          "Refleksi panjang untuk pengujian penguncian tahapan berurutan.",
      },
    });
    mocks.requireRegenerationAccount.mockResolvedValueOnce({
      account: fakeAccount("user"),
      client: {},
    });
    mocks.submitMilestoneEvidenceForUser.mockResolvedValueOnce({
      kind: "locked",
      message:
        "Tahapan ini masih terkunci. Selesaikan tahapan sebelumnya terlebih dahulu.",
    });

    const lockedRes = await patchMilestone(
      new Request(
        `https://warisan.test/api/v1/regeneration/applications/${VALID_UUID}/milestones/${VALID_UUID_2}`,
        { method: "PATCH" },
      ),
      {
        params: Promise.resolve({ id: VALID_UUID, milestoneId: VALID_UUID_2 }),
      },
    );
    expect(lockedRes.status).toBe(403);
    expect((await lockedRes.json()).error.code).toBe("MILESTONE_LOCKED");

    mocks.requireRegenerationAccount.mockResolvedValueOnce({
      error: Response.json(
        { error: { code: "FORBIDDEN", message: "Khusus mitra." } },
        { status: 403 },
      ),
    });
    const partnerRes = await getPartnerApps();
    expect(partnerRes.status).toBe(403);
  });

  it("returns 409 on capacity exceeded and premature program completion", async () => {
    mocks.readRegenerationJsonBody.mockResolvedValueOnce({
      body: { decision: "accepted" },
    });
    mocks.requireRegenerationAccount.mockResolvedValueOnce({
      account: fakeAccount("partner"),
      client: {},
    });
    mocks.decideApplicationForPartner.mockResolvedValueOnce({
      kind: "capacity_exceeded",
      message:
        "Kuota peserta program telah penuh sehingga pelamar tidak dapat diterima.",
    });

    const capRes = await postPartnerDecision(
      new Request(
        `https://warisan.test/api/v1/partner/applications/${VALID_UUID}/decision`,
        { method: "POST" },
      ),
      { params: Promise.resolve({ id: VALID_UUID }) },
    );
    expect(capRes.status).toBe(409);
    expect((await capRes.json()).error.code).toBe("CAPACITY_EXCEEDED");

    mocks.readRegenerationJsonBody.mockResolvedValueOnce({
      body: {
        decision: "rejected",
        feedback: "Mohon lengkapi dokumentasi latihan pola ritme dasar.",
      },
    });
    mocks.requireRegenerationAccount.mockResolvedValueOnce({
      account: fakeAccount("partner"),
      client: {},
    });
    mocks.reviewMilestoneForMentor.mockResolvedValueOnce({
      kind: "ok",
      data: {
        id: VALID_UUID_2,
        status: "rejected",
        reviewed_at: "2026-12-16T10:00:00Z",
      },
    });

    const revRes = await postMilestoneReview(
      new Request(
        `https://warisan.test/api/v1/partner/milestone-progress/${VALID_UUID_2}/review`,
        { method: "POST" },
      ),
      { params: Promise.resolve({ id: VALID_UUID_2 }) },
    );
    expect(revRes.status).toBe(200);

    mocks.readRegenerationJsonBody.mockResolvedValueOnce({
      body: {
        score: 85,
        feedback: "Evaluasi kompetensi dasar selesai.",
        result: "competent",
        mark_completed: true,
      },
    });
    mocks.requireRegenerationAccount.mockResolvedValueOnce({
      account: fakeAccount("partner"),
      client: {},
    });
    mocks.recordEvaluationForMentor.mockResolvedValueOnce({
      kind: "completion_unmet",
      message:
        "Semua tahapan pembelajaran harus disetujui sebelum menyelesaikan program.",
    });

    const evalRes = await postEvaluation(
      new Request(
        `https://warisan.test/api/v1/partner/applications/${VALID_UUID}/evaluations`,
        { method: "POST" },
      ),
      { params: Promise.resolve({ id: VALID_UUID }) },
    );
    expect(evalRes.status).toBe(409);
    expect((await evalRes.json()).error.code).toBe(
      "COMPLETION_REQUIREMENTS_UNMET",
    );
  });
});
