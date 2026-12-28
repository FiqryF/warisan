import { beforeEach, describe, expect, it, vi } from "vitest";

const catalogueMocks = vi.hoisted(() => ({
  cultureFeatures: vi.fn(),
}));
const previewMocks = vi.hoisted(() => ({
  readPublicCultureFeatures: vi.fn(),
}));

vi.mock("@/features/exploration/server/catalogue", () => catalogueMocks);
vi.mock("@/features/exploration/server/preview", () => previewMocks);
vi.mock("@/features/exploration/server/api", () => ({
  publicCultureResponse: async (
    load: () => unknown | Promise<unknown>,
    valid = true,
  ) =>
    valid ? Response.json(await load()) : Response.json({}, { status: 400 }),
}));

import { GET } from "@/app/api/v1/maps/cultures/route";

describe("public culture map API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    previewMocks.readPublicCultureFeatures.mockResolvedValue({
      type: "FeatureCollection",
      features: [],
      meta: { truncated: false },
    });
    catalogueMocks.cultureFeatures.mockResolvedValue({
      type: "FeatureCollection",
      features: [],
      meta: { truncated: false },
    });
  });

  it("uses the shared cached result for the unfiltered culture map", async () => {
    const response = await GET(
      new Request("https://warisan.test/api/v1/maps/cultures"),
    );

    expect(response.status).toBe(200);
    expect(previewMocks.readPublicCultureFeatures).toHaveBeenCalledOnce();
    expect(catalogueMocks.cultureFeatures).not.toHaveBeenCalled();
  });

  it("keeps viewport and filter queries scoped to their requested data", async () => {
    const response = await GET(
      new Request(
        "https://warisan.test/api/v1/maps/cultures?province=Jawa%20Barat&bbox=105,-8,110,-5",
      ),
    );

    expect(response.status).toBe(200);
    expect(catalogueMocks.cultureFeatures).toHaveBeenCalledWith(
      expect.objectContaining({
        province: "Jawa Barat",
        bbox: [105, -8, 110, -5],
      }),
    );
    expect(previewMocks.readPublicCultureFeatures).not.toHaveBeenCalled();
  });
});
