import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const authMocks = vi.hoisted(() => ({
  readAccount: vi.fn(),
  appOrigin: vi.fn(),
}));

const supabaseMocks = vi.hoisted(() => ({
  createRequestSupabaseClient: vi.fn(),
}));

const profileServiceMocks = vi.hoisted(() => ({
  uploadUserAvatar: vi.fn(),
  deleteUserAvatar: vi.fn(),
}));

const partnerServiceMocks = vi.hoisted(() => ({
  listPublicPractitioners: vi.fn(),
  readPublicPractitioner: vi.fn(),
  readOwnPartnerApplication: vi.fn(),
  logPartnerApplicationFailure: vi.fn(),
  submitPartnerApplication: vi.fn(),
}));

const searchServiceMocks = vi.hoisted(() => ({
  runGlobalSearch: vi.fn(),
}));

const bookmarkServiceMocks = vi.hoisted(() => ({
  listUserBookmarks: vi.fn(),
  saveBookmark: vi.fn(),
  removeBookmarkByTarget: vi.fn(),
  removeBookmarkById: vi.fn(),
}));

const reviewServiceMocks = vi.hoisted(() => ({
  readProgramReviews: vi.fn(),
  createVerifiedReview: vi.fn(),
}));

const notificationServiceMocks = vi.hoisted(() => ({
  listUserNotifications: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));

const transactionServiceMocks = vi.hoisted(() => ({
  listUserTransactions: vi.fn(),
  readUserTransactionDetail: vi.fn(),
}));

vi.mock("@/features/auth/server/account", () => ({
  readAccount: authMocks.readAccount,
}));

vi.mock("@/features/auth/server/origin", () => ({
  appOrigin: authMocks.appOrigin,
}));

vi.mock("@/lib/supabase/server", () => ({
  createRequestSupabaseClient: supabaseMocks.createRequestSupabaseClient,
}));

vi.mock("@/features/profile/server/service", () => profileServiceMocks);
vi.mock("@/features/partners/server/service", () => partnerServiceMocks);
vi.mock("@/features/search/server/service", () => searchServiceMocks);
vi.mock("@/features/bookmarks/server/service", () => bookmarkServiceMocks);
vi.mock("@/features/reviews/server/service", () => reviewServiceMocks);
vi.mock(
  "@/features/notifications/server/service",
  () => notificationServiceMocks,
);
vi.mock(
  "@/features/transactions/server/service",
  () => transactionServiceMocks,
);

import {
  DELETE as deleteAvatar,
  POST as uploadAvatar,
} from "@/app/api/v1/profiles/me/avatar/route";
import { GET as listPartners } from "@/app/api/v1/partners/route";
import { GET as getPartnerDetail } from "@/app/api/v1/partners/[id]/route";
import {
  GET as getPartnerApplication,
  POST as postPartnerApplication,
} from "@/app/api/v1/partners/applications/route";
import { GET as globalSearch } from "@/app/api/v1/search/route";
import {
  DELETE as deleteBookmarkByTarget,
  GET as listBookmarks,
  POST as createBookmark,
} from "@/app/api/v1/bookmarks/route";
import { DELETE as deleteBookmarkById } from "@/app/api/v1/bookmarks/[id]/route";
import {
  GET as getReviews,
  POST as postReview,
} from "@/app/api/v1/reviews/route";
import { GET as getNotifications } from "@/app/api/v1/notifications/route";
import { PATCH as markNotificationRead } from "@/app/api/v1/notifications/[id]/read/route";
import { POST as markAllNotificationsRead } from "@/app/api/v1/notifications/read-all/route";
import { GET as listTransactions } from "@/app/api/v1/transactions/route";
import { GET as getTransactionDetail } from "@/app/api/v1/transactions/[id]/route";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const TARGET_ID = "22222222-2222-4222-8222-222222222222";
const BOOKING_ID = "33333333-3333-4333-8333-333333333333";

function mockAuthenticated() {
  authMocks.appOrigin.mockReturnValue("http://localhost:3000");
  authMocks.readAccount.mockResolvedValue({
    state: "allowed",
    profile: {
      id: USER_ID,
      full_name: "Peserta Uji",
      role: "user",
      status: "active",
      avatar_path: null,
      bio: null,
      portfolio_visibility: "private",
      privacy_settings: {},
    },
    user: { id: USER_ID, email: "peserta@example.com" },
  });
  supabaseMocks.createRequestSupabaseClient.mockResolvedValue({});
}

describe("Phase 7.12 — Supporting Features REST API integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthenticated();
  });

  it("handles avatar upload & delete and enforces origin/auth", async () => {
    profileServiceMocks.uploadUserAvatar.mockResolvedValue({
      ok: true,
      avatar_path: `${USER_ID}/avatar.png`,
      avatar_url:
        "https://example.supabase.co/storage/v1/object/public/avatars-public/avatar.png",
    });

    const form = new FormData();
    form.append(
      "file",
      new File(
        [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
        "avatar.png",
        { type: "image/png" },
      ),
    );
    const req = new NextRequest(
      "http://localhost:3000/api/v1/profiles/me/avatar",
      {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
        body: form,
      },
    );
    const res = await uploadAvatar(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.avatar_path).toContain(USER_ID);

    profileServiceMocks.deleteUserAvatar.mockResolvedValue({ ok: true });
    const delRes = await deleteAvatar(
      new NextRequest("http://localhost:3000/api/v1/profiles/me/avatar", {
        method: "DELETE",
        headers: { origin: "http://localhost:3000" },
      }),
    );
    expect(delRes.status).toBe(200);

    // Reject untrusted cross-origin
    const crossOriginRes = await deleteAvatar(
      new NextRequest("http://localhost:3000/api/v1/profiles/me/avatar", {
        method: "DELETE",
        headers: { origin: "https://evil.example" },
      }),
    );
    expect(crossOriginRes.status).toBe(403);
  });

  it("lists verified partners, returns 404 for unknown partner, and submits partner applications", async () => {
    partnerServiceMocks.listPublicPractitioners.mockResolvedValue({
      items: [{ id: TARGET_ID, name: "Sanggar Batik", is_demo: true }],
      total: 1,
      page: 1,
      page_size: 12,
      facets: {
        regions: ["DI Yogyakarta"],
        expertises: ["Batik"],
        types: ["sanggar"],
      },
    });
    const listRes = await listPartners(
      new NextRequest("http://localhost:3000/api/v1/partners?search=batik"),
    );
    expect(listRes.status).toBe(200);

    partnerServiceMocks.readPublicPractitioner.mockResolvedValue(null);
    const detailRes = await getPartnerDetail(
      new NextRequest(`http://localhost:3000/api/v1/partners/${TARGET_ID}`),
      { params: Promise.resolve({ id: TARGET_ID }) },
    );
    expect(detailRes.status).toBe(404);

    partnerServiceMocks.readOwnPartnerApplication.mockResolvedValue(null);
    const statusRes = await getPartnerApplication();
    expect(statusRes.status).toBe(200);
    expect(partnerServiceMocks.readOwnPartnerApplication).toHaveBeenCalledWith(
      USER_ID,
    );

    partnerServiceMocks.submitPartnerApplication.mockResolvedValue({
      ok: true,
      application: { id: TARGET_ID, status: "pending" },
    });
    const appForm = new FormData();
    appForm.append("name", "Komunitas Tenun Sumba");
    appForm.append("type", "komunitas");
    appForm.append("region", "Nusa Tenggara Timur");
    appForm.append("expertise", "Tenun Ikat");
    appForm.append(
      "description",
      "Komunitas pelestarian tenun ikat tradisional Sumba dengan program magang generasi muda.",
    );
    const applyRes = await postPartnerApplication(
      new NextRequest("http://localhost:3000/api/v1/partners/applications", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
        body: appForm,
      }),
    );
    expect(applyRes.status).toBe(201);
    const applyBody = await applyRes.json();
    expect(applyBody.success).toBe(true);
    expect(partnerServiceMocks.submitPartnerApplication).toHaveBeenCalledWith({
      userId: USER_ID,
      requestId: applyBody.request_id,
      input: expect.objectContaining({ name: "Komunitas Tenun Sumba" }),
      documentBytes: null,
    });
  });

  it("does not read application data if the session service is unavailable", async () => {
    authMocks.readAccount.mockResolvedValueOnce({ state: "unavailable" });
    const result = await getPartnerApplication();
    expect(result.status).toBe(503);
    expect(
      partnerServiceMocks.readOwnPartnerApplication,
    ).not.toHaveBeenCalled();
  });

  it("executes global search with category and sorting parameters", async () => {
    searchServiceMocks.runGlobalSearch.mockResolvedValue({
      q: "batik",
      category: "all",
      sort: "relevance",
      items: [],
      total: 0,
      page: 1,
      page_size: 12,
      counts: {
        all: 0,
        culture: 0,
        regeneration: 0,
        workshop: 0,
        partner: 0,
        course: 0,
      },
      facets: { regions: [], culture_categories: [], partner_types: [] },
    });
    const res = await globalSearch(
      new NextRequest(
        "http://localhost:3000/api/v1/search?q=batik&category=all",
      ),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(searchServiceMocks.runGlobalSearch).toHaveBeenCalledTimes(1);
  });

  it("supports idempotent bookmarks save, list, and delete", async () => {
    bookmarkServiceMocks.listUserBookmarks.mockResolvedValue({
      items: [],
      counts: { all: 0, culture: 0, course: 0, regeneration: 0, workshop: 0 },
    });
    const listRes = await listBookmarks(
      new NextRequest("http://localhost:3000/api/v1/bookmarks?type=all"),
    );
    expect(listRes.status).toBe(200);

    bookmarkServiceMocks.saveBookmark.mockResolvedValue({
      ok: true,
      id: TARGET_ID,
      created: true,
    });
    const createRes = await createBookmark(
      new NextRequest("http://localhost:3000/api/v1/bookmarks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({ target_type: "culture", target_id: TARGET_ID }),
      }),
    );
    expect(createRes.status).toBe(201);

    bookmarkServiceMocks.removeBookmarkByTarget.mockResolvedValue({
      ok: true,
      removed: true,
    });
    const delTargetRes = await deleteBookmarkByTarget(
      new NextRequest(
        `http://localhost:3000/api/v1/bookmarks?target_type=culture&target_id=${TARGET_ID}`,
        { method: "DELETE", headers: { origin: "http://localhost:3000" } },
      ),
    );
    expect(delTargetRes.status).toBe(200);

    bookmarkServiceMocks.removeBookmarkById.mockResolvedValue({
      ok: true,
      removed: true,
    });
    const delIdRes = await deleteBookmarkById(
      new NextRequest(`http://localhost:3000/api/v1/bookmarks/${TARGET_ID}`, {
        method: "DELETE",
        headers: { origin: "http://localhost:3000" },
      }),
      { params: Promise.resolve({ id: TARGET_ID }) },
    );
    expect(delIdRes.status).toBe(200);
  });

  it("enforces review eligibility and moderation on GET/POST /api/v1/reviews", async () => {
    reviewServiceMocks.readProgramReviews.mockResolvedValue({
      program_id: TARGET_ID,
      average_rating: 4.5,
      review_count: 2,
      items: [],
      eligible_booking_ids: [BOOKING_ID],
      own_reviews: [],
    });
    const getRes = await getReviews(
      new NextRequest(
        `http://localhost:3000/api/v1/reviews?program_id=${TARGET_ID}`,
      ),
    );
    expect(getRes.status).toBe(200);

    reviewServiceMocks.createVerifiedReview.mockResolvedValueOnce({
      ok: false,
      status: 403,
      code: "BOOKING_NOT_COMPLETED",
      message: "Ulasan hanya dapat dikirim setelah kegiatan selesai.",
    });
    const forbiddenRes = await postReview(
      new NextRequest("http://localhost:3000/api/v1/reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          booking_id: BOOKING_ID,
          rating: 5,
          comment: "Sangat berkesan dan edukatif bagi generasi muda.",
        }),
      }),
    );
    expect(forbiddenRes.status).toBe(403);

    reviewServiceMocks.createVerifiedReview.mockResolvedValueOnce({
      ok: true,
      review: {
        id: TARGET_ID,
        booking_id: BOOKING_ID,
        rating: 5,
        comment: "Sangat berkesan dan edukatif bagi generasi muda.",
        status: "pending",
        status_label: "Menunggu Moderasi",
        created_at: new Date().toISOString(),
      },
    });
    const okRes = await postReview(
      new NextRequest("http://localhost:3000/api/v1/reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          booking_id: BOOKING_ID,
          rating: 5,
          comment: "Sangat berkesan dan edukatif bagi generasi muda.",
        }),
      }),
    );
    expect(okRes.status).toBe(201);
    const okJson = await okRes.json();
    expect(okJson.data.status).toBe("pending");
  });

  it("handles notifications list, mark-read, read-all, and user-only transactions", async () => {
    notificationServiceMocks.listUserNotifications.mockResolvedValue({
      items: [],
      unread_count: 1,
      total: 1,
      page: 1,
      page_size: 20,
    });
    const notifRes = await getNotifications(
      new NextRequest(
        "http://localhost:3000/api/v1/notifications?filter=unread",
      ),
    );
    expect(notifRes.status).toBe(200);

    notificationServiceMocks.markNotificationRead.mockResolvedValue({
      ok: true,
      read_at: new Date().toISOString(),
    });
    const readOneRes = await markNotificationRead(
      new NextRequest(
        `http://localhost:3000/api/v1/notifications/${TARGET_ID}/read`,
        { method: "PATCH", headers: { origin: "http://localhost:3000" } },
      ),
      { params: Promise.resolve({ id: TARGET_ID }) },
    );
    expect(readOneRes.status).toBe(200);

    notificationServiceMocks.markAllNotificationsRead.mockResolvedValue({
      ok: true,
      updated: 3,
    });
    const readAllRes = await markAllNotificationsRead(
      new NextRequest("http://localhost:3000/api/v1/notifications/read-all", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
      }),
    );
    expect(readAllRes.status).toBe(200);

    transactionServiceMocks.listUserTransactions.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      page_size: 20,
    });
    const txListRes = await listTransactions(
      new NextRequest("http://localhost:3000/api/v1/transactions"),
    );
    expect(txListRes.status).toBe(200);

    transactionServiceMocks.readUserTransactionDetail.mockResolvedValue(null);
    const tx404Res = await getTransactionDetail(
      new NextRequest(`http://localhost:3000/api/v1/transactions/${TARGET_ID}`),
      { params: Promise.resolve({ id: TARGET_ID }) },
    );
    expect(tx404Res.status).toBe(404);
  });
});
