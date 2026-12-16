import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const mockRequireAccount = vi.fn();
const mockReadPersonal = vi.fn();
const mockReadPublic = vi.fn();
const mockCreateItem = vi.fn();
const mockUpdateItem = vi.fn();
const mockDeleteItem = vi.fn();
const mockUploadUrl = vi.fn();
const mockUpdateVisibility = vi.fn();

vi.mock("@/features/portfolio/server/api", async () => {
  const actual = await vi.importActual<
    typeof import("@/features/portfolio/server/api")
  >("@/features/portfolio/server/api");
  return {
    ...actual,
    requirePortfolioAccount: (...args: unknown[]) =>
      mockRequireAccount(...args),
    enforcePortfolioMutationOrigin: () => null,
  };
});

vi.mock("@/features/portfolio/server/catalogue", () => ({
  readPersonalPortfolio: (...args: unknown[]) => mockReadPersonal(...args),
  readPublicPortfolioByUserId: (...args: unknown[]) => mockReadPublic(...args),
  createPortfolioItemForUser: (...args: unknown[]) => mockCreateItem(...args),
  readOwnedPortfolioItemById: vi.fn().mockResolvedValue(null),
  updatePortfolioItemForUser: (...args: unknown[]) => mockUpdateItem(...args),
  deletePortfolioItemForUser: (...args: unknown[]) => mockDeleteItem(...args),
  createPortfolioUploadUrlForUser: (...args: unknown[]) =>
    mockUploadUrl(...args),
  updatePortfolioVisibilityForUser: (...args: unknown[]) =>
    mockUpdateVisibility(...args),
}));

import { GET as getMyPortfolioRoute } from "@/app/api/v1/portfolio/me/route";
import { GET as getPublicPortfolioRoute } from "@/app/api/v1/portfolio/[userId]/route";
import { POST as createItemRoute } from "@/app/api/v1/portfolio/items/route";
import {
  PATCH as patchItemRoute,
  DELETE as deleteItemRoute,
} from "@/app/api/v1/portfolio/items/[id]/route";
import { POST as uploadUrlRoute } from "@/app/api/v1/portfolio/media/upload-url/route";
import { PATCH as visibilityRoute } from "@/app/api/v1/portfolio/visibility/route";

const USER_ID = "00000000-0000-4000-8000-000000000111";
const ITEM_ID = "00000000-0000-4000-8000-000000000222";
const CULTURE_ID = "544daddd-c079-8bf1-a336-e413074091bf";

describe("Cultural Skill Portfolio REST API contracts (Phase 7.10)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAccount.mockResolvedValue({
      client: {},
      account: {
        state: "allowed",
        email: "user@example.com",
        profile: { id: USER_ID, role: "user", full_name: "Siti Pelestari" },
      },
    });
  });

  it("rejects spoofed verification attributes on POST /api/v1/portfolio/items", async () => {
    const req = new Request("http://localhost:3000/api/v1/portfolio/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Latihan Batik Tulis",
        culture_id: CULTURE_ID,
        description: "Dokumentasi latihan membatik dengan malam panas.",
        verified: true,
        validation_status: "valid",
      }),
    });
    const res = await createItemRoute(req);
    expect(res.status).toBe(400);
    expect(mockCreateItem).not.toHaveBeenCalled();
  });

  it("creates valid cultural work with 201", async () => {
    mockCreateItem.mockResolvedValue({
      ok: true,
      data: {
        id: ITEM_ID,
        title: "Latihan Batik Tulis",
        visibility: "private",
      },
    });
    const req = new Request("http://localhost:3000/api/v1/portfolio/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Latihan Batik Tulis",
        culture_id: CULTURE_ID,
        description: "Dokumentasi latihan membatik dengan malam panas.",
      }),
    });
    const res = await createItemRoute(req);
    expect(res.status).toBe(201);
  });

  it("rejects oversized or unsupported media upload requests with 400", async () => {
    const req = new Request(
      "http://localhost:3000/api/v1/portfolio/media/upload-url",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: "oversized.jpg",
          content_type: "image/jpeg",
          size_bytes: 15_000_000,
        }),
      },
    );
    const res = await uploadUrlRoute(req);
    expect(res.status).toBe(400);
    expect(mockUploadUrl).not.toHaveBeenCalled();
  });

  it("returns 404 for private/unpublished public portfolio and 200 with no-store when public", async () => {
    mockReadPublic.mockResolvedValueOnce(null);
    const privRes = await getPublicPortfolioRoute(
      new Request(`http://localhost:3000/api/v1/portfolio/${USER_ID}`),
      { params: Promise.resolve({ userId: USER_ID }) },
    );
    expect(privRes.status).toBe(404);

    mockReadPublic.mockResolvedValueOnce({
      owner: { id: USER_ID, display_name: "Siti Pelestari", bio: null },
      stats: { verified_skills_count: 1 },
    });
    const pubRes = await getPublicPortfolioRoute(
      new Request(`http://localhost:3000/api/v1/portfolio/${USER_ID}`),
      { params: Promise.resolve({ userId: USER_ID }) },
    );
    expect(pubRes.status).toBe(200);
    expect(pubRes.headers.get("Cache-Control")).toBe("no-store");
  });

  it("updates visibility and deletes owned items cleanly", async () => {
    mockUpdateVisibility.mockResolvedValue({
      ok: true,
      data: {
        portfolio_visibility: "public",
        show_portfolio: true,
        bio: "Pelestari budaya.",
        public_url: `/portofolio/${USER_ID}`,
      },
    });
    const visRes = await visibilityRoute(
      new Request("http://localhost:3000/api/v1/portfolio/visibility", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          portfolio_visibility: "public",
          bio: "Pelestari budaya.",
        }),
      }),
    );
    expect(visRes.status).toBe(200);

    mockUpdateItem.mockResolvedValue({
      ok: true,
      data: { id: ITEM_ID, visibility: "public" },
    });
    const patchRes = await patchItemRoute(
      new Request(`http://localhost:3000/api/v1/portfolio/items/${ITEM_ID}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visibility: "public" }),
      }),
      { params: Promise.resolve({ id: ITEM_ID }) },
    );
    expect(patchRes.status).toBe(200);

    mockDeleteItem.mockResolvedValue({
      ok: true,
      data: { id: ITEM_ID, deleted: true },
    });
    const delRes = await deleteItemRoute(
      new Request(`http://localhost:3000/api/v1/portfolio/items/${ITEM_ID}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: ITEM_ID }) },
    );
    expect(delRes.status).toBe(200);

    mockReadPersonal.mockResolvedValue({
      ok: true,
      data: { owner: { id: USER_ID } },
    });
    const meRes = await getMyPortfolioRoute();
    expect(meRes.status).toBe(200);
    expect(meRes.headers.get("Cache-Control")).toBe("private, no-store");
  });
});
